/**
 * Rules Engine v1: Chess game logic and validation
 * Handles legality, turn switching, check detection, promotions
 * No castling or en passant in v1
 */

import {
  Position,
  Move,
  squareToCoords,
  coordsToSquare,
  decodePiece,
  getPieceIdentifier,
} from './serialization';
import { isCaptureBlocked, GameStateWithMetadata } from './captureRestrictions';

// Direction constants for infinite rays
// [up, down, left, right, up-left, up-right, down-left, down-right]
const DIRECTION_VECTORS = [
  [-1, 0], // up
  [1, 0], // down
  [0, -1], // left
  [0, 1], // right
  [-1, -1], // up-left
  [-1, 1], // up-right
  [1, -1], // down-left
  [1, 1], // down-right
];

/**
 * Convert a direction vector to a direction index for infinite rays array
 */
function getDirectionIndex(stepRow: number, stepCol: number): number {
  for (let i = 0; i < DIRECTION_VECTORS.length; i++) {
    const vector = DIRECTION_VECTORS[i];
    if (vector && vector[0] === stepRow && vector[1] === stepCol) {
      return i;
    }
  }
  return -1; // Invalid direction
}

export interface GameRules {
  // Board constraints
  boardSize: { rows: number; cols: number };

  // Piece movement rules
  pieceRules: Map<string, PieceRule>;

  // Game state rules
  turnOrder: ('white' | 'black')[];

  // Special rules
  allowCastling: boolean;
  allowEnPassant: boolean;
  allowPromotion: boolean;

  // Win conditions
  checkmateCondition: boolean;
  stalemateCondition: boolean;
  drawConditions: string[];
}

export interface MovementPattern {
  pattern: number[][]; // 5x5 grid pattern
  infiniteRays: boolean[]; // 8-element array for each direction: [up, down, left, right, up-left, up-right, down-left, down-right]
  canJump: boolean;
}

export interface PieceRule {
  name: string;
  symbol: string;
  movement: {
    baseMovement: MovementPattern;
    specialFirstMovement?: MovementPattern;
    specialCaptureMovement?: MovementPattern;
  };
  isKing: boolean;
  canPromote: boolean;
  promotionOptions?: string[];
  metadata?: any; // Include piece metadata (including captureBlock)
}

export interface MoveValidationResult {
  isValid: boolean;
  reason?: string;
  isCheck?: boolean;
  isCheckmate?: boolean;
  isStalemate?: boolean;
  isPromotion?: boolean;
  promotionOptions?: string[];
}

export interface CheckResult {
  isInCheck: boolean;
  checkingPieces: string[];
  checkSquares: string[];
}

/**
 * Create default chess rules
 */
export function createDefaultRules(): GameRules {
  throw new Error(
    'createDefaultRules() has been removed. Provide GameRules explicitly.'
  );
}

/**
 * Validate a move according to the rules
 */
