/**
 * Persistence layer for game state and history
 * Provides utilities for serializing and hydrating data with Convex integration
 */

import { Id } from '../../convex/_generated/dataModel';

import { GameState, createGameState } from './gameState';
import {
  Position,
  Move,
  MoveDelta,
  encodePieceWithInstanceId,
} from './serialization';

export interface PersistedGameState {
  _id: Id<'game_states'>;
  board_id: Id<'boards'>;
  position: string; // FEN-like position string
  current_turn: 'white' | 'black';
  move_number: number;
  move_history: string[]; // Array of move strings
  captured_pieces: Array<{
    piece_type_id: Id<'piece_types'>;
    color: 'white' | 'black';
    captured_at_move: number;
  }>;
  game_status: 'active' | 'checkmate' | 'stalemate' | 'draw' | 'resigned';
  metadata?: Record<string, unknown>;
  _creationTime: number;
}

export interface PersistedBoard {
  _id: Id<'boards'>;
  name: string;
  size: {
    rows: number;
    cols: number;
  };
  layout: Array<{
    square: string;
    piece_type_id: Id<'piece_types'>;
    color: 'white' | 'black';
    initial_status?: string;
  }>;
  metadata?: Record<string, unknown>;
  _creationTime: number;
}

export interface PersistedPieceType {
  _id: Id<'piece_types'>;
  name: string;
  movement: {
    pattern: number[][];
    infiniteRays: boolean[]; // 8-element array for each direction: [up, down, left, right, up-left, up-right, down-left, down-right]
    canJump: boolean;
    firstMove?: number[][];
  };
  art_asset_id?: Id<'assets'>;
  effects?: Array<{
    id: string;
    name: string;
    trigger: {
      event: string;
      condition?: any;
    };
    commands: Array<{
      command: string;
      params?: any;
    }>;
    priority?: number;
  }>;
  is_king: boolean;
  metadata?: Record<string, unknown>;
  _creationTime: number;
}

/**
 * Convert GameState to PersistedGameState format
 */
export function gameStateToPersisted(
  gameState: GameState,
  boardId: Id<'boards'>,
  pieceTypeMap: Map<string, Id<'piece_types'>>
): Omit<PersistedGameState, '_id' | '_creationTime'> {
  return {
    board_id: boardId,
    position: serializePosition(gameState.position),
    current_turn: gameState.position.currentTurn,
    move_number: gameState.position.moveNumber,
    move_history: gameState.moveHistory.map(move => serializeMove(move)),
    captured_pieces: gameState.capturedPieces.map(captured => ({
      piece_type_id:
        pieceTypeMap.get(captured.piece) || ('' as Id<'piece_types'>),
      color: captured.color,
      captured_at_move: captured.capturedAtMove,
    })),
    game_status: gameState.gameStatus,
    metadata: gameState.metadata,
  };
}

/**
 * Convert PersistedGameState to GameState
 */
export function persistedToGameState(
  persisted: PersistedGameState,
  pieceTypeMap: Map<Id<'piece_types'>, string>
): GameState {
  return {
    position: deserializePosition(persisted.position),
    moveHistory: persisted.move_history.map((moveStr, index) =>
      deserializeMove(moveStr, index + 1, index % 2 === 0 ? 'white' : 'black')
    ),
    capturedPieces: persisted.captured_pieces.map(captured => ({
      piece: pieceTypeMap.get(captured.piece_type_id) || 'unknown',
      color: captured.color,
      capturedAtMove: captured.captured_at_move,
    })),
    gameStatus: persisted.game_status,
    metadata: persisted.metadata,
  };
}

/**
 * Serialize a position to FEN-like string
 */
export function serializePosition(position: Position): string {
  const boardStr = position.board
    .map(row => row.map(square => square || '1').join(''))
    .join('/');

  const turn = position.currentTurn === 'white' ? 'w' : 'b';
  const moveNumber = position.moveNumber.toString();
  const halfMoveClock = position.halfMoveClock.toString();
  const enPassant = position.enPassantTarget || '-';
  const castling = getCastlingString(position.castlingRights);

  return `${boardStr} ${turn} ${moveNumber} ${halfMoveClock} ${enPassant} ${castling}`;
}

/**
 * Deserialize a position from FEN-like string
 */
export function deserializePosition(positionStr: string): Position {
  const parts = positionStr.split(' ');
  if (parts.length !== 6) {
    throw new Error('Invalid position format');
  }

  const [boardStr, turn, moveNumber, halfMoveClock, enPassant, castling] =
    parts as [string, string, string, string, string, string];

  return {
    board: parseBoardString(boardStr),
    currentTurn: turn === 'w' ? 'white' : 'black',
    moveNumber: parseInt(moveNumber, 10),
    halfMoveClock: parseInt(halfMoveClock, 10),
    enPassantTarget: enPassant === '-' ? null : enPassant,
    castlingRights: parseCastlingString(castling),
  };
}

/**
 * Serialize a move to string
 */
export function serializeMove(move: Move): string {
  const delta: MoveDelta = {
    from: move.from,
    to: move.to,
    piece: move.piece,
    capturedPiece: move.capturedPiece,
    promotion: move.promotion,
    isCastling: move.isCastling,
    isEnPassant: move.isEnPassant,
  };

  return JSON.stringify(delta);
}

