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
} from './serialization';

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
    const [vectorRow, vectorCol] = DIRECTION_VECTORS[i];
    if (vectorRow === stepRow && vectorCol === stepCol) {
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

export interface PieceRule {
  name: string;
  symbol: string;
  movement: {
    pattern: number[][]; // 5x5 grid pattern
    infiniteRays: boolean[]; // 8-element array for each direction: [up, down, left, right, up-left, up-right, down-left, down-right]
    canJump: boolean;
    firstMove?: number[][];
  };
  isKing: boolean;
  canPromote: boolean;
  promotionOptions?: string[];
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
  options?: { evaluateEndState?: boolean }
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
  const pieceRule = rules.pieceRules.get(piece.toUpperCase());
  if (!pieceRule || pieceRule.symbol !== move.piece.toUpperCase()) {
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
  const destinationPiece = position.board[toCoords.row][toCoords.col];
  if (destinationPiece && isSameColor(piece, destinationPiece)) {
    return { isValid: false, reason: 'Cannot capture own piece' };
  }

  // Validate piece movement pattern
  if (!isValidPieceMovement(position, move, pieceRule)) {
    return { isValid: false, reason: 'Invalid piece movement' };
  }

  // Check for promotion
  const isPromotion = checkPromotion(position, move, rules);
  if (isPromotion && !move.promotion) {
    return {
      isValid: false,
      reason: 'Promotion required',
      isPromotion: true,
      promotionOptions: pieceRule.promotionOptions || ['Q', 'R', 'B', 'N'],
    };
  }

  // Check if move would put own king in check
  const newPosition = applyMoveToPosition(position, move);
  const checkResult = isInCheck(newPosition, move.color, rules);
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
    rules
  );
  const isCheckmateResult =
    opponentCheck.isInCheck &&
    isCheckmate(newPosition, move.color === 'white' ? 'black' : 'white', rules);
  const isStalemateResult =
    !opponentCheck.isInCheck &&
    isStalemate(newPosition, move.color === 'white' ? 'black' : 'white', rules);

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
  const piece = position.board[fromCoords.row][fromCoords.col];
  const isBlack = piece ? piece === piece.toLowerCase() : false;

  // Calculate relative movement (same as in generatePieceMoves)
  const originalDeltaRow = toCoords.row - fromCoords.row;
  const originalDeltaCol = toCoords.col - fromCoords.col;

  // For infinite ray validation, we need to use the same direction logic as generatePieceMoves
  // The key insight is that for black pieces, the pattern coordinates are inverted
  // So we need to invert the direction for black pieces when checking infinite rays
  let stepRow = originalDeltaRow === 0 ? 0 : originalDeltaRow > 0 ? 1 : -1;
  const stepCol = originalDeltaCol === 0 ? 0 : originalDeltaCol > 0 ? 1 : -1;

  // For black pieces, invert the row direction to match the pattern coordinate system
  if (isBlack) {
    stepRow = -stepRow;
  }

  // For pattern checking, use the same logic
  const patternRow = stepRow;

  // Get pattern for validation
  const pattern = pieceRule.movement.pattern;

  // Check if pattern allows movement in this direction (at distance 1)
  const directionPatternRow = patternRow + 2;
  const directionPatternCol = stepCol + 2;

  // Check if movement is within pattern bounds
  if (
    directionPatternRow < 0 ||
    directionPatternRow >= 5 ||
    directionPatternCol < 0 ||
    directionPatternCol >= 5
  ) {
    return false;
  }

  // Check if pattern allows this direction
  if (pattern[directionPatternRow]?.[directionPatternCol] === 0) {
    return false;
  }

  // Check if this direction has infinite rays enabled
  const directionIndex = getDirectionIndex(stepRow, stepCol);
  console.log(
    `isValidPieceMovement: move=${move.from}-${move.to}, stepRow=${stepRow}, stepCol=${stepCol}, directionIndex=${directionIndex}, isBlack=${isBlack}`
  );
  console.log(`InfiniteRays array:`, pieceRule.movement.infiniteRays);
  if (directionIndex !== -1) {
    console.log(
      `Direction ${directionIndex} infinite ray enabled:`,
      pieceRule.movement.infiniteRays[directionIndex]
    );
  }
  if (
    directionIndex !== -1 &&
    pieceRule.movement.infiniteRays[directionIndex]
  ) {
    console.log(
      `Infinite ray validation for ${move.from}-${move.to}: direction ${directionIndex} enabled`
    );
    const pathBlocked = isPathBlocked(position, move.from, move.to);
    console.log(`Path blocked: ${pathBlocked}, returning ${!pathBlocked}`);
    // This is an infinite ray direction - check for blocking pieces along the path
    return !pathBlocked;
  }

  // For non-infinite ray pieces, check pattern at specific distance
  // Convert to pattern coordinates (center is 2,2)
  // IMPORTANT: For black, invert row to match how generatePieceMoves interprets pattern
  const adjustedDeltaRow = isBlack ? -originalDeltaRow : originalDeltaRow;
  const specificPatternRow = adjustedDeltaRow + 2;
  const specificPatternCol = originalDeltaCol + 2;

  // Check if movement is within pattern bounds
  if (
    specificPatternRow < 0 ||
    specificPatternRow >= 5 ||
    specificPatternCol < 0 ||
    specificPatternCol >= 5
  ) {
    return false;
  }

  // Check if pattern allows this movement
  if (pattern[specificPatternRow]?.[specificPatternCol] === 0) {
    return false;
  }

  // For jumping pieces, no path checking needed
  if (pieceRule.movement.canJump) {
    return true;
  }

  // For regular pieces, check if path is clear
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

  // Check each square along the path
  let currentRow = fromCoords.row + stepRow;
  let currentCol = fromCoords.col + stepCol;

  while (currentRow !== toCoords.row || currentCol !== toCoords.col) {
    if (position.board[currentRow][currentCol] !== null) {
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
  position: Position,
  move: Move,
  rules: GameRules
): boolean {
  if (!rules.allowPromotion) {
    return false;
  }

  const pieceRule = rules.pieceRules.get(move.piece.toUpperCase());
  if (!pieceRule?.canPromote) {
    return false;
  }

  // Check if pawn reaches the end of the board
  const toCoords = squareToCoords(move.to);
  const isWhitePawn = move.piece === 'P' && move.color === 'white';
  const isBlackPawn = move.piece === 'p' && move.color === 'black';

  if (isWhitePawn && toCoords.row === 0) {
    return true;
  }

  if (isBlackPawn && toCoords.row === rules.boardSize.rows - 1) {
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
  rules: GameRules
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
      const piece = position.board[row][col];
      if (piece && isOpponentPiece(piece, color)) {
        const pieceSquare = coordsToSquare(row, col);
        const pieceRule = rules.pieceRules.get(piece.toUpperCase());

        if (
          pieceRule &&
          canAttackSquare(position, pieceSquare, kingSquare, pieceRule)
        ) {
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
  pieceRule: PieceRule
): boolean {
  const fromCoords = squareToCoords(fromSquare);
  const toCoords = squareToCoords(toSquare);

  // Get the piece to determine its color
  const piece = position.board[fromCoords.row][fromCoords.col];
  const isBlack = piece ? piece === piece.toLowerCase() : false;

  // Calculate relative movement
  let deltaRow = toCoords.row - fromCoords.row;
  const deltaCol = toCoords.col - fromCoords.col;

  // For black pieces, we need to check the pattern as if it's inverted
  // So we invert the deltaRow when checking against the pattern
  if (isBlack) {
    deltaRow = -deltaRow;
  }

  // Convert to pattern coordinates
  const patternRow = deltaRow + 2;
  const patternCol = deltaCol + 2;

  // Check if movement is within pattern bounds
  if (patternRow < 0 || patternRow >= 5 || patternCol < 0 || patternCol >= 5) {
    return false;
  }

  // Check if pattern allows this movement
  const pattern = pieceRule.movement.pattern;
  if (pattern[patternRow]?.[patternCol] === 0) {
    return false;
  }

  // Use original deltaRow and deltaCol before black piece inversion
  const originalDeltaRow = toCoords.row - fromCoords.row;
  const originalDeltaCol = toCoords.col - fromCoords.col;

  // Normalize the direction vector to get unit direction
  const stepRow = originalDeltaRow === 0 ? 0 : originalDeltaRow > 0 ? 1 : -1;
  const stepCol = originalDeltaCol === 0 ? 0 : originalDeltaCol > 0 ? 1 : -1;

  // For black pieces, invert the row direction when checking pattern
  let attackPatternRow = stepRow;
  if (isBlack) {
    attackPatternRow = -attackPatternRow;
  }

  // Check if pattern allows movement in this direction (at distance 1)
  const directionPatternRow = attackPatternRow + 2;
  const directionPatternCol = stepCol + 2;

  // Check if movement is within pattern bounds
  if (
    directionPatternRow < 0 ||
    directionPatternRow >= 5 ||
    directionPatternCol < 0 ||
    directionPatternCol >= 5
  ) {
    return false;
  }

  // Check if pattern allows this direction
  if (pattern[directionPatternRow]?.[directionPatternCol] === 0) {
    return false;
  }

  // Check if this direction has infinite rays enabled
  const directionIndex = getDirectionIndex(stepRow, stepCol);
  if (
    directionIndex !== -1 &&
    pieceRule.movement.infiniteRays[directionIndex]
  ) {
    // This is an infinite ray direction - check for blocking pieces along the path
    return !isPathBlocked(position, fromSquare, toSquare);
  }

  // For jumping pieces, no path checking needed
  if (pieceRule.movement.canJump) {
    return true;
  }

  // For regular pieces, check if path is clear
  return !isPathBlocked(position, fromSquare, toSquare);
}

/**
 * Check if a position is checkmate
 */
function isCheckmate(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules
): boolean {
  const checkResult = isInCheck(position, color, rules);
  if (!checkResult.isInCheck) {
    return false;
  }

  // Check if any legal moves exist
  const legalMoves = generateLegalMoves(position, color, rules);
  return legalMoves.length === 0;
}

/**
 * Check if a position is stalemate
 */
function isStalemate(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules
): boolean {
  const checkResult = isInCheck(position, color, rules);
  if (checkResult.isInCheck) {
    return false;
  }

  // Check if any legal moves exist
  const legalMoves = generateLegalMoves(position, color, rules);
  return legalMoves.length === 0;
}

/**
 * Generate all legal moves for a player
 */
export function generateLegalMoves(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules
): Move[] {
  const legalMoves: Move[] = [];

  for (let row = 0; row < rules.boardSize.rows; row++) {
    for (let col = 0; col < rules.boardSize.cols; col++) {
      const piece = position.board[row][col];
      if (piece && isPieceOfCurrentPlayer(piece, color)) {
        const fromSquare = coordsToSquare(row, col);
        const pieceRule = rules.pieceRules.get(piece.toUpperCase());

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
              piece: pieceRule.symbol,
              color,
              moveNumber: position.moveNumber,
              notation: `${pieceRule.symbol}${fromSquare}-${toSquare}`,
            };

            const validation = validateMove(position, move, rules, {
              evaluateEndState: false,
            });
            if (validation.isValid) {
              legalMoves.push(move);
            } else {
              console.log(
                `Move ${move.from}-${move.to} is invalid:`,
                (validation as any).reason ?? validation
              );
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
  const piece = position.board[fromCoords.row][fromCoords.col];
  const isBlack = piece ? piece === piece.toLowerCase() : false;

  console.log(
    `generatePieceMoves called for piece ${piece} at ${fromSquare}, isBlack=${isBlack}`
  );
  console.log(`PieceRule:`, pieceRule);
  console.log(`InfiniteRays array:`, pieceRule.movement.infiniteRays);

  // Special handling for pieces with firstMove pattern
  if (pieceRule.movement.firstMove) {
    return generatePieceMovesWithFirstMove(
      position,
      fromSquare,
      pieceRule,
      rules
    );
  }

  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      if (pieceRule.movement.pattern[row]?.[col] === 1) {
        let deltaRow = row - 2;
        const deltaCol = col - 2;

        // Skip the center position (current piece location)
        if (deltaRow === 0 && deltaCol === 0) {
          continue;
        }

        // Store original deltaRow for direction index calculation
        const originalDeltaRow = deltaRow;

        // For black pieces, invert the row direction for movement
        if (isBlack) {
          deltaRow = -deltaRow;
        }

        // Check if this direction has infinite rays enabled (use original direction)
        const directionIndex = getDirectionIndex(originalDeltaRow, deltaCol);
        console.log(
          `Direction check: originalDeltaRow=${originalDeltaRow}, deltaCol=${deltaCol}, directionIndex=${directionIndex}, isBlack=${isBlack}`
        );
        console.log(`InfiniteRays array:`, pieceRule.movement.infiniteRays);
        if (directionIndex !== -1) {
          console.log(
            `Direction ${directionIndex} infinite ray enabled:`,
            pieceRule.movement.infiniteRays[directionIndex]
          );
        }
        if (
          directionIndex !== -1 &&
          pieceRule.movement.infiniteRays[directionIndex]
        ) {
          console.log(
            `Generating infinite ray moves for direction ${directionIndex}, deltaRow=${deltaRow}, deltaCol=${deltaCol}`
          );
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
            console.log(`Adding infinite ray move: ${toSquare}`);
            possibleMoves.push(toSquare);

            // Stop if we hit a piece (but include the capture square)
            if (position.board[currentRow]?.[currentCol] !== null) {
              console.log(`Hit piece at ${toSquare}, stopping ray`);
              break;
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
            possibleMoves.push(toSquare);
          }
        }
      }
    }
  }

  console.log(`Generated possible moves for ${fromSquare} :`, possibleMoves);
  console.log(`Total moves generated: ${possibleMoves.length}`);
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
  const possibleMoves: string[] = [];
  const piece = position.board[fromCoords.row][fromCoords.col];

  if (!piece) {
    return possibleMoves;
  }

  const isWhite = piece === piece.toUpperCase();

  // Check if this is the piece's first move
  // For white pieces, first move is from row 6 (7th rank), for black pieces from row 1 (2nd rank)
  const isFirstMove =
    (isWhite && fromCoords.row === 6) || (!isWhite && fromCoords.row === 1);

  // Use firstMove pattern if it's the first move, otherwise use normal pattern
  const patternToUse =
    isFirstMove && pieceRule.movement.firstMove
      ? pieceRule.movement.firstMove
      : pieceRule.movement.pattern;

  // Generate moves based on the appropriate pattern
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      if (patternToUse[row][col] === 1) {
        let deltaRow = row - 2;
        const deltaCol = col - 2;

        // For black pieces, invert the row direction
        if (!isWhite) {
          deltaRow = -deltaRow;
        }

        if (pieceRule.movement.infiniteRays) {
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
            possibleMoves.push(toSquare);

            // Stop if we hit a piece (but include the capture square)
            if (position.board[currentRow][currentCol] !== null) {
              break;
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
            possibleMoves.push(toSquare);
          }
        }
      }
    }
  }

  return possibleMoves;
}

/**
 * Apply a move to a position (creates new position)
 */
function applyMoveToPosition(position: Position, move: Move): Position {
  const newBoard = position.board.map(row => [...row]);
  const fromCoords = squareToCoords(move.from);
  const toCoords = squareToCoords(move.to);

  // Move the piece
  const piece = newBoard[fromCoords.row][fromCoords.col];
  newBoard[fromCoords.row][fromCoords.col] = null;
  newBoard[toCoords.row][toCoords.col] = piece;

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

  return {
    board: newBoard,
    currentTurn: newTurn,
    moveNumber: newMoveNumber,
    halfMoveClock: newHalfMoveClock,
    enPassantTarget: null,
    castlingRights: position.castlingRights,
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
  const kingSymbols = new Set<string>();

  rules.pieceRules.forEach((pieceRule, symbol) => {
    if (pieceRule.isKing) {
      kingSymbols.add(symbol); // uppercase version
      kingSymbols.add(symbol.toLowerCase()); // lowercase version
    }
  });

  for (let row = 0; row < position.board.length; row++) {
    for (let col = 0; col < position.board[row].length; col++) {
      const piece = position.board[row][col];
      if (piece && kingSymbols.has(piece)) {
        // Check if this piece belongs to the right color
        const isWhitePiece = piece === piece.toUpperCase();
        if (
          (color === 'white' && isWhitePiece) ||
          (color === 'black' && !isWhitePiece)
        ) {
          return coordsToSquare(row, col);
        }
      }
    }
  }

  return null;
}

/**
 * Check if two pieces are the same color
 */
function isSameColor(piece1: string, piece2: string): boolean {
  const isUpper1 = piece1 === piece1.toUpperCase();
  const isUpper2 = piece2 === piece2.toUpperCase();
  return isUpper1 === isUpper2;
}

/**
 * Check if a piece belongs to the current player
 */
function isPieceOfCurrentPlayer(
  piece: string,
  currentTurn: 'white' | 'black'
): boolean {
  const isWhitePiece = piece === piece.toUpperCase();
  return (
    (isWhitePiece && currentTurn === 'white') ||
    (!isWhitePiece && currentTurn === 'black')
  );
}

/**
 * Check if a piece is an opponent piece
 */
function isOpponentPiece(piece: string, color: 'white' | 'black'): boolean {
  const isUpper = piece === piece.toUpperCase();
  return (color === 'white' && !isUpper) || (color === 'black' && isUpper);
}