export function validateMove(
  position: Position,
  move: Move,
  rules: GameRules,
  options?: { evaluateEndState?: boolean; gameState?: GameStateWithMetadata }
): MoveValidationResult {
  const evaluateEndState = options?.evaluateEndState !== false;
  // Basic validation
  if (move.color !== position.currentTurn) {
    return { isValid: false, reason: 'Not your turn' };
  }

  // Check if source square has a piece
  const fromCoords = squareToCoords(move.from);
  const piece = position.board[fromCoords.row]?.[fromCoords.col];

  if (!piece) {
    return { isValid: false, reason: 'No piece at source square' };
  }

  // Check if piece matches the move
  const { pieceTypeId, color: pieceColor } = decodePiece(piece);
  const pieceRule = rules.pieceRules.get(pieceTypeId);

  // For move validation, we need to check if the move.piece matches the piece on the board
  // move.piece now contains the full piece identifier with instance ID
  if (!pieceRule || piece !== move.piece || move.color !== pieceColor) {
    return { isValid: false, reason: 'Piece mismatch' };
  }

  // Check if destination is different from source
  if (move.from === move.to) {
    return { isValid: false, reason: 'Cannot move to same square' };
  }

  // Check if move is within board bounds
  const toCoords = squareToCoords(move.to);
  if (
    toCoords.row < 0 ||
    toCoords.row >= rules.boardSize.rows ||
    toCoords.col < 0 ||
    toCoords.col >= rules.boardSize.cols
  ) {
    return { isValid: false, reason: 'Move outside board bounds' };
  }

  // Check if destination has own piece
  const destinationPiece = position.board[toCoords.row]?.[toCoords.col];
  if (destinationPiece) {
    const destDecoded = decodePiece(destinationPiece);
    if (destDecoded.color === pieceColor) {
      return { isValid: false, reason: 'Cannot capture own piece' };
    }
  }

  // Check capture restrictions if this is a capture and gameState is provided
  if (destinationPiece && options?.gameState) {
    console.log('🔍 [RULES ENGINE] Checking capture restrictions for move:', {
      from: move.from,
      to: move.to,
      attacker: piece,
      defender: destinationPiece,
      gameStateMetadata: options.gameState.metadata,
    });

    const gameState: GameStateWithMetadata = {
      position,
      metadata: options.gameState.metadata,
    };

    const isBlocked = isCaptureBlocked(
      piece,
      destinationPiece,
      gameState,
      rules,
      move.from,
      move.to
    );

    console.log('🔍 [RULES ENGINE] Capture restriction result:', isBlocked);

    if (isBlocked) {
      console.log('🔍 [RULES ENGINE] Move blocked by capture restrictions');
      return { isValid: false, reason: 'Capture blocked by restrictions' };
    }
  } else {
    console.log('🔍 [RULES ENGINE] Skipping capture restrictions:', {
      hasDestinationPiece: !!destinationPiece,
      hasGameState: !!options?.gameState,
    });
  }

  // Validate piece movement pattern
  if (!isValidPieceMovement(position, move, pieceRule)) {
    return { isValid: false, reason: 'Invalid piece movement' };
  }

  // Check for promotion
  const isPromotion = checkPromotion(position, move, rules);

  // Note: We allow the move to the final rank even for promotable pieces
  // The promotion choice will be handled by the UI after move validation

  // Check if move would put own king in check
  const newPosition = applyMoveToPosition(position, move);
  const checkResult = isInCheck(
    newPosition,
    move.color,
    rules,
    options?.gameState
  );
  if (checkResult.isInCheck) {
    return { isValid: false, reason: 'Move would put own king in check' };
  }

  // In lightweight mode (used during move generation), skip expensive end-state evaluation
  if (!evaluateEndState) {
    return {
      isValid: true,
      isPromotion,
      promotionOptions: isPromotion ? pieceRule.promotionOptions : undefined,
    };
  }

  // Full evaluation: check/checkmate/stalemate
  const opponentCheck = isInCheck(
    newPosition,
    move.color === 'white' ? 'black' : 'white',
    rules,
    options?.gameState
  );
  const isCheckmateResult =
    opponentCheck.isInCheck &&
    isCheckmate(
      newPosition,
      move.color === 'white' ? 'black' : 'white',
      rules,
      options?.gameState
    );
  const isStalemateResult =
    !opponentCheck.isInCheck &&
    isStalemate(
      newPosition,
      move.color === 'white' ? 'black' : 'white',
      rules,
      options?.gameState
    );

  return {
    isValid: true,
    isCheck: opponentCheck.isInCheck,
    isCheckmate: isCheckmateResult,
    isStalemate: isStalemateResult,
    isPromotion,
    promotionOptions: isPromotion ? pieceRule.promotionOptions : undefined,
  };
}

/**
 * Check if a piece movement is valid according to its rules
 */
