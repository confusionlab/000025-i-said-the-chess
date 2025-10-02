/**
 * Game Core State: Immutable state management with reducers
 * Handles applyMove, undo, capture, promotion with pure functions
 */

import { validateMove, GameRules, isInCheck } from './rulesEngine';
import { GameStateWithMetadata } from './captureRestrictions';
import {
  Position,
  Move,
  squareToCoords,
  coordsToSquare,
  positionToFEN,
  encodePieceWithInstanceId,
  decodePiece,
  getPieceIdentifier,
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
    const vector = DIRECTION_VECTORS[i];
    if (vector && vector[0] === stepRow && vector[1] === stepCol) {
      return i;
    }
  }
  return -1; // Invalid direction
}

export interface GameCoreState {
  // Current game state
  position: Position;
  rules: GameRules;

  // History and undo
  history: GameStateSnapshot[];
  currentHistoryIndex: number;

  // Game metadata
  gameId: string;
  startTime: Date;
  lastMoveTime?: Date;

  // Game status
  gameStatus:
    | 'active'
    | 'check'
    | 'checkmate'
    | 'stalemate'
    | 'draw'
    | 'resigned';
  winner?: 'white' | 'black' | 'draw';

  // Move tracking
  legalMoves: Move[];
  selectedSquare?: string;

  // Captured pieces
  capturedPieces: {
    white: CapturedPiece[];
    black: CapturedPiece[];
  };

  // Statistics
  moveCount: number;
  totalTime: number;

  // Metadata for storing piece instance data
  metadata?: Record<string, unknown>;
}

export interface GameStateSnapshot {
  position: Position;
  move?: Move;
  capturedPiece?: CapturedPiece;
  timestamp: Date;
  gameStatus: GameCoreState['gameStatus'];
  legalMoves: Move[];
  metadata?: Record<string, unknown>;
}

export interface CapturedPiece {
  piece: string;
  square: string;
  moveNumber: number;
  timestamp: Date;
}

export type GameAction =
  | { type: 'MAKE_MOVE'; move: Move }
  | { type: 'UNDO_MOVE' }
  | { type: 'REDO_MOVE' }
  | { type: 'SELECT_SQUARE'; square: string }
  | { type: 'DESELECT_SQUARE' }
  | { type: 'PROMOTE_PIECE' }
  | { type: 'RESIGN'; color: 'white' | 'black' }
  | { type: 'OFFER_DRAW' }
  | { type: 'ACCEPT_DRAW' }
  | { type: 'RESET_GAME'; rules?: GameRules }
  | { type: 'LOAD_POSITION'; position: Position; rules?: GameRules };

/**
 * Create initial game core state
 */
export function createInitialGameState(
  rules: GameRules,
  gameId?: string
): GameCoreState {
  const initialPosition = createInitialPosition(rules);
  const legalMoves = generateAllLegalMoves(initialPosition, rules, {
    position: initialPosition,
    metadata: {},
  });

  const initialSnapshot: GameStateSnapshot = {
    position: initialPosition,
    timestamp: new Date(),
    gameStatus: 'active',
    legalMoves,
    metadata: {},
  };

  return {
    position: initialPosition,
    rules,
    history: [initialSnapshot],
    currentHistoryIndex: 0,
    gameId: gameId || generateGameId(),
    startTime: new Date(),
    gameStatus: 'active',
    legalMoves,
    capturedPieces: {
      white: [],
      black: [],
    },
    moveCount: 0,
    totalTime: 0,
  };
}

/**
 * Main game state reducer
 */
export function gameReducer(
  state: GameCoreState,
  action: GameAction
): GameCoreState {
  switch (action.type) {
    case 'MAKE_MOVE':
      return handleMakeMove(state, action.move);

    case 'UNDO_MOVE':
      return handleUndoMove(state);

    case 'REDO_MOVE':
      return handleRedoMove(state);

    case 'SELECT_SQUARE':
      return handleSelectSquare(state, action.square);

    case 'DESELECT_SQUARE':
      return handleDeselectSquare(state);

    case 'PROMOTE_PIECE':
      return handlePromotePiece(state);

    case 'RESIGN':
      return handleResign(state, action.color);

    case 'OFFER_DRAW':
      return handleOfferDraw(state);

    case 'ACCEPT_DRAW':
      return handleAcceptDraw(state);

    case 'RESET_GAME':
      return createInitialGameState(action.rules || state.rules);

    case 'LOAD_POSITION':
      return handleLoadPosition(state, action.position, action.rules);

    default:
      return state;
  }
}

