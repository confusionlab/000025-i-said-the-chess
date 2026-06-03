/**
 * Chess Game Engine Integration
 * Bridges the GameEngine with the existing chess game system
 */

import { GameEngine } from './GameEngine';
import { GameContext, Piece, GameState } from './types';
import { GameCoreState, CapturedPiece } from '../gameCore';
import { useGameStore } from '../../store/useGameStore';
import {
  squareToCoords,
  coordsToSquare,
  decodePiece,
  encodePieceWithInstanceId,
} from '../serialization';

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

type PendingMutation =
  | {
      kind: 'transform';
      square: string;
      newType: string;
      preserveInstance: boolean;
    }
  | {
      kind: 'destroy';
      square?: string;
      instanceId?: string;
      newType: null;
      preserveInstance: boolean;
    }
  | {
      kind: 'relocate';
      destinationSquare: string;
      square?: string;
      instanceId?: string;
      newType: null;
      preserveInstance: boolean;
    }
  | {
      kind: 'spawn';
      square: string;
      pieceType: string;
      color: 'white' | 'black' | 'neutral';
      overwrite: boolean;
    };

export class ChessGameEngine extends GameEngine {
  private pieceTypeCache: Map<string, any> = new Map();
  private gameStateCache: Map<string, GameCoreState> = new Map();
  // Queue of pending board mutations requested by commands
  private pendingMutations: PendingMutation[] = [];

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
  public getPieceFromSquare(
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
  public convertGameState(gameState: GameCoreState): GameState {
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
   * Convert coordinates to square notation (public version for mutations)
   */
  public coordsToSquarePublic(row: number, col: number): string {
    return coordsToSquare(row, col);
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
  public sanitizeGameState(gameState: GameCoreState): any {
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
      async (params: any, context: GameContext) => {
        let message = params.message;

        // Replace template variables
        if (typeof message === 'string') {
          message = message.replace(
            /\$\{sourcePieceId\}/g,
            context.sourcePiece?.id || 'unknown'
          );
          message = message.replace(
            /\$\{sourcePieceType\}/g,
            context.sourcePiece?.type || 'unknown'
          );
          message = message.replace(
            /\$\{targetPieceId\}/g,
            context.targetPiece?.id || 'unknown'
          );
          message = message.replace(
            /\$\{targetPieceType\}/g,
            context.targetPiece?.type || 'unknown'
          );
          message = message.replace(
            /\$\{sourceSquare\}/g,
            context.sourceSquare || 'unknown'
          );
          message = message.replace(
            /\$\{targetSquare\}/g,
            context.targetSquare || 'unknown'
          );
        }

        if (params.toConsole !== false) {
          console.log(`[Chess] ${message}`);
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

    // SpawnPiece command
    this.registerCommand(
      'SpawnPiece',
      async (params: any, context: GameContext) => {
        const pieceType =
          params.pieceType ||
          params.pieceTypeId ||
          params.type ||
          params.newType;
        const rawColor =
          params.color === 'source_piece' || params.color === 'source'
            ? context.sourcePiece?.color
            : params.color === 'target_piece' || params.color === 'target'
              ? context.targetPiece?.color
              : params.color;
        const color =
          rawColor === 'white' || rawColor === 'black' || rawColor === 'neutral'
            ? rawColor
            : context.sourcePiece?.color || 'white';
        const location =
          params.location ||
          params.square ||
          params.destination ||
          params.targetSquare ||
          context.targetSquare ||
          context.sourceSquare;

        if (!pieceType || !location) {
          console.warn(
            `[SpawnPiece] Invalid parameters: pieceType=${pieceType}, location=${location}`
          );
          return;
        }

        console.log(`[Chess] Spawning ${color} ${pieceType} at ${location}`);
        this.pendingMutations.push({
          kind: 'spawn',
          square: location,
          pieceType,
          color,
          overwrite: !!params.overwrite,
        });
      }
    );

    // DestroyPiece command
    this.registerCommand(
      'DestroyPiece',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(
          params.piece || 'target_piece',
          context
        );
        if (!piece) {
          console.warn(`Piece not found for destruction: ${params.piece}`);
          return;
        }

        console.log(`[Chess] Destroying piece: ${piece.name}`);
        // TODO: Implement actual piece destruction logic
      }
    );

    // MovePiece command
    this.registerCommand(
      'MovePiece',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(
          params.piece || 'source_piece',
          context
        );
        const fromSquare = params.from || context.sourceSquare;
        const toSquare = params.to || context.targetSquare;

        if (!piece || !fromSquare || !toSquare) {
          console.warn(
            `Invalid move parameters: piece=${piece?.name}, from=${fromSquare}, to=${toSquare}`
          );
          return;
        }

        console.log(
          `[Chess] Moving ${piece.name} from ${fromSquare} to ${toSquare}`
        );
        // TODO: Implement actual piece movement logic
      }
    );

    // TransformPiece command
    this.registerCommand(
      'TransformPiece',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(
          params.piece || 'source_piece',
          context
        );
        const newType: string | undefined = params.newType;

        if (!piece || !newType) {
          console.warn(
            `Invalid transform parameters: piece=${piece?.name}, newType=${newType}`
          );
          return;
        }

        // Determine square to transform. Prefer explicit param, then event squares, then piece metadata
        const targetSquare: string | undefined =
          params.square ||
          context.targetSquare ||
          context.sourceSquare ||
          piece.metadata?.['square'];

        if (!targetSquare) {
          console.warn(
            `TransformPiece: could not determine target square for piece '${piece.name}'. Skipping.`
          );
          return;
        }

        const preserveInstance =
          params.preserveInstance === undefined
            ? true
            : !!params.preserveInstance;

        // Queue mutation to be applied to the core board by the integration layer
        this.pendingMutations.push({
          kind: 'transform',
          square: targetSquare,
          newType,
          preserveInstance,
        });

        const pieceInstanceId = piece.metadata?.['instanceId'] || piece.id;
        const carriedObjects =
          context.gameState.metadata?.['pieceMetadata']?.[pieceInstanceId]
            ?.carriedObjects || [];
        console.log(
          `[OnTransform] Queued transform at ${targetSquare}: ${piece.name} (instanceId: ${pieceInstanceId}) -> ${newType}, preserveInstance: ${preserveInstance}, carriedObjects: ${carriedObjects.length}`
        );
        console.log(
          `[OnTransform] Total queued mutations: ${this.pendingMutations.length}`
        );
      }
    );

    // GoToSquare command
    this.registerCommand(
      'GoToSquare',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(
          params.piece || 'source_piece',
          context
        );

        const rawDestination =
          (typeof params.destination === 'string' && params.destination) ||
          (typeof params.square === 'string' && params.square) ||
          (params.file !== undefined || params.rank !== undefined
            ? `${params.file || ''}${params.rank || ''}`
            : '');

        const destinationMatch = rawDestination
          .toString()
          .trim()
          .toLowerCase()
          .match(/^([a-l])(1[0-2]|[1-9])$/);

        if (!piece || !destinationMatch) {
          console.warn(
            `[GoToSquare] Invalid parameters: piece=${piece?.name}, destination=${rawDestination}`
          );
          return;
        }

        const destinationSquare = `${destinationMatch[1]}${destinationMatch[2]}`;
        const pieceInstanceId = piece.metadata?.['instanceId'] || piece.id;
        const sourceSquare =
          piece.metadata?.['square'] || context.sourceSquare || undefined;

        this.pendingMutations.push({
          kind: 'relocate',
          instanceId: pieceInstanceId,
          square: sourceSquare,
          destinationSquare,
          newType: null,
          preserveInstance: true,
        });

        console.log(
          `[GoToSquare] Queued relocation for ${piece.name} (${pieceInstanceId}) to ${destinationSquare}`
        );
      }
    );

    // ExplodeRadius command
    this.registerCommand(
      'ExplodeRadius',
      async (params: any, context: GameContext) => {
        const centerSquare =
          params.center || context.targetSquare || context.sourceSquare;
        const radius = params.radius || 1;
        const affects = params.affects || 'all';

        console.log(
          `[Chess] Exploding radius ${radius} at ${centerSquare}, affects: ${affects}`
        );
        // TODO: Implement actual explosion logic
      }
    );

    // DamageSquare command
    this.registerCommand(
      'DamageSquare',
      async (params: any, context: GameContext) => {
        const square =
          params.square || context.targetSquare || context.sourceSquare;
        const damage = params.damage || 1;

        console.log(`[Chess] Damaging square ${square} by ${damage}`);
        // TODO: Implement actual square damage logic
      }
    );

    // HealSquare command
    this.registerCommand(
      'HealSquare',
      async (params: any, context: GameContext) => {
        const square =
          params.square || context.targetSquare || context.sourceSquare;
        const healing = params.healing || 1;

        console.log(`[Chess] Healing square ${square} by ${healing}`);
        // TODO: Implement actual square healing logic
      }
    );

    // TeleportPiece command
    this.registerCommand(
      'TeleportPiece',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(
          params.piece || 'source_piece',
          context
        );
        const destination = params.destination;

        if (!piece || !destination) {
          console.warn(
            `Invalid teleport parameters: piece=${piece?.name}, destination=${destination}`
          );
          return;
        }

        console.log(`[Chess] Teleporting ${piece.name} to ${destination}`);
        // TODO: Implement actual teleportation logic
      }
    );

    // SwapPieces command
    this.registerCommand(
      'SwapPieces',
      async (params: any, context: GameContext) => {
        const piece1 = this.getPieceFromContext(
          params.piece1 || 'source_piece',
          context
        );
        const piece2 = this.getPieceFromContext(
          params.piece2 || 'target_piece',
          context
        );

        if (!piece1 || !piece2) {
          console.warn(
            `Invalid swap parameters: piece1=${piece1?.name}, piece2=${piece2?.name}`
          );
          return;
        }

        console.log(`[Chess] Swapping ${piece1.name} with ${piece2.name}`);
        // TODO: Implement actual piece swapping logic
      }
    );

    // ClonePiece command
    this.registerCommand(
      'ClonePiece',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(
          params.piece || 'source_piece',
          context
        );
        const location = params.location || context.targetSquare;

        if (!piece || !location) {
          console.warn(
            `Invalid clone parameters: piece=${piece?.name}, location=${location}`
          );
          return;
        }

        console.log(`[Chess] Cloning ${piece.name} at ${location}`);
        // TODO: Implement actual piece cloning logic
      }
    );