function isValidPieceMovement(
  position: Position,
  move: Move,
  pieceRule: PieceRule
): boolean {
  const fromCoords = squareToCoords(move.from);
  const toCoords = squareToCoords(move.to);

  // Get the piece to determine its color
  const piece = position.board[fromCoords.row]?.[fromCoords.col];
  if (!piece) return false;
  const { color } = decodePiece(piece);
  const isBlack = color === 'black';

  // Calculate relative movement (same as in generatePieceMoves)
  const originalDeltaRow = toCoords.row - fromCoords.row;
  const originalDeltaCol = toCoords.col - fromCoords.col;

  // Check if this piece has moved before for firstMove pattern validation
  const pieceIdentifier = getPieceIdentifier(piece);
  const isFirstMove = !position.pieceMoved.has(pieceIdentifier);

  // Get movement pattern - use specialFirstMovement pattern if available and it's the first move
  const movementPattern =
    isFirstMove && pieceRule.movement.specialFirstMovement
      ? pieceRule.movement.specialFirstMovement.pattern
      : pieceRule.movement.baseMovement.pattern;

  // Check if destination has a piece (capture scenario)
  const destinationPiece = position.board[toCoords.row]?.[toCoords.col];
  const isCapture = !!destinationPiece;

  // Determine which pattern to use based on capture scenario
  let patternToUse: number[][];
  let patternCanJump: boolean;
  let patternInfiniteRays: boolean[];

  if (isCapture && pieceRule.movement.specialCaptureMovement) {
    // Use capture pattern if available and this is a capture
    patternToUse = pieceRule.movement.specialCaptureMovement.pattern;
    patternCanJump = pieceRule.movement.specialCaptureMovement.canJump;
    patternInfiniteRays =
      pieceRule.movement.specialCaptureMovement.infiniteRays;
  } else {
    // Use movement pattern for non-captures or when no capture pattern is defined
    patternToUse = movementPattern;
    if (isFirstMove && pieceRule.movement.specialFirstMovement) {
      patternCanJump = pieceRule.movement.specialFirstMovement.canJump;
      patternInfiniteRays =
        pieceRule.movement.specialFirstMovement.infiniteRays;
    } else {
      patternCanJump = pieceRule.movement.baseMovement.canJump;
      patternInfiniteRays = pieceRule.movement.baseMovement.infiniteRays;
    }
  }

  // Jumpers: allow any explicit pattern cell regardless of adjacency or direction gating
  if (patternCanJump) {
    // Patterns are authored with "up" meaning forward for white.
    // Match generation logic: flip row for white, unflip for black
    const adjustedDeltaRow = isBlack ? originalDeltaRow : -originalDeltaRow;
    const targetPatternRow = adjustedDeltaRow + 2;
    const targetPatternCol = originalDeltaCol + 2;

    if (
      targetPatternRow < 0 ||
      targetPatternRow >= 5 ||
      targetPatternCol < 0 ||
      targetPatternCol >= 5
    ) {
      return false;
    }
    return patternToUse[targetPatternRow]?.[targetPatternCol] === 1;
  }

  // Non-jumpers: first ensure the direction is allowed at distance 1
  let stepRow = originalDeltaRow === 0 ? 0 : originalDeltaRow > 0 ? 1 : -1;
  const stepCol = originalDeltaCol === 0 ? 0 : originalDeltaCol > 0 ? 1 : -1;
  // Patterns give negative deltaRow for "up", so flip for both colors
  // to make pattern "up" = +1 row (higher rank)
  stepRow = -stepRow;

  // Then flip again for black so black moves in opposite direction
  if (isBlack) {
    stepRow = -stepRow;
  }

  // Debug logging for pawn movement validation
  if (pieceRule.name.toLowerCase().includes('pawn')) {
    console.log(
      `Pawn validation: ${move.from}->${move.to}, originalDeltaRow: ${originalDeltaRow}, stepRow: ${stepRow}, isBlack: ${isBlack}`
    );
  }

  const directionPatternRow = stepRow + 2;
  const directionPatternCol = stepCol + 2;
  if (
    directionPatternRow < 0 ||
    directionPatternRow >= 5 ||
    directionPatternCol < 0 ||
    directionPatternCol >= 5
  ) {
    return false;
  }
  if (patternToUse[directionPatternRow]?.[directionPatternCol] === 0) {
    return false;
  }

  // If infinite rays are enabled in this direction, allow any distance with clear path
  const directionIndex = getDirectionIndex(stepRow, stepCol);
  if (directionIndex !== -1 && patternInfiniteRays[directionIndex]) {
    return !isPathBlocked(position, move.from, move.to);
  }

  // Otherwise, require the specific destination cell to be allowed and path to be clear
  // Patterns give negative deltaRow for "up", so flip for both colors
  let adjustedDeltaRow = -originalDeltaRow;

  // Then flip again for black so black moves in opposite direction
  if (isBlack) {
    adjustedDeltaRow = -adjustedDeltaRow;
  }
  const targetPatternRow = adjustedDeltaRow + 2;
  const targetPatternCol = originalDeltaCol + 2;
  if (
    targetPatternRow < 0 ||
    targetPatternRow >= 5 ||
    targetPatternCol < 0 ||
    targetPatternCol >= 5
  ) {
    return false;
  }
  if (patternToUse[targetPatternRow]?.[targetPatternCol] !== 1) {
    return false;
  }
  return !isPathBlocked(position, move.from, move.to);
}

