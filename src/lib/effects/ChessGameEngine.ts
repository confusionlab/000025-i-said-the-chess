/**
 * Chess Game Engine Integration
 * Bridges the GameEngine with the existing chess game system
 */

import { GameEngine } from './GameEngine';
import { GameContext, Piece, GameState } from './types';
import { GameCoreState, CapturedPiece } from '../gameCore';
import { squareToCoords, decodePiece } from '../serialization';

// Define Move interface locally since it's not exported from gameCore
interface Move {
  from: string;
  to: string;
  piece: string;
  color: 'white' | 'black';
  moveNumber: number;
  promotion?: string;
  capturedPiece?: string;
}

export class ChessGameEngine extends GameEngine {
  private pieceTypeCache: Map<string, any> = new Map();
  private gameStateCache: Map<string, GameCoreState> = new Map();

  constructor() {
    super();
    this.setupChessCommands();
    this.setupChessEvents();
  }

  /**
   * Convert chess move to GameContext
   */
  createMoveContext(
    move: Move,
    gameState: GameCoreState,
    event: string = 'OnMove'
  ): GameContext {
    const sourcePiece = this.getPieceFromSquare(move.from, gameState);
    const targetPiece = this.getPieceFromSquare(move.to, gameState);

    return {
      gameState: this.convertGameState(gameState),
      event,
      sourcePiece: sourcePiece || undefined,
      targetPiece: targetPiece || undefined,
      sourceSquare: move.from,
      targetSquare: move.to,
      metadata: {
        move,
        gameState: this.sanitizeGameState(gameState),
        moveNumber: gameState.moveCount,
        timestamp: new Date(),
      },
    };
  }

  /**
   * Create capture context
   */
  createCaptureContext(
    capturedPiece: CapturedPiece,
    capturingPiece: Piece | null,
    gameState: GameCoreState
  ): GameContext {
    return {
      gameState: this.convertGameState(gameState),
      event: 'OnCapture',
      sourcePiece: capturingPiece || undefined,
      targetPiece: this.convertCapturedPieceToPiece(capturedPiece) || undefined,
      sourceSquare: capturedPiece.square,
      targetSquare: capturedPiece.square,
      metadata: {
        capturedPiece,
        gameState: this.sanitizeGameState(gameState),
        captureTime: capturedPiece.timestamp,
      },
    };
  }

  /**
   * Create promotion context
   */
  createPromotionContext(
    move: Move,
    gameState: GameCoreState,
    promotionPiece: Piece
  ): GameContext {
    return {
      gameState: this.convertGameState(gameState),
      event: 'OnPromotion',
      sourcePiece: this.getPieceFromSquare(move.from, gameState) || undefined,
      targetPiece: promotionPiece,
      sourceSquare: move.from,
      targetSquare: move.to,
      metadata: {
        move,
        promotionPiece,
        gameState: this.sanitizeGameState(gameState),
      },
    };
  }

  /**
   * Get piece from square
   */
  private getPieceFromSquare(
    square: string,
    gameState: GameCoreState
  ): Piece | null {
    const coords = squareToCoords(square);
    const pieceString = gameState.position.board[coords.row]?.[coords.col];

    if (!pieceString) return null;

    return this.convertPieceStringToPiece(pieceString, square, gameState);
  }

