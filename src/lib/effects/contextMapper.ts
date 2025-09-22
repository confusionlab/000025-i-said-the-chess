/**
 * Context Mapping Utilities
 * Helper functions for mapping between chess game state and GameEngine context
 */

import { GameContext, Piece, GameState } from './types';
import { GameCoreState, CapturedPiece } from '../gameCore';
import { Move, squareToCoords, decodePiece } from '../serialization';

/**
 * Map chess move to GameEngine context
 */
export function mapMoveToContext(
  move: Move,
  gameState: GameCoreState,
  event: string = 'OnMove',
  pieceDefinitions?: Map<string, any>
): GameContext {
  const sourcePiece = getPieceFromSquare(
    move.from,
    gameState,
    pieceDefinitions
  );
  const targetPiece = getPieceFromSquare(move.to, gameState, pieceDefinitions);

  return {
    gameState: mapGameState(gameState, pieceDefinitions),
    event,
    sourcePiece,
    targetPiece,
    sourceSquare: move.from,
    targetSquare: move.to,
    metadata: {
      move,
      gameState: sanitizeGameState(gameState),
      moveNumber: gameState.moveCount,
      timestamp: new Date(),
    },
  };
}

/**
 * Map capture event to GameEngine context
 */
export function mapCaptureToContext(
  capturedPiece: CapturedPiece,
  capturingPiece: Piece | null,
  gameState: GameCoreState,
  pieceDefinitions?: Map<string, any>,
  event: string = 'OnCapture'
): GameContext {
  console.log(`[DEBUG] mapCaptureToContext called with event: ${event}`);
  console.log(`[DEBUG] capturedPiece:`, capturedPiece);
  console.log(`[DEBUG] capturingPiece:`, capturingPiece);

  const context = {
    gameState: mapGameState(gameState, pieceDefinitions),
    event,
    sourcePiece: capturingPiece,
    targetPiece: mapCapturedPieceToPiece(capturedPiece, pieceDefinitions),
    sourceSquare: capturedPiece.square,
    targetSquare: capturedPiece.square,
    metadata: {
      capturedPiece,
      gameState: sanitizeGameState(gameState),
      captureTime: capturedPiece.timestamp,
    },
  };

  console.log(`[DEBUG] Created context for event ${event}:`, {
    event: context.event,
    sourcePiece: context.sourcePiece?.name,
    targetPiece: context.targetPiece?.name,
    sourceSquare: context.sourceSquare,
    targetSquare: context.targetSquare,
  });

  return context;
}

/**
 * Map promotion event to GameEngine context
 */
export function mapPromotionToContext(
  move: Move,
  gameState: GameCoreState,
  promotionPiece: Piece
): GameContext {
  return {
    gameState: mapGameState(gameState),
    event: 'OnPromotion',
    sourcePiece: getPieceFromSquare(move.from, gameState),
    targetPiece: promotionPiece,
    sourceSquare: move.from,
    targetSquare: move.to,
    metadata: {
      move,
      promotionPiece,
      gameState: sanitizeGameState(gameState),
    },
  };
}

/**
 * Map GameCoreState to GameState
 */
export function mapGameState(
  gameState: GameCoreState,
  pieceDefinitions?: Map<string, any>
): GameState {
  const pieces: Piece[] = [];

  // Convert all pieces on the board
  console.log(`[DEBUG] Board state:`, gameState.position.board);
  for (let row = 0; row < gameState.position.board.length; row++) {
    const boardRow = gameState.position.board[row];
    if (boardRow) {
      for (let col = 0; col < boardRow.length; col++) {
        const pieceString = boardRow[col];
        if (pieceString) {
          const square = coordsToSquare(row, col);
          console.log(`[DEBUG] Piece at ${square}: ${pieceString}`);
          const piece = mapPieceStringToPiece(
            pieceString,
            square,
            gameState,
            pieceDefinitions
          );
          if (piece) {
            console.log(`[DEBUG] Mapped to: ${piece.name}(${piece.id})`);
            pieces.push(piece);
          }
        }
      }
    }
  }

  return {
    pieces,
    board: mapBoardToObject(gameState.position.board),
    metadata: {
      gameId: gameState.gameId,
      moveCount: gameState.moveCount,
      currentTurn: gameState.position.currentTurn,
      gameStatus: gameState.gameStatus,
      capturedPieces: gameState.capturedPieces,
      carriedObjects: (gameState as any).metadata?.carriedObjects || {},
    },
  };
}

/**
 * Get piece from square
 */
export function getPieceFromSquare(
  square: string,
  gameState: GameCoreState,
  pieceDefinitions?: Map<string, any>
): Piece | null {
  const coords = squareToCoords(square);
  const pieceString = gameState.position.board[coords.row]?.[coords.col];

  if (!pieceString) return null;

  return mapPieceStringToPiece(
    pieceString,
    square,
    gameState,
    pieceDefinitions
  );
}

