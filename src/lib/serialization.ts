/**
 * Serialization utilities for game state and moves
 * Implements FEN-like position format and move delta encoding
 */

export interface Position {
  board: (string | null)[][]; // 2D array representing the board
  currentTurn: 'white' | 'black';
  moveNumber: number;
  halfMoveClock: number; // For 50-move rule
  enPassantTarget: string | null; // Square where en passant is possible
  castlingRights: {
    white: { kingside: boolean; queenside: boolean };
    black: { kingside: boolean; queenside: boolean };
  };
}

export interface Move {
  from: string; // e.g., "e2"
  to: string; // e.g., "e4"
  piece: string; // Piece type identifier
  color: 'white' | 'black';
  capturedPiece?: string; // If a piece was captured
  promotion?: string; // If piece was promoted
  isCastling?: boolean;
  isEnPassant?: boolean;
  moveNumber: number;
  notation: string; // Standard algebraic notation
}

export interface MoveDelta {
  from: string;
  to: string;
  piece: string;
  capturedPiece?: string;
  promotion?: string;
  isCastling?: boolean;
  isEnPassant?: boolean;
}

/**
 * Convert a position to FEN-like string format
 * Format: <board> <turn> <move_number> <half_move_clock> <en_passant> <castling>
 */
export function positionToFEN(position: Position): string {
  const boardStr = boardToFENString(position.board);
  const turn = position.currentTurn === 'white' ? 'w' : 'b';
  const moveNumber = position.moveNumber.toString();
  const halfMoveClock = position.halfMoveClock.toString();
  const enPassant = position.enPassantTarget || '-';
  const castling = getCastlingString(position.castlingRights);

  return `${boardStr} ${turn} ${moveNumber} ${halfMoveClock} ${enPassant} ${castling}`;
}

/**
 * Parse a FEN-like string to position
 */
export function parseFEN(fen: string): Position {
  const parts = fen.split(' ');
  if (parts.length !== 6) {
    throw new Error('Invalid FEN format');
  }

  const [boardStr, turn, moveNumber, halfMoveClock, enPassant, castling] =
    parts;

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
 * Convert board array to FEN string format
 */
function boardToFENString(board: (string | null)[][]): string {
  const rows: string[] = [];

  for (const row of board) {
    let rowStr = '';
    let emptyCount = 0;

    for (const square of row) {
      if (square === null) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          rowStr += emptyCount.toString();
          emptyCount = 0;
        }
        rowStr += square;
      }
    }

    if (emptyCount > 0) {
      rowStr += emptyCount.toString();
    }

    rows.push(rowStr);
  }

  return rows.join('/');
}

/**
 * Parse board string from FEN format
 */
function parseBoardString(boardStr: string): (string | null)[][] {
  const rows = boardStr.split('/');
  const board: (string | null)[][] = [];

  for (const row of rows) {
    const boardRow: (string | null)[] = [];

    for (const char of row) {
      if (char >= '1' && char <= '9') {
        // Add empty squares
        const count = parseInt(char, 10);
        for (let i = 0; i < count; i++) {
          boardRow.push(null);
        }
      } else {
        // Add piece
        boardRow.push(char);
      }
    }

    board.push(boardRow);
  }

  return board;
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
 * Encode a move as a delta (minimal representation)
 */
export function encodeMoveDelta(move: Move): MoveDelta {
  return {
    from: move.from,
    to: move.to,
    piece: move.piece,
    capturedPiece: move.capturedPiece,
    promotion: move.promotion,
    isCastling: move.isCastling,
    isEnPassant: move.isEnPassant,
  };
}

/**
 * Decode a move delta back to full move
 */
export function decodeMoveDelta(
  delta: MoveDelta,
  moveNumber: number,
  color: 'white' | 'black'
): Move {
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
 * Generate standard algebraic notation for a move
 */
function generateNotation(delta: MoveDelta): string {
  if (delta.isCastling) {
    return delta.to === 'g1' || delta.to === 'g8' ? 'O-O' : 'O-O-O';
  }

  let notation = delta.piece;

  // Add disambiguation if needed (simplified)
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
export function squareToCoords(square: string): { row: number; col: number } {
  const col = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const row = parseInt(square[1], 10) - 1;
  return { row, col };
}

/**
 * Convert coordinates to square notation
 */
export function coordsToSquare(row: number, col: number): string {
  const colChar = String.fromCharCode('a'.charCodeAt(0) + col);
  return `${colChar}${row + 1}`;
}

/**
 * Validate FEN string format
 */
export function validateFEN(fen: string): { isValid: boolean; error?: string } {
  try {
    const position = parseFEN(fen);

    // Basic validation
    if (position.board.length === 0) {
      return { isValid: false, error: 'Empty board' };
    }

    if (position.moveNumber < 1) {
      return { isValid: false, error: 'Invalid move number' };
    }

    if (position.halfMoveClock < 0) {
      return { isValid: false, error: 'Invalid half move clock' };
    }

    return { isValid: true };
  } catch (error) {
    return {
      isValid: false,
      error: error instanceof Error ? error.message : 'Invalid FEN format',
    };
  }
}

/**
 * Create initial position for a standard 8x8 chess board
 */
export function createInitialPosition(): Position {
  return {
    board: [
      ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
      ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
      ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
    ],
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
