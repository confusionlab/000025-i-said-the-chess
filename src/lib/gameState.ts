/**
 * Game state management and move validation utilities
 */

import { generateLegalMoves, GameRules } from './rulesEngine';
import {
  Position,
  Move,
  MoveDelta,
  positionToFEN,
  parseFEN,
  encodeMoveDelta,
  decodeMoveDelta,
  getPieceIdentifier,
} from './serialization';

export interface GameState {
  position: Position;
  moveHistory: Move[];
  capturedPieces: Array<{
    piece: string;
    color: 'white' | 'black';
    capturedAtMove: number;
  }>;
  gameStatus: 'active' | 'checkmate' | 'stalemate' | 'draw' | 'resigned';
  metadata?: Record<string, unknown>;
}

/**
 * Create a new game state
 */
export function createGameState(
  boardSize: { rows: number; cols: number } = { rows: 8, cols: 8 }
): GameState {
  return {
    position: createInitialPositionForSize(boardSize),
    moveHistory: [],
    capturedPieces: [],
    gameStatus: 'active',
    metadata: {},
  };
}

/**
 * Apply a move to the game state
 */
export function applyMove(gameState: GameState, move: Move): GameState {
  if (gameState.gameStatus !== 'active') {
    throw new Error('Cannot make moves in finished game');
  }

  // Validate move
  if (!isValidMove(gameState, move)) {
    throw new Error('Invalid move');
  }

  // Create new position
  const newPosition = applyMoveToPosition(gameState.position, move);

  // Update captured pieces if applicable
  const newCapturedPieces = [...gameState.capturedPieces];
  if (move.capturedPiece) {
    newCapturedPieces.push({
      piece: move.capturedPiece,
      color: move.color === 'white' ? 'black' : 'white',
      capturedAtMove: move.moveNumber,
    });
  }

  // Check for game end conditions
  const newGameStatus = checkGameEnd(newPosition);

  return {
    position: newPosition,
    moveHistory: [...gameState.moveHistory, move],
    capturedPieces: newCapturedPieces,
    gameStatus: newGameStatus,
    metadata: gameState.metadata,
  };
}

/**
 * Undo the last move
 */
export function undoMove(gameState: GameState): GameState {
  if (gameState.moveHistory.length === 0) {
    throw new Error('No moves to undo');
  }

  const newMoveHistory = gameState.moveHistory.slice(0, -1);
  const newCapturedPieces = gameState.capturedPieces.filter(
    piece => piece.capturedAtMove < gameState.moveHistory.length
  );

  // Reconstruct position from move history
  let position = createInitialPositionForSize({
    rows: gameState.position.board.length,
    cols: gameState.position.board[0]?.length || 8,
  });

  for (const move of newMoveHistory) {
    position = applyMoveToPosition(position, move);
  }

  return {
    position,
    moveHistory: newMoveHistory,
    capturedPieces: newCapturedPieces,
    gameStatus: 'active',
    metadata: gameState.metadata,
  };
}

/**
 * Check if a move is valid
 */
export function isValidMove(gameState: GameState, move: Move): boolean {
  // Basic validation
  if (move.color !== gameState.position.currentTurn) {
    return false;
  }

  if (gameState.gameStatus !== 'active') {
    return false;
  }

  // Check if source square has a piece
  const fromCoords = squareToCoords(move.from);
  const piece = gameState.position.board[fromCoords.row]?.[fromCoords.col];

  if (!piece || piece.toLowerCase() !== move.piece.toLowerCase()) {
    return false;
  }

  // Check if destination is different from source
  if (move.from === move.to) {
    return false;
  }

  // Additional validation would go here (check for check, piece movement rules, etc.)
  // This is a simplified version

  return true;
}

/**
 * Apply a move to a position
 */