/**
 * Check if path between two squares is blocked
 */
function isPathBlocked(position: Position, from: string, to: string): boolean {
  const fromCoords = squareToCoords(from);
  const toCoords = squareToCoords(to);

  const deltaRow = toCoords.row - fromCoords.row;
  const deltaCol = toCoords.col - fromCoords.col;

  // Calculate step direction
  const stepRow = deltaRow === 0 ? 0 : deltaRow > 0 ? 1 : -1;
  const stepCol = deltaCol === 0 ? 0 : deltaCol > 0 ? 1 : -1;

  // Check each square along the path (excluding the destination square)
  let currentRow = fromCoords.row + stepRow;
  let currentCol = fromCoords.col + stepCol;

  while (currentRow !== toCoords.row || currentCol !== toCoords.col) {
    if (position.board[currentRow]?.[currentCol] !== null) {
      return true; // Path is blocked
    }
    currentRow += stepRow;
    currentCol += stepCol;
  }

  return false;
}

/**
 * Check if a move is a promotion
 */
function checkPromotion(
  _position: Position,
  move: Move,
  rules: GameRules
): boolean {
  if (!rules.allowPromotion) {
    return false;
  }

  const { pieceTypeId } = decodePiece(move.piece);
  const pieceRule = rules.pieceRules.get(pieceTypeId);

  if (!pieceRule?.canPromote) {
    return false;
  }

  // Check if piece reaches the end of the board for promotion
  const toCoords = squareToCoords(move.to);
  const { color: pieceColor } = decodePiece(move.piece);
  const isWhitePiece = pieceColor === 'white' && move.color === 'white';
  const isBlackPiece = pieceColor === 'black' && move.color === 'black';

  // White pieces promote on the 8th rank (row 7), black pieces promote on the 1st rank (row 0)
  if (isWhitePiece && toCoords.row === rules.boardSize.rows - 1) {
    return true;
  }

  if (isBlackPiece && toCoords.row === 0) {
    return true;
  }

  return false;
}

/**
 * Check if a player is in check
 */
export function isInCheck(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules,
  gameState?: GameStateWithMetadata
): CheckResult {
  const kingSquare = findKing(position, color, rules);
  if (!kingSquare) {
    return { isInCheck: false, checkingPieces: [], checkSquares: [] };
  }

  const checkingPieces: string[] = [];
  const checkSquares: string[] = [];

  // Check all opponent pieces for attacks on the king

  for (let row = 0; row < rules.boardSize.rows; row++) {
    for (let col = 0; col < rules.boardSize.cols; col++) {
      const piece = position.board[row]?.[col];
      if (piece && isOpponentPiece(piece, color)) {
        const pieceSquare = coordsToSquare(row, col);
        const { pieceTypeId } = decodePiece(piece);
        const pieceRule = rules.pieceRules.get(pieceTypeId);

        if (
          pieceRule &&
          canAttackSquare(position, pieceSquare, kingSquare, pieceRule, rules)
        ) {
          // If capture restrictions are provided, suppress check when the
          // attack on the king would be blocked by a valid block rule.
          if (gameState) {
            const kingCoords = squareToCoords(kingSquare);
            const kingPiece = position.board[kingCoords.row]?.[kingCoords.col];
            if (kingPiece) {
              const blocked = isCaptureBlocked(
                piece,
                kingPiece,
                { position, metadata: gameState.metadata },
                rules,
                pieceSquare,
                kingSquare
              );
              if (blocked) {
                continue; // This attack is not valid due to block rules
              }
            }
          }

          checkingPieces.push(pieceSquare);
          checkSquares.push(kingSquare);
        }
      }
    }
  }

  return {
    isInCheck: checkingPieces.length > 0,
    checkingPieces,
    checkSquares,
  };
}

/**
 * Check if a piece can attack a specific square
 */