/**
 * Handle making a move
 */
function handleMakeMove(state: GameCoreState, move: Move): GameCoreState {
  console.log('handleMakeMove called:', {
    from: move.from,
    to: move.to,
    piece: move.piece,
  });

  // Validate move
  const gameStateWithMetadata = {
    position: state.position,
    metadata: JSON.parse(JSON.stringify(state.metadata || {})),
  };

  console.log('🔍 [GAME CORE] Game state metadata:', state.metadata);

  const validation = validateMove(state.position, move, state.rules, {
    evaluateEndState: true,
    gameState: gameStateWithMetadata,
  });
  if (!validation.isValid) {
    console.log('Move validation failed:', validation);
    return state; // Invalid move, return unchanged state
  }

  console.log('Move validation passed');

  // Apply move to position
  const newPosition = applyMoveToPosition(state.position, move);

  // Handle captured piece (including promotion)
  let capturedPiece: CapturedPiece | undefined;
  const toCoords = squareToCoords(move.to);
  const destinationPiece = state.position.board[toCoords.row]?.[toCoords.col];
  const fromCoords = squareToCoords(move.from);
  const movingPiece = state.position.board[fromCoords.row]?.[fromCoords.col];

  // Capture destination piece if it exists
  if (destinationPiece) {
    capturedPiece = {
      piece: destinationPiece,
      square: move.to,
      moveNumber: newPosition.moveNumber,
      timestamp: new Date(),
    };
  }

  // For promotion, also capture the original piece (it's being replaced)
  if (move.promotion && movingPiece && !destinationPiece) {
    capturedPiece = {
      piece: movingPiece,
      square: move.from,
      moveNumber: newPosition.moveNumber,
      timestamp: new Date(),
    };
  }

  // Update captured pieces
  const newCapturedPieces = { ...state.capturedPieces };
  if (capturedPiece) {
    const { color: capturedColor } = decodePiece(capturedPiece.piece);
    if (capturedColor === 'white' || capturedColor === 'black') {
      newCapturedPieces[capturedColor] = [
        ...newCapturedPieces[capturedColor],
        capturedPiece,
      ];
    }
  }

  // Generate legal moves for new position
  const newLegalMoves = generateAllLegalMoves(newPosition, state.rules, {
    position: newPosition,
    metadata: state.metadata as any,
  });

  // Determine game status
  const newGameStatus = determineGameStatus(
    newPosition,
    newLegalMoves,
    state.rules,
    { position: newPosition, metadata: state.metadata as any }
  );

  // Create new snapshot
  const newSnapshot: GameStateSnapshot = {
    position: newPosition,
    move,
    capturedPiece,
    timestamp: new Date(),
    gameStatus: newGameStatus,
    legalMoves: newLegalMoves,
    metadata: JSON.parse(JSON.stringify(state.metadata || {})),
  };

  // Update history (remove any future history if we're not at the end)
  const newHistory = [
    ...state.history.slice(0, state.currentHistoryIndex + 1),
    newSnapshot,
  ];

  return {
    ...state,
    position: newPosition,
    history: newHistory,
    currentHistoryIndex: newHistory.length - 1,
    lastMoveTime: new Date(),
    gameStatus: newGameStatus,
    legalMoves: newLegalMoves,
    capturedPieces: newCapturedPieces,
    moveCount: state.moveCount + 1,
    selectedSquare: undefined, // Clear selection after move
    winner:
      newGameStatus === 'checkmate'
        ? newPosition.currentTurn === 'white'
          ? 'black'
          : 'white'
        : newGameStatus === 'draw' || newGameStatus === 'stalemate'
          ? 'draw'
          : undefined,
  };
}

/**
 * Handle undo move - permanently removes the last move and all subsequent moves
 */