    // CreateBarrier command
    this.registerCommand(
      'CreateBarrier',
      async (params: any, context: GameContext) => {
        const square = params.square || context.targetSquare;
        const duration = params.duration || 1;

        if (!square) {
          console.warn(`Invalid barrier parameters: square=${square}`);
          return;
        }

        console.log(
          `[Chess] Creating barrier at ${square} for ${duration} turns`
        );
        // TODO: Implement actual barrier creation logic
      }
    );

    // PlaySound command
    this.registerCommand(
      'PlaySound',
      async (params: any, _context: GameContext) => {
        const sound = params.sound || 'default';
        const volume = params.volume || 1.0;

        console.log(`[Chess] Playing sound: ${sound} at volume ${volume}`);
        // TODO: Implement actual sound playing logic
      }
    );

    // PlayAnimation command
    this.registerCommand(
      'PlayAnimation',
      async (params: any, context: GameContext) => {
        const animation = params.animation || 'default';
        const target =
          params.target || context.targetSquare || context.sourceSquare;

        console.log(`[Chess] Playing animation: ${animation} at ${target}`);
        // TODO: Implement actual animation playing logic
      }
    );

    // AddCarriedObject command
    this.registerCommand(
      'AddCarriedObject',
      async (params: any, context: GameContext) => {
        console.log('[DEDUP] AddCarriedObject called with params:', params);
        console.log('[DEDUP] Context event:', context.event);
        console.log(
          '[DEDUP] Context sourcePiece:',
          context.sourcePiece?.name,
          context.sourcePiece?.id
        );
        console.log(
          '[DEDUP] Context targetPiece:',
          context.targetPiece?.name,
          context.targetPiece?.id
        );
        console.log('[DEDUP] Stack trace:', new Error().stack);

        const piece = this.getPieceFromContext(
          params.piece || 'source_piece',
          context
        );

        // Handle different parameter names for pieceType
        let pieceType = params.pieceType || params.object;

        // If pieceType is a reference to another piece, resolve it
        if (
          pieceType &&
          typeof pieceType === 'string' &&
          pieceType.includes('_piece')
        ) {
          const referencedPiece = this.getPieceFromContext(pieceType, context);
          if (referencedPiece) {
            pieceType = referencedPiece.type;
          }
        }

        if (!piece) {
          console.warn(
            `[DEDUP] Piece not found for adding carried object: ${params.piece}`
          );
          return;
        }

        if (!pieceType) {
          console.warn(
            '[DEDUP] No pieceType specified for AddCarriedObject command'
          );
          return;
        }

        console.log(
          '[DEDUP] Adding carried object:',
          pieceType,
          'to piece:',
          piece.name,
          piece.id
        );

        // Get piece instance ID for storing metadata
        const pieceInstanceId = piece.metadata?.['instanceId'] || piece.id;
        console.log('[DEDUP] Piece instance ID:', pieceInstanceId);

        // Initialize game state metadata if it doesn't exist
        if (!context.gameState.metadata) {
          context.gameState.metadata = {};
        }

        // Initialize piece metadata storage if it doesn't exist
        if (!context.gameState.metadata['pieceMetadata']) {
          context.gameState.metadata['pieceMetadata'] = {};
        }

        // Initialize this piece's metadata if it doesn't exist
        if (!context.gameState.metadata['pieceMetadata'][pieceInstanceId]) {
          context.gameState.metadata['pieceMetadata'][pieceInstanceId] = {};
        }

        // Initialize carriedObjects array if it doesn't exist
        if (
          !context.gameState.metadata['pieceMetadata'][pieceInstanceId]
            .carriedObjects
        ) {
          context.gameState.metadata['pieceMetadata'][
            pieceInstanceId
          ].carriedObjects = [];
        }

        // Log current carried objects before adding
        const currentCarriedObjects =
          context.gameState.metadata['pieceMetadata'][pieceInstanceId]
            .carriedObjects;
        console.log('[DEDUP] Current carried objects before adding:', [
          ...currentCarriedObjects,
        ]);
        console.log('[DEDUP] About to add:', pieceType);

        // Add the pieceType to the carried objects array
        context.gameState.metadata['pieceMetadata'][
          pieceInstanceId
        ].carriedObjects.push(pieceType);

        // Log carried objects after adding
        const newCarriedObjects =
          context.gameState.metadata['pieceMetadata'][pieceInstanceId]
            .carriedObjects;
        console.log('[DEDUP] Carried objects after adding:', [
          ...newCarriedObjects,
        ]);

        // Update the actual game store
        const gameStore = useGameStore.getState();
        if (gameStore.gameCoreState) {
          console.log(
            '[DEDUP] Updating game store for piece:',
            pieceInstanceId
          );

          // Initialize metadata if it doesn't exist
          if (!gameStore.gameCoreState.metadata) {
            gameStore.gameCoreState.metadata = {};
          }
          if (!(gameStore.gameCoreState.metadata as any)['pieceMetadata']) {
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'] = {};
          }
          if (
            !(gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              pieceInstanceId
            ]
          ) {
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              pieceInstanceId
            ] = {};
          }
          if (
            !(gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              pieceInstanceId
            ].carriedObjects
          ) {
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              pieceInstanceId
            ].carriedObjects = [];
          }

          // Log store carried objects before adding
          const storeCarriedObjects = (gameStore.gameCoreState.metadata as any)[
            'pieceMetadata'
          ][pieceInstanceId].carriedObjects;
          console.log('[DEDUP] Store carried objects before adding:', [
            ...storeCarriedObjects,
          ]);

          // Check if the store and context are sharing the same array reference
          const contextCarriedObjects =
            context.gameState.metadata['pieceMetadata'][pieceInstanceId]
              .carriedObjects;
          console.log(
            '[DEDUP] Are store and context the same reference?',
            storeCarriedObjects === contextCarriedObjects
          );

          // Only add to store if it's not the same reference as context
          if (storeCarriedObjects !== contextCarriedObjects) {
            console.log('[DEDUP] Adding to store (different reference)');
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              pieceInstanceId
            ].carriedObjects.push(pieceType);
          } else {
            console.log(
              '[DEDUP] Skipping store update (same reference as context)'
            );
          }