/**
 * Deserialize a move from string
 */
export function deserializeMove(
  moveStr: string,
  moveNumber: number,
  color: 'white' | 'black'
): Move {
  const delta: MoveDelta = JSON.parse(moveStr);

  return {
    from: delta.from,
    to: delta.to,
    piece: delta.piece,
    color,
    capturedPiece: delta.capturedPiece,
    promotion: delta.promotion,
    isCastling: delta.isCastling,
    isEnPassant: delta.isEnPassant,
    moveNumber,
    notation: generateNotation(delta),
  };
}

/**
 * Create a piece type map from persisted piece types
 */
export function createPieceTypeMap(
  pieceTypes: PersistedPieceType[]
): Map<Id<'piece_types'>, string> {
  const map = new Map<Id<'piece_types'>, string>();

  for (const pieceType of pieceTypes) {
    map.set(pieceType._id, pieceType.name);
  }

  return map;
}

/**
 * Create a reverse piece type map (name to ID)
 */
export function createReversePieceTypeMap(
  pieceTypes: PersistedPieceType[]
): Map<string, Id<'piece_types'>> {
  const map = new Map<string, Id<'piece_types'>>();

  for (const pieceType of pieceTypes) {
    map.set(pieceType.name, pieceType._id);
  }

  return map;
}

/**
 * Validate persisted game state
 */
export function validatePersistedGameState(persisted: PersistedGameState): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Validate position format
  try {
    deserializePosition(persisted.position);
  } catch (error) {
    errors.push(
      `Invalid position format: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }

  // Validate move history
  for (let i = 0; i < persisted.move_history.length; i++) {
    try {
      deserializeMove(
        persisted.move_history[i] || '',
        i + 1,
        i % 2 === 0 ? 'white' : 'black'
      );
    } catch (error) {
      errors.push(
        `Invalid move at index ${i}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  // Validate captured pieces
  for (const captured of persisted.captured_pieces) {
    if (captured.captured_at_move < 1) {
      errors.push('Invalid captured_at_move: must be >= 1');
    }
  }

  // Validate move number
  if (persisted.move_number < 1) {
    errors.push('Invalid move_number: must be >= 1');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Create a new game state from a board
 */
export function createGameStateFromBoard(board: PersistedBoard): GameState {
  const gameState = createGameState(board.size);

  // Set up initial position based on board layout
  const position = { ...gameState.position };

  for (const piece of board.layout) {
    const coords = squareToCoords(piece.square);
    if (
      coords.row >= 0 &&
      coords.row < board.size.rows &&
      coords.col >= 0 &&
      coords.col < board.size.cols
    ) {
      const boardRow = position.board[coords.row];
      if (boardRow) {
        boardRow[coords.col] = encodePieceWithInstanceId(
          piece.color,
          piece.piece_type_id as unknown as string
        );
      }
    }
  }

  return {
    ...gameState,
    position,
  };
}

/**
 * Get castling rights as string
 */
function getCastlingString(castling: Position['castlingRights']): string {
  let result = '';

  if (castling.white.kingside) result += 'K';
  if (castling.white.queenside) result += 'Q';
  if (castling.black.kingside) result += 'k';
  if (castling.black.queenside) result += 'q';

  return result || '-';
}

/**
 * Parse castling rights from string
 */
function parseCastlingString(castling: string): Position['castlingRights'] {
  return {
    white: {
      kingside: castling.includes('K'),
      queenside: castling.includes('Q'),
    },
    black: {
      kingside: castling.includes('k'),
      queenside: castling.includes('q'),
    },
  };
}

/**
 * Parse board string from tokenized format
 */
function parseBoardString(boardStr: string): (string | null)[][] {
  const rows = boardStr.split('/');
  const board: (string | null)[][] = [];

  for (const row of rows) {
    const boardRow: (string | null)[] = [];

    // Split by comma to get tokens
    const tokens = row.split(',');

    for (const token of tokens) {
      if (token === '--') {
        // Empty square
        boardRow.push(null);
      } else if (token.startsWith('w:') || token.startsWith('b:')) {
        // Piece with color and ID
        boardRow.push(token);
      } else if (token >= '1' && token <= '9') {
        // Legacy numeric empty squares
        const count = parseInt(token, 10);
        for (let i = 0; i < count; i++) {
          boardRow.push(null);
        }
      } else if (token.length === 1) {
        // Legacy single character piece
        boardRow.push(token);
      }
    }

    board.push(boardRow);
  }

  return board;
}

/**
 * Generate standard algebraic notation for a move
 */
function generateNotation(delta: MoveDelta): string {
  if (delta.isCastling) {
    return delta.to === 'g1' || delta.to === 'g8' ? 'O-O' : 'O-O-O';
  }

  let notation = delta.piece;
  notation += delta.from;

  if (delta.capturedPiece) {
    notation += 'x';
  } else {
    notation += '-';
  }

  notation += delta.to;

  if (delta.promotion) {
    notation += '=' + delta.promotion;
  }

  return notation;
}

/**
 * Convert square notation to coordinates
 */
function squareToCoords(square: string): { row: number; col: number } {
  const col = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const row = parseInt(square[1] || '0', 10) - 1;
  return { row, col };
}