export function handleUndoMove(state: GameCoreState): GameCoreState {
  if (state.currentHistoryIndex <= 0) {
    return state; // Can't undo further
  }

  // Get the previous snapshot (the one we're going back to)
  const previousSnapshot = state.history[state.currentHistoryIndex - 1];

  if (!previousSnapshot) {
    return state; // Invalid state
  }

  // Truncate history to remove the current move and all subsequent moves
  const newHistory = state.history.slice(0, state.currentHistoryIndex);
  const newIndex = newHistory.length - 1;

  // Rebuild captured pieces up to the new position
  const newCapturedPieces = rebuildCapturedPieces(newHistory, newIndex);

  return {
    ...state,
    position: previousSnapshot.position,
    history: newHistory,
    currentHistoryIndex: newIndex,
    gameStatus: previousSnapshot.gameStatus,
    legalMoves: previousSnapshot.legalMoves,
    capturedPieces: newCapturedPieces,
    selectedSquare: undefined,
    metadata: previousSnapshot.metadata,
    winner:
      previousSnapshot.gameStatus === 'checkmate'
        ? previousSnapshot.position.currentTurn === 'white'
          ? 'black'
          : 'white'
        : previousSnapshot.gameStatus === 'draw' ||
            previousSnapshot.gameStatus === 'stalemate'
          ? 'draw'
          : undefined,
  };
}

/**
 * Handle redo move
 */
export function handleRedoMove(state: GameCoreState): GameCoreState {
  if (state.currentHistoryIndex >= state.history.length - 1) {
    return state; // Can't redo further
  }

  const newIndex = state.currentHistoryIndex + 1;
  const nextSnapshot = state.history[newIndex];

  if (!nextSnapshot) {
    return state; // Invalid state
  }

  // Rebuild captured pieces up to the new position
  const newCapturedPieces = rebuildCapturedPieces(state.history, newIndex);

  return {
    ...state,
    position: nextSnapshot.position,
    currentHistoryIndex: newIndex,
    gameStatus: nextSnapshot.gameStatus,
    legalMoves: nextSnapshot.legalMoves,
    capturedPieces: newCapturedPieces,
    selectedSquare: undefined,
    metadata: nextSnapshot.metadata,
    winner:
      nextSnapshot.gameStatus === 'checkmate'
        ? nextSnapshot.position.currentTurn === 'white'
          ? 'black'
          : 'white'
        : nextSnapshot.gameStatus === 'draw' ||
            nextSnapshot.gameStatus === 'stalemate'
          ? 'draw'
          : undefined,
  };
}

/**
 * Handle square selection
 */
export function handleSelectSquare(
  state: GameCoreState,
  square: string
): GameCoreState {
  const coords = squareToCoords(square);
  const piece = state.position.board[coords.row]?.[coords.col];

  // Only allow selecting pieces of the current player
  if (!piece) {
    return { ...state, selectedSquare: undefined };
  }

  const { color } = decodePiece(piece);
  const isCurrentPlayerPiece = color === state.position.currentTurn;

  if (!isCurrentPlayerPiece) {
    return { ...state, selectedSquare: undefined };
  }

  return { ...state, selectedSquare: square };
}

/**
 * Handle deselect square
 */
export function handleDeselectSquare(state: GameCoreState): GameCoreState {
  return { ...state, selectedSquare: undefined };
}

/**
 * Handle piece promotion
 */
export function handlePromotePiece(state: GameCoreState): GameCoreState {
  // This would typically be used in conjunction with a pending promotion state
  // For now, return the current state
  return state;
}

/**
 * Handle resignation
 */
export function handleResign(
  state: GameCoreState,
  color: 'white' | 'black'
): GameCoreState {
  const winner = color === 'white' ? 'black' : 'white';

  return {
    ...state,
    gameStatus: 'resigned',
    winner,
    selectedSquare: undefined,
  };
}

/**
 * Handle draw offer
 */
export function handleOfferDraw(state: GameCoreState): GameCoreState {
  // This would typically set a flag for draw offer
  // For now, return the current state
  return state;
}

/**
 * Handle draw acceptance
 */
export function handleAcceptDraw(state: GameCoreState): GameCoreState {
  return {
    ...state,
    gameStatus: 'draw',
    winner: 'draw',
    selectedSquare: undefined,
  };
}

/**
 * Handle loading a position
 */