function applyMoveToPosition(position: Position, move: Move): Position {
  const newBoard = position.board.map(row => [...row]);
  const fromCoords = squareToCoords(move.from);
  const toCoords = squareToCoords(move.to);

  // Move the piece
  const piece = newBoard[fromCoords.row]?.[fromCoords.col];
  if (newBoard[fromCoords.row]) {
    newBoard[fromCoords.row][fromCoords.col] = null;
  }
  if (newBoard[toCoords.row] && piece) {
    newBoard[toCoords.row][toCoords.col] = piece;
  }

  // Update turn
  const newTurn = position.currentTurn === 'white' ? 'black' : 'white';

  // Update move number
  const newMoveNumber =
    position.currentTurn === 'black'
      ? position.moveNumber + 1
      : position.moveNumber;

  // Update half move clock (reset on capture or pawn move)
  // Note: This is a simplified version - in a full implementation,
  // you'd need access to the rules to check if the piece can promote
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
    enPassantTarget: null, // Simplified - would need proper en passant logic
    castlingRights: position.castlingRights, // Simplified - would need proper castling logic
    pieceMoved: newPieceMoved,
  };
}

/**
 * Check for game end conditions
 */
function checkGameEnd(position: Position): GameState['gameStatus'] {
  // Simplified game end detection
  // In a real implementation, this would check for:
  // - Checkmate
  // - Stalemate
  // - Draw by repetition
  // - Draw by 50-move rule
  // - Draw by insufficient material

  // For now, just check for 50-move rule
  if (position.halfMoveClock >= 100) {
    return 'draw';
  }

  return 'active';
}

/**
 * Create initial position for a given board size
 */
function createInitialPositionForSize(size: {
  rows: number;
  cols: number;
}): Position {
  const board: (string | null)[][] = [];

  // Create empty board
  for (let row = 0; row < size.rows; row++) {
    board[row] = new Array(size.cols).fill(null);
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
 * Convert square notation to coordinates
 */
function squareToCoords(square: string): { row: number; col: number } {
  const col = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const row = parseInt(square[1] || '0', 10) - 1;
  return { row, col };
}

/**
 * Get piece at a specific square
 */
export function getPieceAt(position: Position, square: string): string | null {
  const { row, col } = squareToCoords(square);
  if (
    row >= 0 &&
    row < position.board.length &&
    col >= 0 &&
    col < (position.board[row]?.length || 0)
  ) {
    return position.board[row]?.[col] || null;
  }
  return null;
}

/**
 * Convert position to flat object for compatibility with existing components
 */
export function positionToFlat(position: Position): Record<string, string> {
  const flat: Record<string, string> = {};
  for (let row = 0; row < position.board.length; row++) {
    const boardRow = position.board[row];
    if (boardRow) {
      for (let col = 0; col < boardRow.length; col++) {
        const piece = boardRow[col];
        if (piece) {
          const square =
            String.fromCharCode('a'.charCodeAt(0) + col) + (row + 1);
          flat[square] = piece;
        }
      }
    }
  }
  // Add turn information for compatibility
  flat['turn'] = position.currentTurn;
  return flat;
}

/**
 * Serialize game state to string
 */
export function serializeGameState(gameState: GameState): string {
  return JSON.stringify({
    position: positionToFEN(gameState.position),
    moveHistory: gameState.moveHistory.map(encodeMoveDelta),
    capturedPieces: gameState.capturedPieces,
    gameStatus: gameState.gameStatus,
    metadata: gameState.metadata,
  });
}

/**
 * Deserialize game state from string
 */
export function deserializeGameState(serialized: string): GameState {
  const data = JSON.parse(serialized);

  return {
    position: parseFEN(data.position),
    moveHistory: data.moveHistory.map((delta: MoveDelta, index: number) =>
      decodeMoveDelta(delta, index + 1, index % 2 === 0 ? 'white' : 'black')
    ),
    capturedPieces: data.capturedPieces,
    gameStatus: data.gameStatus,
    metadata: data.metadata,
  };
}

/**
 * Get legal moves for a position
 */
export function getLegalMoves(
  gameState: GameState,
  rules: GameRules,
  fromSquare?: string
): Move[] {
  const position = gameState.position;

  // Get all legal moves for the current player
  const allLegalMoves = generateLegalMoves(
    position,
    position.currentTurn,
    rules,
    gameState as any // Cast to GameStateWithMetadata for compatibility
  );

  // If fromSquare is specified, filter to only moves from that square
  if (fromSquare) {
    return allLegalMoves.filter(move => move.from === fromSquare);
  }

  return allLegalMoves;
}