/**
 * Convert piece string to Piece object
 */
export function mapPieceStringToPiece(
  pieceString: string,
  square: string,
  gameState: GameCoreState,
  pieceDefinitions?: Map<string, any>
): Piece | null {
  try {
    const { color, pieceTypeId, instanceId } = decodePiece(pieceString);

    // Get piece definition if available
    const pieceDef = pieceDefinitions?.get(pieceTypeId);
    const effects = pieceDef?.effects || [];

    return {
      id: instanceId || `${pieceTypeId}-${square}`,
      name:
        pieceDef?.name ||
        pieceTypeId.charAt(0).toUpperCase() + pieceTypeId.slice(1),
      type: pieceTypeId,
      color: color as 'white' | 'black' | 'neutral',
      is_object_piece: pieceDef?.is_object_piece || false,
      effects: effects,
      statuses: getPieceStatuses(instanceId || null, gameState),
      metadata: {
        square,
        instanceId,
        pieceTypeId: pieceTypeId,
      },
    };
  } catch (error) {
    console.error('Error converting piece string to piece:', error);
    return null;
  }
}

/**
 * Convert captured piece to Piece object
 */
export function mapCapturedPieceToPiece(
  capturedPiece: CapturedPiece,
  pieceDefinitions?: Map<string, any>
): Piece | null {
  try {
    const { color, pieceTypeId, instanceId } = decodePiece(capturedPiece.piece);

    // Get piece definition if available
    const pieceDef = pieceDefinitions?.get(pieceTypeId);
    const effects = pieceDef?.effects || [];

    return {
      id: instanceId || `${pieceTypeId}-captured`,
      name:
        pieceDef?.name ||
        pieceTypeId.charAt(0).toUpperCase() + pieceTypeId.slice(1),
      type: pieceTypeId,
      color: color as 'white' | 'black' | 'neutral',
      is_object_piece: pieceDef?.is_object_piece || false,
      effects: effects,
      statuses: [],
      metadata: {
        square: capturedPiece.square,
        instanceId,
        pieceTypeId: pieceTypeId,
        capturedAt: capturedPiece.timestamp,
        moveNumber: capturedPiece.moveNumber,
      },
    };
  } catch (error) {
    console.error('Error converting captured piece to piece:', error);
    return null;
  }
}

/**
 * Convert board array to object
 */
export function mapBoardToObject(
  board: (string | null)[][]
): Record<string, string | null> {
  const result: Record<string, string | null> = {};

  for (let row = 0; row < board.length; row++) {
    const boardRow = board[row];
    if (boardRow) {
      for (let col = 0; col < boardRow.length; col++) {
        const square = coordsToSquare(row, col);
        result[square] = boardRow[col] || null;
      }
    }
  }

  return result;
}

/**
 * Convert coordinates to square notation
 */
export function coordsToSquare(row: number, col: number): string {
  const file = String.fromCharCode(97 + col); // a-h
  const rank = (8 - row).toString(); // 1-8
  return file + rank;
}

/**
 * Get piece statuses from game state
 */
export function getPieceStatuses(
  instanceId: string | null,
  _gameState: GameCoreState
): any[] {
  if (!instanceId) return [];

  // This would normally check gameState.metadata for piece statuses
  // For now, return empty array
  return [];
}

/**
 * Sanitize game state for metadata
 */
export function sanitizeGameState(gameState: GameCoreState): any {
  return {
    gameId: gameState.gameId,
    moveCount: gameState.moveCount,
    currentTurn: gameState.position.currentTurn,
    gameStatus: gameState.gameStatus,
    boardSize: {
      rows: gameState.position.board.length,
      cols: gameState.position.board[0]?.length || 0,
    },
  };
}

/**
 * Get piece from context by reference
 */
export function getPieceFromContext(
  pieceRef: string,
  context: GameContext
): Piece | null {
  switch (pieceRef) {
    case 'source_piece':
    case 'capturing_piece':
      return context.sourcePiece || null;
    case 'target_piece':
    case 'captured_piece':
      return context.targetPiece || null;
    default:
      // Try to find by ID in game state
      if (context.gameState.pieces) {
        const pieces = Array.isArray(context.gameState.pieces)
          ? context.gameState.pieces
          : Object.values(context.gameState.pieces);
        return pieces.find(p => p.id === pieceRef) || null;
      }
      return null;
  }
}

/**
 * Create event context for specific game events
 */
export function createEventContext(
  event: string,
  gameState: GameCoreState,
  additionalData: any = {}
): GameContext {
  return {
    gameState: mapGameState(gameState),
    event,
    sourcePiece: null,
    targetPiece: null,
    sourceSquare: undefined,
    targetSquare: undefined,
    metadata: {
      gameState: sanitizeGameState(gameState),
      ...additionalData,
    },
  };
}
