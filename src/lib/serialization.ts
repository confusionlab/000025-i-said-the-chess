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
  pieceMoved: Set<string>; // Track which pieces have moved (using piece ID + color)
}

/**
 * Generate a unique ID for a piece instance
 */
export function generatePieceInstanceId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Encode a piece as a stable string using piece type ID
 * Format: "w:<id>" or "b:<id>" (legacy format for backward compatibility)
 */
export function encodePiece(
  color: 'white' | 'black',
  pieceTypeId: string
): string {
  const prefix = color === 'white' ? 'w' : 'b';
  return `${prefix}:${pieceTypeId}`;
}

/**
 * Encode a piece with a unique instance ID
 * Format: "w:<id>:<instanceId>"
 */
export function encodePieceWithInstanceId(
  color: 'white' | 'black',
  pieceTypeId: string,
  instanceId?: string
): string {
  const prefix = color === 'white' ? 'w' : 'b';
  const uniqueId = instanceId || generatePieceInstanceId();
  return `${prefix}:${pieceTypeId}:${uniqueId}`;
}

/**
 * Decode an encoded piece string back to color and piece type ID
 */
export function decodePiece(encoded: string): {
  color: 'white' | 'black';
  pieceTypeId: string;
  instanceId?: string;
} {
  const parts = encoded.split(':');
  if (parts.length < 2) {
    // Fallback: treat as unknown white piece id
    return { color: 'white', pieceTypeId: encoded };
  }

  const prefix = parts[0];
  const pieceTypeId = parts[1];
  const instanceId = parts[2]; // Optional instance ID
  const color = prefix === 'w' ? 'white' : 'black';

  return { color, pieceTypeId, instanceId: instanceId || undefined };
}

/**
 * Generate a unique piece identifier for tracking moves
 * For pieces with instance IDs, returns the full identifier
 * For legacy pieces without instance IDs, generates one
 */
export function getPieceIdentifier(piece: string): string {
  const decoded = decodePiece(piece);

  // If piece already has an instance ID, return as-is
  if (decoded.instanceId) {
    return piece;
  }

  // For legacy pieces without instance ID, generate one
  const instanceId = generatePieceInstanceId();
  return encodePieceWithInstanceId(
    decoded.color,
    decoded.pieceTypeId,
    instanceId
  );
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
 * Format: <board> <turn> <move_number> <half_move_clock> <en_passant> <castling> <moved_pieces>
 */
export function positionToFEN(position: Position): string {
  const boardStr = boardToFENString(position.board);
  const turn = position.currentTurn === 'white' ? 'w' : 'b';
  const moveNumber = position.moveNumber.toString();
  const halfMoveClock = position.halfMoveClock.toString();
  const enPassant = position.enPassantTarget || '-';
  const castling = getCastlingString(position.castlingRights);
  const movedPieces = Array.from(position.pieceMoved).join(',');

  return `${boardStr} ${turn} ${moveNumber} ${halfMoveClock} ${enPassant} ${castling} ${movedPieces}`;
}

/**
 * Parse a FEN-like string to position
 */
export function parseFEN(fen: string): Position {
  const parts = fen.split(' ');
  if (parts.length < 6) {
    throw new Error('Invalid FEN format');
  }

  const [
    boardStr,
    turn,
    moveNumber,
    halfMoveClock,
    enPassant,
    castling,
    movedPiecesStr,
  ] = parts as [string, string, string, string, string, string, string?];

  const movedPieces =
    movedPiecesStr && movedPiecesStr !== ''
      ? new Set(movedPiecesStr.split(',').filter(s => s !== ''))
      : new Set<string>();

  return {
    board: parseBoardString(boardStr),
    currentTurn: turn === 'w' ? 'white' : 'black',
    moveNumber: parseInt(moveNumber, 10),
    halfMoveClock: parseInt(halfMoveClock, 10),
    enPassantTarget: enPassant === '-' ? null : enPassant,
    castlingRights: parseCastlingString(castling),
    pieceMoved: movedPieces,
  };
}

/**
 * Convert board array to FEN string format
 */
function boardToFENString(board: (string | null)[][]): string {
  // Modular encoding: each square is a token, '-' for empty; squares separated by commas, rows by '/'
  const rows: string[] = [];
  for (const row of board) {
    const tokens = row.map(cell => (cell === null ? '-' : cell));
    rows.push(tokens.join(','));
  }
  return rows.join('/');
}

/**
 * Parse board string from FEN format
 */
function parseBoardString(boardStr: string): (string | null)[][] {
  // Parse tokens separated by commas; '-' denotes empty
  const rowStrs = boardStr.split('/');
  const board: (string | null)[][] = [];
  for (const rowStr of rowStrs) {
    if (rowStr.trim() === '') {
      board.push([]);
      continue;
    }
    const tokens = rowStr.split(',');
    const row: (string | null)[] = tokens.map(t => (t === '-' ? null : t));
    board.push(row);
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
  const row = parseInt(square.slice(1), 10) - 1;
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
 * @deprecated This function uses hardcoded chess setup. Use modular board system instead.
 */
export function createInitialPosition(): Position {
  // This function is deprecated and should not be used
  // Board setup should be handled by the modular board system
  throw new Error(
    'createInitialPosition() is deprecated. Use modular board system instead.'
  );
}