function canAttackSquare(
  position: Position,
  fromSquare: string,
  toSquare: string,
  pieceRule: PieceRule,
  rules: GameRules
): boolean {
  const fromCoords = squareToCoords(fromSquare);
  // Get the piece to determine its color
  const piece = position.board[fromCoords.row]?.[fromCoords.col];
  if (!piece) return false;
  const { color } = decodePiece(piece);
  const isBlack = color === 'black';

  // Determine capture pattern and attributes
  const capture = pieceRule.movement.specialCaptureMovement;
  const pattern = capture?.pattern || pieceRule.movement.baseMovement.pattern;
  const patternCanJump =
    capture?.canJump ?? pieceRule.movement.baseMovement.canJump;
  const patternInfiniteRays =
    capture?.infiniteRays ?? pieceRule.movement.baseMovement.infiniteRays;

  // Reuse the move generator to ensure identical orientation logic
  const generatedAttacks = generateMovesFromPattern(
    position,
    fromSquare,
    pieceRule,
    rules,
    pattern,
    isBlack,
    true,
    patternCanJump,
    patternInfiniteRays
  );

  const result = generatedAttacks.includes(toSquare);
  return result;
}

/**
 * Check if a position is checkmate
 */
function isCheckmate(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules,
  gameState?: GameStateWithMetadata
): boolean {
  const checkResult = isInCheck(position, color, rules, gameState);
  if (!checkResult.isInCheck) {
    return false;
  }

  // Check if any legal moves exist
  const legalMoves = generateLegalMoves(position, color, rules, gameState);
  return legalMoves.length === 0;
}

/**
 * Check if a position is stalemate
 */
function isStalemate(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules,
  gameState?: GameStateWithMetadata
): boolean {
  const checkResult = isInCheck(position, color, rules, gameState);
  if (checkResult.isInCheck) {
    return false;
  }

  // Check if any legal moves exist
  const legalMoves = generateLegalMoves(position, color, rules, gameState);
  return legalMoves.length === 0;
}

/**
 * Generate all legal moves for a player
 */
export function generateLegalMoves(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules,
  gameState?: GameStateWithMetadata
): Move[] {
  const legalMoves: Move[] = [];

  for (let row = 0; row < rules.boardSize.rows; row++) {
    for (let col = 0; col < rules.boardSize.cols; col++) {
      const piece = position.board[row]?.[col];
      if (piece && isPieceOfCurrentPlayer(piece, color)) {
        const fromSquare = coordsToSquare(row, col);
        const { pieceTypeId } = decodePiece(piece);
        const pieceRule = rules.pieceRules.get(pieceTypeId);

        if (pieceRule) {
          const possibleMoves = generatePieceMoves(
            position,
            fromSquare,
            pieceRule,
            rules
          );

          for (const toSquare of possibleMoves) {
            const move: Move = {
              from: fromSquare,
              to: toSquare,
              piece: piece, // Use the full piece identifier with instance ID
              color,
              moveNumber: position.moveNumber,
              notation: `${pieceRule.symbol}${fromSquare}-${toSquare}`,
            };

            const validation = validateMove(position, move, rules, {
              evaluateEndState: false,
              gameState,
            });
            if (validation.isValid) {
              legalMoves.push(move);
            }
          }
        }
      }
    }
  }

  return legalMoves;
}

/**
 * Generate possible moves for a specific piece
 */
function generatePieceMoves(
  position: Position,
  fromSquare: string,
  pieceRule: PieceRule,
  rules: GameRules
): string[] {
  const fromCoords = squareToCoords(fromSquare);
  const possibleMoves: string[] = [];

  // Get the piece to determine its color
  const piece = position.board[fromCoords.row]?.[fromCoords.col];
  if (!piece) return possibleMoves;
  const { color } = decodePiece(piece);
  const isBlack = color === 'black';

  // Special handling for pieces with specialFirstMovement pattern
  if (pieceRule.movement.specialFirstMovement) {
    return generatePieceMovesWithFirstMove(
      position,
      fromSquare,
      pieceRule,
      rules
    );
  }

  // Get movement pattern
  const movementPattern = pieceRule.movement.baseMovement?.pattern;
  const capturePattern = pieceRule.movement.specialCaptureMovement;

  // Defensive check: ensure movement pattern exists
  if (
    !movementPattern ||
    !Array.isArray(movementPattern) ||
    movementPattern.length !== 5
  ) {
    console.warn(
      `Invalid movement pattern for piece ${pieceRule.name}:`,
      movementPattern
    );
    return possibleMoves;
  }

  // Generate moves from movement pattern (for empty squares)
  const movementMoves = generateMovesFromPattern(
    position,
    fromSquare,
    pieceRule,
    rules,
    movementPattern,
    isBlack,
    false, // not capture moves
    pieceRule.movement.baseMovement.canJump,
    pieceRule.movement.baseMovement.infiniteRays
  );

  // Generate capture moves: if no capture pattern, fall back to movement pattern
  const captureMoves =
    capturePattern &&
    capturePattern.pattern &&
    Array.isArray(capturePattern.pattern) &&
    capturePattern.pattern.length === 5
      ? generateMovesFromPattern(
          position,
          fromSquare,
          pieceRule,
          rules,
          capturePattern.pattern,
          isBlack,
          true, // capture moves
          capturePattern.canJump,
          capturePattern.infiniteRays
        )
      : generateMovesFromPattern(
          position,
          fromSquare,
          pieceRule,
          rules,
          movementPattern,
          isBlack,
          false, // movement pattern, but we'll handle captures in the logic
          pieceRule.movement.baseMovement.canJump,
          pieceRule.movement.baseMovement.infiniteRays
        );

  // Combine and deduplicate moves
  const allMoves = new Set([...movementMoves, ...captureMoves]);
  return Array.from(allMoves);
}

