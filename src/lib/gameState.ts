/**
 * Game state management and move validation utilities
 */

import {
  Position,
  Move,
  MoveDelta,
  positionToFEN,
  parseFEN,
  encodeMoveDelta,
  decodeMoveDelta,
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

  // Update half move clock
  const newHalfMoveClock =
    move.capturedPiece || move.piece.toLowerCase() === 'p'
      ? 0
      : position.halfMoveClock + 1;

  return {
    board: newBoard,
    currentTurn: newTurn,
    moveNumber: newMoveNumber,
    halfMoveClock: newHalfMoveClock,
    enPassantTarget: null, // Simplified - would need proper en passant logic
    castlingRights: position.castlingRights, // Simplified - would need proper castling logic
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

  // For standard 8x8, set up initial pieces
  if (size.rows === 8 && size.cols === 8) {
    // Black pieces
    board[0] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    board[1] = ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'];

    // White pieces
    board[6] = ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'];
    board[7] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  }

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
  };
}

/**
 * Convert square notation to coordinates
 */
function squareToCoords(square: string): { row: number; col: number } {
  const col = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const row = parseInt(square[1], 10) - 1;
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
    col < position.board[row].length
  ) {
    return position.board[row][col];
  }
  return null;
}

/**
 * Convert position to flat object for compatibility with existing components
 */
export function positionToFlat(position: Position): Record<string, string> {
  const flat: Record<string, string> = {};
  for (let row = 0; row < position.board.length; row++) {
    for (let col = 0; col < position.board[row].length; col++) {
      const piece = position.board[row][col];
      if (piece) {
        const square = String.fromCharCode('a'.charCodeAt(0) + col) + (row + 1);
        flat[square] = piece;
      }
    }
  }
  // Add turn information for compatibility
  flat.turn = position.currentTurn;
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
  fromSquare?: string
): Move[] {
  // This is a placeholder - in a real implementation, this would:
  // 1. Generate all possible moves for the current player
  // 2. Filter out moves that would put the king in check
  // 3. Return the legal moves

  const legalMoves: Move[] = [];

  // Simplified implementation - would need proper piece movement logic
  if (fromSquare) {
    // Return moves for a specific square
    // This would check the piece type and generate valid moves
  } else {
    // Return all legal moves for the current player
    // This would iterate through all pieces and generate moves
  }

  return legalMoves;
}