          // Log store carried objects after adding
          const storeCarriedObjectsAfter = (
            gameStore.gameCoreState.metadata as any
          )['pieceMetadata'][pieceInstanceId].carriedObjects;
          console.log('[DEDUP] Store carried objects after adding:', [
            ...storeCarriedObjectsAfter,
          ]);

          // Force a re-render by updating the store
          useGameStore.setState({ gameCoreState: gameStore.gameCoreState });
        }

        console.log(
          `[Chess] Added carried object '${pieceType}' to piece '${piece.name}' (${pieceInstanceId})`
        );
      }
    );

    // RemoveCarriedObject command
    this.registerCommand(
      'RemoveCarriedObject',
      async (params: any, context: GameContext) => {
        const piece = this.getPieceFromContext(
          params.piece || 'source_piece',
          context
        );

        // Handle different parameter names for pieceType
        let pieceType = params.pieceType || params.object;

        // If pieceType is a reference to another piece, resolve it
        if (
          pieceType &&
          typeof pieceType === 'string' &&
          pieceType.includes('_piece')
        ) {
          const referencedPiece = this.getPieceFromContext(pieceType, context);
          if (referencedPiece) {
            pieceType = referencedPiece.type;
          }
        }

        if (!piece) {
          console.warn(
            `Piece not found for removing carried object: ${params.piece}`
          );
          return;
        }

        if (!pieceType) {
          console.warn(
            'No pieceType specified for RemoveCarriedObject command'
          );
          return;
        }

        // Get piece instance ID for accessing metadata
        const pieceInstanceId = piece.metadata?.['instanceId'] || piece.id;

        // Check if game state has piece metadata
        if (
          !context.gameState.metadata?.['pieceMetadata']?.[pieceInstanceId]
            ?.carriedObjects
        ) {
          console.warn(
            `Piece '${piece.name}' (${pieceInstanceId}) has no carried objects to remove from`
          );
          return;
        }

        const carriedObjects =
          context.gameState.metadata['pieceMetadata'][pieceInstanceId]
            .carriedObjects;

        // Find the first occurrence of the pieceType and remove it
        const index = carriedObjects.indexOf(pieceType);
        if (index === -1) {
          console.warn(
            `Piece '${piece.name}' (${pieceInstanceId}) is not carrying object '${pieceType}'`
          );
          return;
        }

        // Remove the first occurrence
        carriedObjects.splice(index, 1);

        // Update the actual game store
        const gameStore = useGameStore.getState();
        if (
          gameStore.gameCoreState &&
          (gameStore.gameCoreState.metadata as any)?.['pieceMetadata']?.[
            pieceInstanceId
          ]?.carriedObjects
        ) {
          const storeCarriedObjects = (gameStore.gameCoreState.metadata as any)[
            'pieceMetadata'
          ][pieceInstanceId].carriedObjects;
          const contextCarriedObjects =
            context.gameState.metadata['pieceMetadata'][pieceInstanceId]
              .carriedObjects;

          // Only update store if it's not the same reference as context
          if (storeCarriedObjects !== contextCarriedObjects) {
            const storeIndex = storeCarriedObjects.indexOf(pieceType);
            if (storeIndex !== -1) {
              storeCarriedObjects.splice(storeIndex, 1);
              // Force a re-render by updating the store
              useGameStore.setState({ gameCoreState: gameStore.gameCoreState });
            }
          }
        }

        console.log(
          `[Chess] Removed carried object '${pieceType}' from piece '${piece.name}' (${pieceInstanceId})`
        );
      }
    );

    // RemoveAllCarriedObjects command
    this.registerCommand(
      'RemoveAllCarriedObjects',
      async (params: any, context: GameContext) => {
        console.log(
          `[OnTransform] RemoveAllCarriedObjects called, context.event: ${context.event}`
        );
        const piece = this.getPieceFromContext(
          params.piece || 'source_piece',
          context
        );

        if (!piece) {
          console.warn(
            `[OnTransform] Piece not found for removing all carried objects: ${params.piece}`
          );
          return;
        }

        // Get piece instance ID for accessing metadata
        const pieceInstanceId = piece.metadata?.['instanceId'] || piece.id;
        console.log(
          `[OnTransform] Piece: ${piece.name}, instanceId: ${pieceInstanceId}, square: ${piece.metadata?.['square']}`
        );
        console.log(
          `[OnTransform] Looking for carriedObjects in metadata for instanceId: ${pieceInstanceId}`
        );
        console.log(
          `[OnTransform] Available pieceMetadata keys:`,
          Object.keys(context.gameState.metadata?.['pieceMetadata'] || {})
        );

        // Check if game state has piece metadata
        if (
          !context.gameState.metadata?.['pieceMetadata']?.[pieceInstanceId]
            ?.carriedObjects
        ) {
          console.warn(
            `[OnTransform] Piece '${piece.name}' (${pieceInstanceId}) has no carried objects to remove`
          );
          return;
        }

        const carriedObjects =
          context.gameState.metadata['pieceMetadata'][pieceInstanceId]
            .carriedObjects;

        // Store the count for logging
        const removedCount = carriedObjects.length;

        // Clear all carried objects
        carriedObjects.length = 0;

        // Update the actual game store
        const gameStore = useGameStore.getState();
        if (
          gameStore.gameCoreState &&
          (gameStore.gameCoreState.metadata as any)?.['pieceMetadata']?.[
            pieceInstanceId
          ]?.carriedObjects
        ) {
          const storeCarriedObjects = (gameStore.gameCoreState.metadata as any)[
            'pieceMetadata'
          ][pieceInstanceId].carriedObjects;
          const contextCarriedObjects =
            context.gameState.metadata['pieceMetadata'][pieceInstanceId]
              .carriedObjects;

          // Only update store if it's not the same reference as context
          if (storeCarriedObjects !== contextCarriedObjects) {
            storeCarriedObjects.length = 0;
            // Force a re-render by updating the store
            useGameStore.setState({ gameCoreState: gameStore.gameCoreState });
          }
        }

        console.log(
          `[Chess] Removed all ${removedCount} carried objects from piece '${piece.name}' (${pieceInstanceId})`
        );
      }
    );

    // TransferCarriedObjects command
    this.registerCommand(
      'TransferCarriedObjects',
      async (params: any, context: GameContext) => {
        console.log(
          '[DEDUP] TransferCarriedObjects called with params:',
          params
        );
        console.log(
          '[DEDUP] TransferCarriedObjects context event:',
          context.event
        );
        console.log(
          '[DEDUP] TransferCarriedObjects stack trace:',
          new Error().stack
        );

        const fromPiece = this.getPieceFromContext(
          params.fromPiece || 'target_piece',
          context
        );
        const toPiece = this.getPieceFromContext(
          params.toPiece || 'source_piece',
          context
        );

        if (!fromPiece) {
          console.warn(
            `[DEDUP] Source piece not found for transferring carried objects: ${params.fromPiece}`
          );
          return;
        }

        if (!toPiece) {
          console.warn(
            `[DEDUP] Target piece not found for transferring carried objects: ${params.toPiece}`
          );
          return;
        }

        console.log(
          '[DEDUP] TransferCarriedObjects: from piece:',
          fromPiece.name,
          fromPiece.id
        );
        console.log(
          '[DEDUP] TransferCarriedObjects: to piece:',
          toPiece.name,
          toPiece.id
        );

        // Get piece instance IDs - use the same logic as context mapper
        const fromPieceInstanceId =
          fromPiece.metadata?.['instanceId'] ||
          `${fromPiece.type}-${fromPiece.metadata?.['square'] || 'unknown'}`;
        const toPieceInstanceId =
          toPiece.metadata?.['instanceId'] ||
          `${toPiece.type}-${toPiece.metadata?.['square'] || 'unknown'}`;

        // Debug: Log the piece metadata structure (only if no carried objects found)
        if (
          !context.gameState.metadata?.['pieceMetadata']?.[fromPieceInstanceId]
            ?.carriedObjects
        ) {
          console.log(
            'TransferCarriedObjects Debug - No carried objects found:',
            {
              fromPieceInstanceId,
              toPieceInstanceId,
              pieceMetadataKeys: Object.keys(
                context.gameState.metadata?.['pieceMetadata'] || {}
              ),
              fromPiece: fromPiece.name,
              toPiece: toPiece.name,
            }
          );
        }

        // Check if source piece has carried objects
        if (
          !context.gameState.metadata?.['pieceMetadata']?.[fromPieceInstanceId]
            ?.carriedObjects
        ) {
          console.log(
            `Source piece '${fromPiece.name}' (${fromPieceInstanceId}) has no carried objects to transfer`
          );
          return;
        }

        const carriedObjectsToTransfer = [
          ...context.gameState.metadata['pieceMetadata'][fromPieceInstanceId]
            .carriedObjects,
        ];

        if (carriedObjectsToTransfer.length === 0) {
          console.log(
            `Source piece '${fromPiece.name}' (${fromPieceInstanceId}) has no carried objects to transfer`
          );
          return;
        }

        // Initialize target piece metadata if it doesn't exist
        if (!context.gameState.metadata) {
          context.gameState.metadata = {};
        }
        if (!context.gameState.metadata['pieceMetadata']) {
          context.gameState.metadata['pieceMetadata'] = {};
        }
        if (!context.gameState.metadata['pieceMetadata'][toPieceInstanceId]) {
          context.gameState.metadata['pieceMetadata'][toPieceInstanceId] = {};
        }
        if (
          !context.gameState.metadata['pieceMetadata'][toPieceInstanceId]
            .carriedObjects
        ) {
          context.gameState.metadata['pieceMetadata'][
            toPieceInstanceId
          ].carriedObjects = [];
        }

        // Transfer all carried objects from source to target
        context.gameState.metadata['pieceMetadata'][
          toPieceInstanceId
        ].carriedObjects.push(...carriedObjectsToTransfer);

        // Clear carried objects from source piece
        context.gameState.metadata['pieceMetadata'][
          fromPieceInstanceId
        ].carriedObjects = [];

        // Update the actual game store
        const gameStore = useGameStore.getState();
        if (gameStore.gameCoreState) {
          // Initialize metadata if it doesn't exist
          if (!gameStore.gameCoreState.metadata) {
            gameStore.gameCoreState.metadata = {};
          }
          if (!(gameStore.gameCoreState.metadata as any)['pieceMetadata']) {
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'] = {};
          }
          if (
            !(gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              toPieceInstanceId
            ]
          ) {
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              toPieceInstanceId
            ] = {};
          }
          if (
            !(gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              toPieceInstanceId
            ].carriedObjects
          ) {
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              toPieceInstanceId
            ].carriedObjects = [];
          }

          // Check if the store and context are sharing the same array references
          const storeToCarriedObjects = (
            gameStore.gameCoreState.metadata as any
          )['pieceMetadata'][toPieceInstanceId].carriedObjects;
          const contextToCarriedObjects =
            context.gameState.metadata['pieceMetadata'][toPieceInstanceId]
              .carriedObjects;
          const storeFromCarriedObjects = (
            gameStore.gameCoreState.metadata as any
          )['pieceMetadata'][fromPieceInstanceId]?.carriedObjects;
          const contextFromCarriedObjects =
            context.gameState.metadata['pieceMetadata'][fromPieceInstanceId]
              .carriedObjects;

          console.log(
            '[DEDUP] TransferCarriedObjects: Are store and context the same reference for target?',
            storeToCarriedObjects === contextToCarriedObjects
          );
          console.log(
            '[DEDUP] TransferCarriedObjects: Are store and context the same reference for source?',
            storeFromCarriedObjects === contextFromCarriedObjects
          );

          // Only transfer to store if it's not the same reference as context
          if (storeToCarriedObjects !== contextToCarriedObjects) {
            console.log(
              '[DEDUP] TransferCarriedObjects: Adding to store (different reference)'
            );
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              toPieceInstanceId
            ].carriedObjects.push(...carriedObjectsToTransfer);
          } else {
            console.log(
              '[DEDUP] TransferCarriedObjects: Skipping store transfer (same reference as context)'
            );
          }

          // Only clear from store if it's not the same reference as context
          if (
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              fromPieceInstanceId
            ]?.carriedObjects &&
            storeFromCarriedObjects !== contextFromCarriedObjects
          ) {
            console.log(
              '[DEDUP] TransferCarriedObjects: Clearing from store (different reference)'
            );
            (gameStore.gameCoreState.metadata as any)['pieceMetadata'][
              fromPieceInstanceId
            ].carriedObjects = [];
          } else {
            console.log(
              '[DEDUP] TransferCarriedObjects: Skipping store clear (same reference as context)'
            );
          }

          // Force a re-render by updating the store
          useGameStore.setState({ gameCoreState: gameStore.gameCoreState });
        }

        console.log(
          `[Chess] Transferred ${carriedObjectsToTransfer.length} carried objects from '${fromPiece.name}' to '${toPiece.name}': [${carriedObjectsToTransfer.join(', ')}]`
        );
      }
    );

    // TransferCarriedObjectsToCapturer command - simplified version for capture events
    this.registerCommand(
      'TransferCarriedObjectsToCapturer',
      async (_params: any, context: GameContext) => {
        console.log(
          '[DEDUP] TransferCarriedObjectsToCapturer called',
          context.event
        );

        // This command is specifically for OnCapture/OnCaptured events
        // It automatically transfers from captured piece (target) to capturer (source)
        const fromPiece = context.targetPiece; // The captured piece
        const toPiece = context.sourcePiece; // The capturing piece

        if (!fromPiece) {
          console.warn(
            '[DEDUP] No captured piece (targetPiece) found in context'
          );
          return;
        }

        if (!toPiece) {
          console.warn(
            '[DEDUP] No capturing piece (sourcePiece) found in context'
          );
          return;
        }

        console.log(
          '[DEDUP] TransferCarriedObjectsToCapturer: from',
          fromPiece.name,
          'to',
          toPiece.name
        );

        // Call the existing TransferCarriedObjects command
        await this.executeCommand(
          'TransferCarriedObjects',
          {
            fromPiece: 'target_piece',
            toPiece: 'source_piece',
          },
          context
        );
      }
    );

    // KillTheCapturer command - destroys the capturing piece
    this.registerCommand(
      'KillTheCapturer',
      async (params: any, context: GameContext) => {
        console.log('[Kill] KillTheCapturer command called');
        console.log('[Kill] Command params:', params);
        console.log('[Kill] Context event:', context.event);
        console.log('[Kill] Context sourceSquare:', context.sourceSquare);
        console.log('[Kill] Context targetSquare:', context.targetSquare);

        // Get the capturing piece (source piece in capture context)
        const capturer = context.sourcePiece;

        if (!capturer) {
          console.warn('[Kill] No capturing piece found in context');
          console.log('[Kill] Available context pieces:');
          console.log('[Kill] - sourcePiece:', context.sourcePiece);
          console.log('[Kill] - targetPiece:', context.targetPiece);
          return;
        }

        console.log('[Kill] Capturer piece found:');
        console.log('[Kill] - name:', capturer.name);
        console.log('[Kill] - type:', capturer.type);
        console.log('[Kill] - id:', capturer.id);
        console.log('[Kill] - metadata:', capturer.metadata);

        // Get the instance ID of the capturer piece
        const capturerInstanceId =
          capturer.metadata?.['instanceId'] || capturer.id;

        if (!capturerInstanceId) {
          console.warn('[Kill] Could not determine capturer instance ID');
          console.log('[Kill] - capturer.metadata:', capturer.metadata);
          console.log('[Kill] - capturer.id:', capturer.id);
          return;
        }

        console.log(
          '[Kill] Capturer instance ID determined:',
          capturerInstanceId
        );

        console.log(
          `[Kill] Killing capturer ${capturer.name} (instanceId: ${capturerInstanceId}) (event: ${context.event})`
        );

        // Queue the piece for removal by instance ID
        // This will be handled by the game core's move processing
        const mutation = {
          kind: 'destroy' as const,
          instanceId: capturerInstanceId,
          newType: null,
          preserveInstance: false,
        };

        console.log('[Kill] Queuing mutation:', mutation);
        this.pendingMutations.push(mutation);
        console.log(
          '[Kill] Total pending mutations:',
          this.pendingMutations.length
        );

        // Log the action
        console.log(
          `[Kill] Queued destruction of ${capturer.name} (instanceId: ${capturerInstanceId})`
        );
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

    this.addEventListener('OnCaptured', async (_context: GameContext) => {
      // OnCaptured event handler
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

  /**
   * Apply and clear any queued board mutations, returning a new GameCoreState and transformation info
   */
  applyQueuedMutations(gameState: GameCoreState): {
    state: GameCoreState;
    transformations: Array<{
      square: string;
      oldType: string;
      newType: string;
      color: 'white' | 'black' | 'neutral';
      instanceId: string | undefined;
    }>;
  } {
    if (!this.pendingMutations.length) {
      return { state: gameState, transformations: [] };
    }

    const newBoard = gameState.position.board.map(row =>
      row ? [...row] : row
    );
    const transformations: Array<{
      square: string;
      oldType: string;
      newType: string;
      color: 'white' | 'black' | 'neutral';
      instanceId: string | undefined;
    }> = [];

    console.log(
      '[Kill] Processing pending mutations:',
      this.pendingMutations.length
    );

    const findPieceByInstanceId = (instanceId: string) => {
      for (let row = 0; row < newBoard.length; row++) {
        const boardRow = newBoard[row];
        if (!boardRow) continue;

        for (let col = 0; col < boardRow.length; col++) {
          const pieceString = boardRow[col];
          if (!pieceString) continue;

          try {
            const decoded = decodePiece(pieceString);
            if (decoded.instanceId === instanceId) {
              return {
                row,
                col,
                square: this.coordsToSquarePublic(row, col),
                pieceString,
              };
            }
          } catch {
            continue;
          }
        }
      }

      return null;
    };

    for (const mutation of this.pendingMutations) {
      console.log('[Kill] Processing mutation:', mutation);
      if (mutation.kind === 'transform') {
        try {
          const { row, col } = squareToCoords(mutation.square);
          const current = newBoard[row]?.[col];
          if (!current) {
            console.warn(`[OnTransform] No piece at ${mutation.square}`);
            continue;
          }
          const {
            color,
            pieceTypeId: oldType,
            instanceId,
          } = decodePiece(current);
          const newEncoded = encodePieceWithInstanceId(
            color,
            mutation.newType,
            mutation.preserveInstance ? instanceId : undefined
          );
          if (newBoard[row]) newBoard[row][col] = newEncoded;

          // Track this transformation for OnTransformed event
          transformations.push({
            square: mutation.square,
            oldType,
            newType: mutation.newType,
            color,
            instanceId: mutation.preserveInstance ? instanceId : undefined,
          });
        } catch (e) {
          console.warn('[OnTransform] Transform failed:', mutation, e);
        }
      } else if (mutation.kind === 'destroy') {
        console.log('[Kill] Processing destroy mutation:', mutation);
        try {
          let targetSquare: string | null = null;
          let current: string | null = null;

          if (mutation.instanceId) {
            console.log(
              '[Kill] Searching for piece with instanceId:',
              mutation.instanceId
            );
            const match = findPieceByInstanceId(mutation.instanceId);
            if (match) {
              targetSquare = match.square;
              current = match.pieceString;
              console.log('[Kill] MATCH! Found target piece at:', targetSquare);
            }
          } else if (mutation.square) {
            console.log(
              '[Kill] Using square-based targeting for:',
              mutation.square
            );
            // Fallback to square-based targeting
            const { row, col } = squareToCoords(mutation.square);
            current = newBoard[row]?.[col] || null;
            targetSquare = mutation.square;
          }

          if (!current || !targetSquare) {
            console.warn(
              `[Kill] Could not find piece to destroy. InstanceId: ${mutation.instanceId}, Square: ${mutation.square}`
            );
            continue;
          }

          console.log(
            '[Kill] Found piece to destroy:',
            current,
            'at square:',
            targetSquare
          );

          // Decode the piece to get information for logging
          const {
            color,
            pieceTypeId: oldType,
            instanceId,
          } = decodePiece(current);

          console.log('[Kill] Piece details:', { color, oldType, instanceId });

          // Set the square to null (remove the piece)
          const { row, col } = squareToCoords(targetSquare);
          if (newBoard[row]) {
            console.log(
              '[Kill] Removing piece from board at row:',
              row,
              'col:',
              col
            );
            newBoard[row][col] = null;
          }

          // Track this destruction for potential events
          transformations.push({
            square: targetSquare,
            oldType,
            newType: 'destroyed',
            color,
            instanceId: mutation.preserveInstance ? instanceId : undefined,
          });

          console.log(
            `[Kill] Successfully destroyed ${oldType} (instanceId: ${instanceId}) at ${targetSquare}`
          );
        } catch (e) {
          console.warn('[Kill] Destroy failed:', mutation, e);
        }
      } else if (mutation.kind === 'relocate') {
        try {
          let movingPiece: string | null = null;
          let sourceSquare: string | null = null;

          if (mutation.instanceId) {
            const match = findPieceByInstanceId(mutation.instanceId);
            if (match) {
              movingPiece = match.pieceString;
              sourceSquare = match.square;
            }
          }

          if (!movingPiece && mutation.square) {
            const { row, col } = squareToCoords(mutation.square);
            movingPiece = newBoard[row]?.[col] || null;
            sourceSquare = mutation.square;
          }

          if (!movingPiece || !sourceSquare) {
            console.warn(
              `[GoToSquare] Could not find source piece. InstanceId: ${mutation.instanceId}, Square: ${mutation.square}`
            );
            continue;
          }

          const destinationSquare = mutation.destinationSquare;
          const { row: destinationRow, col: destinationCol } =
            squareToCoords(destinationSquare);

          const destinationWithinBounds =
            destinationRow >= 0 &&
            destinationRow < newBoard.length &&
            destinationCol >= 0 &&
            destinationCol < (newBoard[destinationRow]?.length || 0);

          if (!destinationWithinBounds) {
            console.warn(
              `[GoToSquare] Destination ${destinationSquare} is out of bounds. Skipping mutation.`
            );
            continue;
          }

          if (sourceSquare === destinationSquare) {
            console.log(
              `[GoToSquare] Source and destination are both ${sourceSquare}. Skipping.`
            );
            continue;
          }

          const { row: sourceRow, col: sourceCol } =
            squareToCoords(sourceSquare);
          if (
            newBoard[sourceRow]?.[sourceCol] === movingPiece &&
            newBoard[sourceRow]
          ) {
            newBoard[sourceRow][sourceCol] = null;
          }

          const capturedAtDestination =
            newBoard[destinationRow]?.[destinationCol] || null;
          if (capturedAtDestination) {
            console.log(
              `[GoToSquare] Capturing piece at ${destinationSquare} (same-color capture allowed)`
            );
          }

          if (newBoard[destinationRow]) {
            newBoard[destinationRow][destinationCol] = movingPiece;
          }

          console.log(
            `[GoToSquare] Moved piece from ${sourceSquare} to ${destinationSquare}`
          );
        } catch (e) {
          console.warn('[GoToSquare] Relocation failed:', mutation, e);
        }
      } else if (mutation.kind === 'spawn') {
        try {
          const { row, col } = squareToCoords(mutation.square);
          const destinationWithinBounds =
            row >= 0 &&
            row < newBoard.length &&
            col >= 0 &&
            col < (newBoard[row]?.length || 0);

          if (!destinationWithinBounds) {
            console.warn(
              `[SpawnPiece] Destination ${mutation.square} is out of bounds. Skipping mutation.`
            );
            continue;
          }

          const existingPiece = newBoard[row]?.[col] || null;
          if (existingPiece && !mutation.overwrite) {
            console.warn(
              `[SpawnPiece] Destination ${mutation.square} is occupied. Set overwrite=true to replace it.`
            );
            continue;
          }

          if (newBoard[row]) {
            newBoard[row][col] = encodePieceWithInstanceId(
              mutation.color,
              mutation.pieceType
            );
          }

          console.log(
            `[SpawnPiece] Spawned ${mutation.color} ${mutation.pieceType} at ${mutation.square}`
          );
        } catch (e) {
          console.warn('[SpawnPiece] Spawn failed:', mutation, e);
        }
      }
    }

    // Clear mutations after applying
    this.pendingMutations = [];

    return {
      state: {
        ...gameState,
        position: {
          ...gameState.position,
          board: newBoard,
        },
      },
      transformations,
    };
  }
}