/**
 * Generate moves from a specific pattern
 */
function generateMovesFromPattern(
  position: Position,
  fromSquare: string,
  pieceRule: PieceRule,
  rules: GameRules,
  pattern: number[][],
  isBlack: boolean,
  isCapturePattern: boolean,
  patternCanJump?: boolean,
  patternInfiniteRays?: boolean[]
): string[] {
  const fromCoords = squareToCoords(fromSquare);
  const possibleMoves: string[] = [];

  // Defensive check: if pattern is undefined or not properly structured, return empty array
  if (!pattern || !Array.isArray(pattern) || pattern.length !== 5) {
    console.warn(`Invalid pattern for piece ${pieceRule.name}:`, pattern);
    return possibleMoves;
  }

  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      if (pattern[row]?.[col] === 1) {
        let deltaRow = row - 2;
        const deltaCol = col - 2;

        // Skip the center position (current piece location)
        if (deltaRow === 0 && deltaCol === 0) {
          continue;
        }

        // Store original deltaRow for direction index calculation
        const originalDeltaRow = deltaRow;

        // Patterns are authored with "up" meaning forward for white
        // But the pattern gives us negative deltaRow for "up", so we need to flip it
        // Flip for both colors to make pattern "up" = +1 row (higher rank)
        deltaRow = -deltaRow;

        // Then flip again for black so black moves in opposite direction
        if (isBlack) {
          deltaRow = -deltaRow;
        }

        // Check if this direction has infinite rays enabled (use original direction)
        const directionIndex = getDirectionIndex(originalDeltaRow, deltaCol);
        const infiniteRays =
          patternInfiniteRays || pieceRule.movement.baseMovement.infiniteRays;
        if (directionIndex !== -1 && infiniteRays[directionIndex]) {
          // Generate moves along the ray
          let currentRow = fromCoords.row + deltaRow;
          let currentCol = fromCoords.col + deltaCol;

          while (
            currentRow >= 0 &&
            currentRow < rules.boardSize.rows &&
            currentCol >= 0 &&
            currentCol < rules.boardSize.cols
          ) {
            const toSquare = coordsToSquare(currentRow, currentCol);
            const destinationPiece = position.board[currentRow]?.[currentCol];
            const hasPiece = !!destinationPiece;

            // Apply capture/movement logic for rays
            if (isCapturePattern) {
              // For capture rays: skip empty squares until first piece, then allow capture and stop
              if (!hasPiece) {
                currentRow += deltaRow;
                currentCol += deltaCol;
                continue;
              }
              possibleMoves.push(toSquare);
              break;
            } else {
              // For movement rays: allow both empty squares and captures; stop at first piece
              possibleMoves.push(toSquare);
              if (hasPiece) {
                break;
              }
            }

            currentRow += deltaRow;
            currentCol += deltaCol;
          }
        } else {
          // Single square move
          const toRow = fromCoords.row + deltaRow;
          const toCol = fromCoords.col + deltaCol;

          if (
            toRow >= 0 &&
            toRow < rules.boardSize.rows &&
            toCol >= 0 &&
            toCol < rules.boardSize.cols
          ) {
            const toSquare = coordsToSquare(toRow, toCol);
            const destinationPiece = position.board[toRow]?.[toCol];
            const hasPiece = !!destinationPiece;

            // For non-jumping pieces, ensure line-of-sight is clear when the pattern
            // reaches beyond one square and is not using infinite rays.
            // This prevents attacks/moves from "teleporting" through blockers.
            let blockedByIntermediatePiece = false;
            const absDeltaRow = Math.abs(deltaRow);
            const absDeltaCol = Math.abs(deltaCol);
            const maxDistance = Math.max(absDeltaRow, absDeltaCol);

            if (!patternCanJump && maxDistance > 1) {
              const stepRow = deltaRow === 0 ? 0 : deltaRow > 0 ? 1 : -1;
              const stepCol = deltaCol === 0 ? 0 : deltaCol > 0 ? 1 : -1;

              let currentRow = fromCoords.row + stepRow;
              let currentCol = fromCoords.col + stepCol;

              while (currentRow !== toRow || currentCol !== toCol) {
                if (position.board[currentRow]?.[currentCol] !== null) {
                  blockedByIntermediatePiece = true;
                  break;
                }
                currentRow += stepRow;
                currentCol += stepCol;
              }
            }

            if (blockedByIntermediatePiece) {
              continue;
            }

            // Apply capture pattern logic
            if (isCapturePattern && !hasPiece) {
              // Capture pattern but no piece to capture - skip this move
              continue;
            } else if (!isCapturePattern) {
              // Movement pattern: allow both empty squares and captures
              possibleMoves.push(toSquare);
            } else {
              possibleMoves.push(toSquare);
            }
          }
        }

        // Jumpers: allow any explicit pattern cell regardless of adjacency or direction gating
        if (patternCanJump) {
          // Patterns give negative deltaRow for "up", so flip for both colors
          let adjustedDeltaRow = -originalDeltaRow;

          // Then flip again for black so black moves in opposite direction
          if (isBlack) {
            adjustedDeltaRow = -adjustedDeltaRow;
          }
          const targetPatternRow = adjustedDeltaRow + 2;
          const targetPatternCol = deltaCol + 2;

          if (
            targetPatternRow < 0 ||
            targetPatternRow >= 5 ||
            targetPatternCol < 0 ||
            targetPatternCol >= 5
          ) {
            continue;
          }

          if (pattern[targetPatternRow]?.[targetPatternCol] === 1) {
            const toRow = fromCoords.row + deltaRow;
            const toCol = fromCoords.col + deltaCol;

            if (
              toRow >= 0 &&
              toRow < rules.boardSize.rows &&
              toCol >= 0 &&
              toCol < rules.boardSize.cols
            ) {
              const toSquare = coordsToSquare(toRow, toCol);
              const destinationPiece = position.board[toRow]?.[toCol];
              const hasPiece = !!destinationPiece;

              // Apply capture pattern logic
              if (isCapturePattern && !hasPiece) {
                // Capture pattern but no piece to capture - skip this move
                continue;
              } else if (!isCapturePattern) {
                // Movement pattern: allow both empty squares and captures
                possibleMoves.push(toSquare);
              } else {
                possibleMoves.push(toSquare);
              }
            }
          }
        }
      }
    }
  }

  return possibleMoves;
}