  /**
   * Convert piece string to Piece object
   */
  private convertPieceStringToPiece(
    pieceString: string,
    square: string,
    gameState: GameCoreState
  ): Piece | null {
    try {
      const decoded = decodePiece(pieceString);
      const { color, pieceTypeId, instanceId } = decoded;

      // Get piece type definition
      const pieceType = this.getPieceType(pieceTypeId);
      if (!pieceType) return null;

      return {
        id: instanceId || `${pieceTypeId}-${square}`,
        name: pieceType.name,
        type: pieceTypeId,
        color: color as 'white' | 'black' | 'neutral',
        is_object_piece: pieceType.is_object_piece || false,
        effects: pieceType.effects || [],
        statuses: this.getPieceStatuses(instanceId || null, gameState),
        metadata: {
          square,
          instanceId,
          pieceTypeId: pieceType.id,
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
  private convertCapturedPieceToPiece(
    capturedPiece: CapturedPiece
  ): Piece | null {
    try {
      const decoded = decodePiece(capturedPiece.piece);
      const { color, pieceTypeId, instanceId } = decoded;

      const pieceType = this.getPieceType(pieceTypeId);
      if (!pieceType) return null;

      return {
        id: instanceId || `${pieceTypeId}-captured`,
        name: pieceType.name,
        type: pieceTypeId,
        color: color as 'white' | 'black' | 'neutral',
        is_object_piece: pieceType.is_object_piece || false,
        effects: pieceType.effects || [],
        statuses: [],
        metadata: {
          square: capturedPiece.square,
          instanceId,
          pieceTypeId: pieceType.id,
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
   * Convert GameCoreState to GameState
   */
  private convertGameState(gameState: GameCoreState): GameState {
    const pieces: Piece[] = [];

    // Convert all pieces on the board
    for (let row = 0; row < gameState.position.board.length; row++) {
      const boardRow = gameState.position.board[row];
      if (boardRow) {
        for (let col = 0; col < boardRow.length; col++) {
          const pieceString = boardRow[col];
          if (pieceString) {
            const square = this.coordsToSquare(row, col);
            const piece = this.convertPieceStringToPiece(
              pieceString,
              square,
              gameState
            );
            if (piece) pieces.push(piece);
          }
        }
      }
    }

    return {
      pieces,
      board: this.convertBoardToObject(gameState.position.board),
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
   * Convert board array to object
   */
  private convertBoardToObject(
    board: (string | null)[][]
  ): Record<string, string | null> {
    const result: Record<string, string | null> = {};

    for (let row = 0; row < board.length; row++) {
      const boardRow = board[row];
      if (boardRow) {
        for (let col = 0; col < boardRow.length; col++) {
          const square = this.coordsToSquare(row, col);
          result[square] = boardRow[col] || null;
        }
      }
    }

    return result;
  }

  /**
   * Convert coordinates to square notation
   */
  private coordsToSquare(row: number, col: number): string {
    const file = String.fromCharCode(97 + col); // a-h
    const rank = (8 - row).toString(); // 1-8
    return file + rank;
  }

  /**
   * Get piece type definition
   */
  private getPieceType(type: string): any {
    if (this.pieceTypeCache.has(type)) {
      return this.pieceTypeCache.get(type);
    }

    // This would normally fetch from Convex
    // For now, return a mock piece type
    const pieceType = {
      id: type,
      name: type.charAt(0).toUpperCase() + type.slice(1),
      is_object_piece: false,
      effects: [],
    };

    this.pieceTypeCache.set(type, pieceType);
    return pieceType;
  }

  /**
   * Get piece statuses from game state
   */
  private getPieceStatuses(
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
  private sanitizeGameState(gameState: GameCoreState): any {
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
   * Setup chess-specific commands
   */
  private setupChessCommands(): void {
    // SendMessage command
    this.registerCommand(
      'SendMessage',
      async (params: any, _context: GameContext) => {
        console.log(`[Chess] ${params.message}`);
        if (params.toConsole !== false) {
          console.log(`[Chess] ${params.message}`);
        }
      }
    );

    // ApplyStatus command
    this.registerCommand(
      'ApplyStatus',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(params.piece, context);
        if (!piece) {
          console.warn(`Piece not found: ${params.piece}`);
          return;
        }

        // Apply status to piece
        if (!piece.statuses) piece.statuses = [];
        piece.statuses.push({
          name: params.status,
          duration: params.duration || 1,
          appliedAt: Date.now(),
          metadata: params.metadata,
        });

        console.log(
          `Applied status '${params.status}' to piece '${piece.name}'`
        );
      }
    );

    // RemoveStatus command
    this.registerCommand(
      'RemoveStatus',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(params.piece, context);
        if (!piece || !piece.statuses) return;

        piece.statuses = piece.statuses.filter(
          (status: any) => status.name !== params.status
        );

        console.log(
          `Removed status '${params.status}' from piece '${piece.name}'`
        );
      }
    );

    // LogEvent command
    this.registerCommand(
      'LogEvent',
      async (params: any, _context: GameContext) => {
        console.log(`[Chess Event] ${params.message}`);
      }
    );
  }

  /**
   * Setup chess-specific events
   */
  private setupChessEvents(): void {
    // Add any chess-specific event listeners here
    this.addEventListener('OnMove', async (context: GameContext) => {
      console.log(`Move: ${context.sourceSquare} to ${context.targetSquare}`);
    });

    this.addEventListener('OnCapture', async (context: GameContext) => {
      console.log(
        `Capture: ${context.sourcePiece?.name} captured ${context.targetPiece?.name}`
      );
    });

    this.addEventListener('OnCaptured', async (context: GameContext) => {
      console.log(`Captured: ${context.targetPiece?.name} was captured`);
    });
  }

  /**
   * Get piece from context
   */
  private getPieceFromContext(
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
          return pieces.find((p: any) => p.id === pieceRef) || null;
        }
        return null;
    }
  }

  /**
   * Cache piece type for performance
   */
  cachePieceType(type: string, pieceType: any): void {
    this.pieceTypeCache.set(type, pieceType);
  }

  /**
   * Clear caches
   */
  clearCaches(): void {
    this.pieceTypeCache.clear();
    this.gameStateCache.clear();
  }
}