export function handleLoadPosition(
  state: GameCoreState,
  position: Position,
  rules?: GameRules
): GameCoreState {
  const newRules = rules || state.rules;
  const legalMoves = generateAllLegalMoves(position, newRules);
  const gameStatus = determineGameStatus(position, legalMoves, newRules, {
    position,
    metadata: state.metadata as any,
  });

  const newSnapshot: GameStateSnapshot = {
    position,
    timestamp: new Date(),
    gameStatus,
    legalMoves,
    metadata: JSON.parse(JSON.stringify(state.metadata || {})),
  };

  return {
    ...state,
    position,
    rules: newRules,
    history: [newSnapshot],
    currentHistoryIndex: 0,
    gameStatus,
    legalMoves,
    capturedPieces: { white: [], black: [] },
    selectedSquare: undefined,
    winner:
      gameStatus === 'checkmate'
        ? position.currentTurn === 'white'
          ? 'black'
          : 'white'
        : gameStatus === 'draw' || gameStatus === 'stalemate'
          ? 'draw'
          : undefined,
  };
}

/**
 * Spawn a piece at a specific square (generalized function for initial placement, promotion, etc.)
 */
export function spawnPiece(
  position: Position,
  square: string,
  pieceTypeId: string,
  color: 'white' | 'black'
): Position {
  const newBoard = position.board.map(row => [...row]);
  const coords = squareToCoords(square);

  // Validate coordinates
  const boardRow = newBoard[coords.row];
  if (
    coords.row < 0 ||
    coords.row >= newBoard.length ||
    coords.col < 0 ||
    !boardRow ||
    coords.col >= boardRow.length
  ) {
    console.warn(`Invalid coordinates for spawning piece: ${square}`);
    return position;
  }

  // Encode the new piece with unique instance ID for proper tracking
  const newPiece = encodePieceWithInstanceId(color, pieceTypeId);

  // Place the piece on the board
  const targetRow = newBoard[coords.row];
  if (targetRow) {
    targetRow[coords.col] = newPiece;
  }

  return {
    ...position,
    board: newBoard,
  };
}

/**
 * Apply move to position (pure function)
 */
export function applyMoveToPosition(position: Position, move: Move): Position {
  const newBoard = position.board.map(row => [...row]);
  const fromCoords = squareToCoords(move.from);
  const toCoords = squareToCoords(move.to);

  // Get the original piece
  const originalPiece = newBoard[fromCoords.row]?.[fromCoords.col];

  // Handle promotion - spawn new piece instead of just changing encoding
  if (move.promotion && originalPiece) {
    const { color } = decodePiece(originalPiece);
    if (color !== 'white' && color !== 'black') {
      return position; // unsupported color for promotion
    }

    // Remove the original piece from the board
    const fromRow = newBoard[fromCoords.row];
    if (fromRow) {
      fromRow[fromCoords.col] = null;
    }

    // Use spawnPiece for consistent piece creation with instance ID
    const positionWithSpawnedPiece = spawnPiece(
      { ...position, board: newBoard },
      move.to,
      move.promotion,
      color
    );

    // Update the board with the spawned piece
    newBoard.splice(0, newBoard.length, ...positionWithSpawnedPiece.board);
  } else {
    // Regular move - just move the piece
    const fromRow = newBoard[fromCoords.row];
    if (fromRow) {
      fromRow[fromCoords.col] = null;
    }
    const toRow = newBoard[toCoords.row];
    if (toRow && originalPiece) {
      toRow[toCoords.col] = originalPiece;
    }
  }

  // Update turn
  const newTurn = position.currentTurn === 'white' ? 'black' : 'white';

  // Update move number
  const newMoveNumber =
    position.currentTurn === 'black'
      ? position.moveNumber + 1
      : position.moveNumber;

  // Update half move clock (reset on capture)
  // Note: In a full implementation, you'd need access to rules to check for pawn moves
  const newHalfMoveClock = move.capturedPiece ? 0 : position.halfMoveClock + 1;

  // Update piece moved tracking - mark the piece as moved
  const newPieceMoved = new Set(position.pieceMoved);
  const finalPiece = move.promotion
    ? newBoard[toCoords.row]?.[toCoords.col] || originalPiece
    : originalPiece;

  if (finalPiece) {
    const pieceIdentifier = getPieceIdentifier(finalPiece);
    newPieceMoved.add(pieceIdentifier);
  }

  return {
    board: newBoard,
    currentTurn: newTurn,
    moveNumber: newMoveNumber,
    halfMoveClock: newHalfMoveClock,
    enPassantTarget: null, // v1 doesn't support en passant
    castlingRights: position.castlingRights, // v1 doesn't support castling
    pieceMoved: newPieceMoved,
  };
}