/**
 * Generate possible moves for a piece with firstMove pattern
 */
function generatePieceMovesWithFirstMove(
  position: Position,
  fromSquare: string,
  pieceRule: PieceRule,
  rules: GameRules
): string[] {
  const fromCoords = squareToCoords(fromSquare);
  const piece = position.board[fromCoords.row]?.[fromCoords.col];

  if (!piece) {
    return [];
  }

  const { color } = decodePiece(piece);
  const isBlack = color === 'black';

  // Check if this piece has moved before using per-piece tracking
  const pieceIdentifier = getPieceIdentifier(piece);
  const isFirstMove = !position.pieceMoved.has(pieceIdentifier);

  // Use specialFirstMovement pattern if it's the first move, otherwise use normal pattern
  const movementPattern =
    isFirstMove && pieceRule.movement.specialFirstMovement
      ? pieceRule.movement.specialFirstMovement.pattern
      : pieceRule.movement.baseMovement.pattern;

  const capturePattern = pieceRule.movement.specialCaptureMovement;

  // Get pattern-specific properties
  const movementCanJump =
    isFirstMove && pieceRule.movement.specialFirstMovement
      ? pieceRule.movement.specialFirstMovement.canJump
      : pieceRule.movement.baseMovement.canJump;

  const movementInfiniteRays =
    isFirstMove && pieceRule.movement.specialFirstMovement
      ? pieceRule.movement.specialFirstMovement.infiniteRays
      : pieceRule.movement.baseMovement.infiniteRays;

  // Generate moves from movement pattern
  const movementMoves = generateMovesFromPattern(
    position,
    fromSquare,
    pieceRule,
    rules,
    movementPattern,
    isBlack,
    false, // not capture moves
    movementCanJump,
    movementInfiniteRays
  );

  // Generate capture moves: if no capture pattern, fall back to movement pattern
  const captureMoves = capturePattern
    ? generateMovesFromPattern(
        position,
        fromSquare,
        pieceRule,
        rules,
        capturePattern.pattern,
        isBlack,
        true, // capture moves
        capturePattern.canJump,
        capturePattern.infiniteRays
      )
    : generateMovesFromPattern(
        position,
        fromSquare,
        pieceRule,
        rules,
        movementPattern,
        isBlack,
        false, // movement pattern, but we'll handle captures in the logic
        movementCanJump,
        movementInfiniteRays
      );

  // Combine and deduplicate moves
  const allMoves = new Set([...movementMoves, ...captureMoves]);
  return Array.from(allMoves);
}

/**
 * Apply a move to a position (creates new position)
 */
function applyMoveToPosition(position: Position, move: Move): Position {
  const newBoard = position.board.map(row => [...row]);
  const fromCoords = squareToCoords(move.from);
  const toCoords = squareToCoords(move.to);

  // Move the piece
  const piece = newBoard[fromCoords.row]?.[fromCoords.col];
  const fromRow = newBoard[fromCoords.row];
  const toRow = newBoard[toCoords.row];

  if (fromRow && piece !== undefined) {
    fromRow[fromCoords.col] = null;
  }
  if (toRow && piece !== undefined) {
    toRow[toCoords.col] = piece;
  }

  // Update turn
  const newTurn = position.currentTurn === 'white' ? 'black' : 'white';

  // Update move number
  const newMoveNumber =
    position.currentTurn === 'black'
      ? position.moveNumber + 1
      : position.moveNumber;

  // Update half move clock - reset on capture or any piece move
  // In a modular system, we can't assume specific piece types, so reset on any capture
  const newHalfMoveClock = move.capturedPiece ? 0 : position.halfMoveClock + 1;

  // Update piece moved tracking - mark the piece as moved
  const newPieceMoved = new Set(position.pieceMoved);
  if (piece) {
    const pieceIdentifier = getPieceIdentifier(piece);
    newPieceMoved.add(pieceIdentifier);
  }

  return {
    board: newBoard,
    currentTurn: newTurn,
    moveNumber: newMoveNumber,
    halfMoveClock: newHalfMoveClock,
    enPassantTarget: null,
    castlingRights: position.castlingRights,
    pieceMoved: newPieceMoved,
  };
}

/**
 * Find the king of a specific color
 */
function findKing(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules
): string | null {
  // Find all pieces that are marked as kings in the rules
  const kingPieceTypeIds = new Set<string>();

  rules.pieceRules.forEach((pieceRule, pieceTypeId) => {
    if (pieceRule.isKing) {
      kingPieceTypeIds.add(pieceTypeId);
    }
  });

  for (let row = 0; row < position.board.length; row++) {
    const boardRow = position.board[row];
    if (!boardRow) continue;
    for (let col = 0; col < boardRow.length; col++) {
      const piece = boardRow[col];
      if (piece) {
        const { pieceTypeId: pieceId, color: pieceColor } = decodePiece(piece);
        if (kingPieceTypeIds.has(pieceId) && pieceColor === color) {
          return coordsToSquare(row, col);
        }
      }
    }
  }

  return null;
}

/**
 * Check if a piece belongs to the current player
 */
function isPieceOfCurrentPlayer(
  piece: string,
  currentTurn: 'white' | 'black'
): boolean {
  const { color } = decodePiece(piece);
  return color === currentTurn;
}

/**
 * Check if a piece is an opponent piece
 */
function isOpponentPiece(piece: string, color: 'white' | 'black'): boolean {
  const { color: pieceColor } = decodePiece(piece);
  return pieceColor !== color;
}