/**
 * Generate all legal moves for a position
 */
export function generateAllLegalMoves(
  position: Position,
  rules: GameRules,
  gameState?: GameStateWithMetadata
): Move[] {
  const legalMoves: Move[] = [];

  for (let row = 0; row < rules.boardSize.rows; row++) {
    for (let col = 0; col < rules.boardSize.cols; col++) {
      const piece = position.board[row]?.[col];
      if (piece && isPieceOfCurrentPlayer(piece, position.currentTurn)) {
        const fromSquare = coordsToSquare(row, col);
        const { pieceTypeId } = decodePiece(piece);
        const pieceRule = rules.pieceRules.get(pieceTypeId);

        if (pieceRule) {
          // Generate all possible moves for this piece
          const possibleMoves = generatePossibleMovesForPiece(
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
              color: position.currentTurn,
              moveNumber: position.moveNumber,
              notation: `${fromSquare}-${toSquare}`,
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
function generatePossibleMovesForPiece(
  position: Position,
  fromSquare: string,
  pieceRule: {
    movement: {
      baseMovement: {
        pattern: number[][];
        infiniteRays: boolean[];
        canJump: boolean;
      };
      specialFirstMovement?: {
        pattern: number[][];
        infiniteRays: boolean[];
        canJump: boolean;
      };
      specialCaptureMovement?: {
        pattern: number[][];
        infiniteRays: boolean[];
        canJump: boolean;
      };
    };
  },
  rules: GameRules
): string[] {
  const fromCoords = squareToCoords(fromSquare);
  const possibleMoves: string[] = [];

  // Iterate through the movement pattern
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      if (pieceRule.movement.baseMovement.pattern[row]?.[col] === 1) {
        const deltaRow = row - 2;
        const deltaCol = col - 2;

        // Check if this direction has infinite rays enabled
        const directionIndex = getDirectionIndex(deltaRow, deltaCol);
        if (
          directionIndex !== -1 &&
          pieceRule.movement.baseMovement.infiniteRays[directionIndex]
        ) {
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

            // Stop if we hit a piece
            if (position.board[currentRow]?.[currentCol] !== null) {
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
 * Determine game status based on position and legal moves
 */
export function determineGameStatus(
  position: Position,
  legalMoves: Move[],
  rules: GameRules,
  gameState?: GameStateWithMetadata
): GameCoreState['gameStatus'] {
  console.log('determineGameStatus called:', {
    currentTurn: position.currentTurn,
    legalMovesCount: legalMoves.length,
  });

  // Evaluate check status for side to move first
  const currentTurn = position.currentTurn;
  const checkResult = isInCheck(position, currentTurn, rules, gameState);
  console.log('Check status (currentTurn):', checkResult);

  // If no pseudo-legal moves exist
  if (legalMoves.length === 0) {
    if (checkResult.isInCheck) {
      // Extra safety: try direct captures on checking pieces before declaring mate
      try {
        let captureResolves = false;
        // Attempt to capture any checking piece
        for (const checkingSquare of checkResult.checkingPieces) {
          if (captureResolves) break;
          for (let row = 0; row < rules.boardSize.rows; row++) {
            if (captureResolves) break;
            const boardRow = position.board[row];
            if (!boardRow) continue;
            for (let col = 0; col < rules.boardSize.cols; col++) {
              const piece = boardRow[col];
              if (!piece) continue;
              const { color } = decodePiece(piece);
              if (color !== currentTurn) continue;
              const fromSquare = coordsToSquare(row, col);
              const hypothetical: Move = {
                from: fromSquare,
                to: checkingSquare,
                piece,
                color: currentTurn,
                moveNumber: position.moveNumber,
                notation: `${fromSquare}-${checkingSquare}`,
              };
              // Use full validation (including end-state safety)
              const validation = validateMove(position, hypothetical, rules, {
                evaluateEndState: true,
                gameState,
              });
              if (validation.isValid) {
                // Simulate and verify king safety
                const newPos = applyMoveToPosition(position, hypothetical);
                const stillInCheck = isInCheck(
                  newPos,
                  currentTurn,
                  rules,
                  gameState
                ).isInCheck;
                if (!stillInCheck) {
                  captureResolves = true;
                  break;
                }
              }
            }
          }
        }
        if (captureResolves) {
          console.log('Check can be resolved by capturing the checking piece.');
          return 'check';
        }
      } catch (e) {
        // Non-fatal; fall through
      }

      console.log('CHECKMATE detected!');
      return 'checkmate';
    }

    console.log('STALEMATE detected!');
    return 'stalemate';
  }

  // There are pseudo-legal moves. If in check, see if any move resolves it.
  if (checkResult.isInCheck) {
    let escapeExists = false;
    for (const move of legalMoves) {
      const newPos = applyMoveToPosition(position, move);
      const stillInCheck = isInCheck(
        newPos,
        currentTurn,
        rules,
        gameState
      ).isInCheck;
      if (!stillInCheck) {
        escapeExists = true;
        break;
      }
    }

    if (escapeExists) {
      console.log('CHECK detected! (escapes available)');
      return 'check';
    } else {
      console.log('CHECKMATE detected! (no escapes)');
      return 'checkmate';
    }
  }

  // Not in check and moves exist -> active
  console.log('Game status: ACTIVE');

  // Check for draw conditions
  if (position.halfMoveClock >= 100) {
    return 'draw'; // 50-move rule
  }

  return 'active';
}

/**
 * Find the king of a specific color
 */
function findKing(
  position: Position,
  color: 'white' | 'black',
  rules: GameRules
): string | null {
  console.log('findKing called for color:', color);

  // Find any piece that is marked as a king in the rules
  for (let row = 0; row < position.board.length; row++) {
    const boardRow = position.board[row];
    if (!boardRow) continue;
    for (let col = 0; col < boardRow.length; col++) {
      const piece = boardRow[col];
      if (piece) {
        const { pieceTypeId, color: pieceColor } = decodePiece(piece);
        const pieceRule = rules.pieceRules.get(pieceTypeId);

        if (pieceRule?.isKing && pieceColor === color) {
          const kingSquare = coordsToSquare(row, col);
          console.log('Found king at:', kingSquare);
          return kingSquare;
        }
      }
    }
  }

  console.log('No king found for color:', color);
  return null;
}

/**
 * Check if a square is under attack by the opponent
 */
function isSquareUnderAttack(
  position: Position,
  square: string,
  color: 'white' | 'black',
  rules: GameRules
): boolean {
  const opponentColor = color === 'white' ? 'black' : 'white';
  console.log('isSquareUnderAttack called:', {
    square,
    color,
    opponentColor,
  });

  for (let row = 0; row < rules.boardSize.rows; row++) {
    const boardRow = position.board[row];
    if (!boardRow) continue;
    for (let col = 0; col < rules.boardSize.cols; col++) {
      const piece = boardRow[col];
      if (piece && isPieceOfCurrentPlayer(piece, opponentColor)) {
        const fromSquare = coordsToSquare(row, col);
        const { pieceTypeId } = decodePiece(piece);
        const pieceRule = rules.pieceRules.get(pieceTypeId);

        if (
          pieceRule &&
          canPieceAttackSquare(position, fromSquare, square, pieceRule)
        ) {
          console.log('Square is under attack by piece at:', fromSquare);
          return true;
        }
      }
    }
  }

  console.log('Square is NOT under attack');
  return false;
}

/**
 * Check if a piece can attack a specific square
 */
function canPieceAttackSquare(
  position: Position,
  fromSquare: string,
  toSquare: string,
  pieceRule: {
    movement: {
      baseMovement: {
        pattern: number[][];
        infiniteRays: boolean[];
        canJump: boolean;
      };
      specialFirstMovement?: {
        pattern: number[][];
        infiniteRays: boolean[];
        canJump: boolean;
      };
      specialCaptureMovement?: {
        pattern: number[][];
        infiniteRays: boolean[];
        canJump: boolean;
      };
    };
  }
): boolean {
  const fromCoords = squareToCoords(fromSquare);
  const toCoords = squareToCoords(toSquare);

  // Calculate relative movement
  const deltaRow = toCoords.row - fromCoords.row;
  const deltaCol = toCoords.col - fromCoords.col;

  // Convert to pattern coordinates
  const patternRow = deltaRow + 2;
  const patternCol = deltaCol + 2;

  // Check if movement is within pattern bounds
  if (patternRow < 0 || patternRow >= 5 || patternCol < 0 || patternCol >= 5) {
    return false;
  }

  // Check if pattern allows this movement
  const pattern = pieceRule.movement.baseMovement.pattern;
  if (pattern[patternRow]?.[patternCol] === 0) {
    return false;
  }

  // For infinite rays, check for blocking pieces
  const directionIndex = getDirectionIndex(
    deltaRow === 0 ? 0 : deltaRow > 0 ? 1 : -1,
    deltaCol === 0 ? 0 : deltaCol > 0 ? 1 : -1
  );
  if (
    directionIndex !== -1 &&
    pieceRule.movement.baseMovement.infiniteRays[directionIndex]
  ) {
    return !isPathBlocked(position, fromSquare, toSquare);
  }

  // For jumping pieces, no path checking needed
  if (pieceRule.movement.baseMovement.canJump) {
    return true;
  }

  // For regular pieces, check if path is clear
  return !isPathBlocked(position, fromSquare, toSquare);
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
    if (position.board[currentRow]?.[currentCol] !== null) {
      return true; // Path is blocked
    }
    currentRow += stepRow;
    currentCol += stepCol;
  }

  return false;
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
 * Rebuild captured pieces from history up to a specific index
 */
function rebuildCapturedPieces(
  history: GameStateSnapshot[],
  upToIndex: number
): { white: CapturedPiece[]; black: CapturedPiece[] } {
  const capturedPieces: { white: CapturedPiece[]; black: CapturedPiece[] } = {
    white: [],
    black: [],
  };

  for (let i = 1; i <= upToIndex; i++) {
    const snapshot = history[i];
    if (snapshot?.capturedPiece) {
      const piece = snapshot.capturedPiece.piece;
      const { color: capturedColor } = decodePiece(piece);
      if (capturedColor === 'white' || capturedColor === 'black') {
        capturedPieces[capturedColor].push(snapshot.capturedPiece);
      }
    }
  }

  return capturedPieces;
}

/**
 * Create initial position based on rules
 */
function createInitialPosition(rules: GameRules): Position {
  const board: (string | null)[][] = [];

  // Create empty board
  for (let row = 0; row < rules.boardSize.rows; row++) {
    board[row] = new Array(rules.boardSize.cols).fill(null);
  }

  // Board setup should be handled by the modular board system
  // This function now only creates an empty board

  return {
    board,
    currentTurn: 'white',
    moveNumber: 1,
    halfMoveClock: 0,
    enPassantTarget: null,
    castlingRights: {
      white: { kingside: true, queenside: true },
      black: { kingside: true, queenside: true },
    },
    pieceMoved: new Set<string>(),
  };
}

/**
 * Generate a unique game ID
 */
function generateGameId(): string {
  return `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Serialize game state for persistence
 */
export function serializeGameState(state: GameCoreState): string {
  return JSON.stringify({
    position: positionToFEN(state.position),
    gameId: state.gameId,
    startTime: state.startTime.toISOString(),
    lastMoveTime: state.lastMoveTime?.toISOString(),
    gameStatus: state.gameStatus,
    winner: state.winner,
    moveCount: state.moveCount,
    totalTime: state.totalTime,
    history: state.history.map(snapshot => ({
      position: positionToFEN(snapshot.position),
      move: snapshot.move,
      capturedPiece: snapshot.capturedPiece,
      timestamp: snapshot.timestamp.toISOString(),
      gameStatus: snapshot.gameStatus,
    })),
    currentHistoryIndex: state.currentHistoryIndex,
  });
}

/**
 * Get move history as portable game notation (PGN-like)
 */
export function getMoveHistory(state: GameCoreState): string[] {
  const moves: string[] = [];

  for (let i = 1; i < state.history.length; i++) {
    const snapshot = state.history[i];
    if (snapshot?.move) {
      moves.push(snapshot.move.notation);
    }
  }

  return moves;
}

/**
 * Check if undo is possible
 */
export function canUndo(state: GameCoreState): boolean {
  return state.currentHistoryIndex > 0;
}

/**
 * Check if redo is possible
 */
export function canRedo(state: GameCoreState): boolean {
  return state.currentHistoryIndex < state.history.length - 1;
}
