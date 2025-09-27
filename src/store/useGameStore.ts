import { create } from 'zustand';

import { Id } from '@/convex/_generated/dataModel';
import {
  GameCoreState,
  createInitialGameState,
  gameReducer,
} from '@/lib/gameCore';
import {
  handleMakeMoveWithEffects,
  setupChessGameEngine,
} from '@/lib/effects/gameEngineIntegration';
import { validateMove, GameRules, generateLegalMoves } from '@/lib/rulesEngine';
import {
  Position,
  Move,
  squareToCoords,
  encodePieceWithInstanceId,
  decodePiece,
} from '@/lib/serialization';

export interface GameBoard {
  id: Id<'boards'>;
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
}

export interface GamePiece {
  id: Id<'piece_types'>;
  name: string;
  movement: {
    pattern: number[][];
    infiniteRays: boolean;
    canJump: boolean;
    firstMove?: number[][];
    captureMove?: number[][];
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
  can_promote?: boolean;
  promotion_options?: Id<'piece_types'>[];
  metadata?: any; // Include piece metadata (including captureBlock)
}

interface GameState {
  // Game data
  gameCoreState: GameCoreState | null;
  board: GameBoard | null;
  pieces: Map<Id<'piece_types'>, GamePiece>;

  // UI state
  selectedSquare: string | null;
  legalMoves: string[];
  gameMessage: string;
  isGameActive: boolean;
  pendingPromotion: {
    square: string;
    piece: string;
    options: string[];
  } | null;
  originalMove: {
    from: string;
    to: string;
    piece: string;
  } | null;

  // Actions
  initializeGame: (board: GameBoard, pieces: GamePiece[]) => void;
  makeMove: (from: string, to: string) => Promise<void>;
  selectSquare: (square: string) => void;
  deselectSquare: () => void;
  undoMove: () => void;
  resign: (color: 'white' | 'black') => void;
  resetGame: () => void;
  setGameMessage: (message: string) => void;
  setPendingPromotion: (promotion: GameState['pendingPromotion']) => void;
  promotePiece: (pieceType: string) => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  gameCoreState: null,
  board: null,
  pieces: new Map(),
  selectedSquare: null,
  legalMoves: [],
  gameMessage: '',
  isGameActive: false,
  pendingPromotion: null,
  originalMove: null,

  initializeGame: (board, pieces) => {
    try {
      // Set up the effects engine
      setupChessGameEngine();

      // Create piece map for quick lookup
      const pieceMap = new Map<Id<'piece_types'>, GamePiece>();
      pieces.forEach(piece => {
        const pid = (piece as any).id ?? (piece as any)._id;
        if (pid) {
          pieceMap.set(pid as Id<'piece_types'>, piece as any);
        }
      });

      // Convert board layout to position
      const position = convertBoardToPosition(board, pieceMap);

      // Build rules from board + pieces (custom rules required)
      const rules: GameRules = buildRulesFromBoard(board, pieceMap);

      // Create initial game state with custom rules
      const gameCoreState = createInitialGameState(rules);

      // Update the initial snapshot with the correct position
      const initialLegalMoves = generateLegalMoves(
        position,
        position.currentTurn,
        rules,
        { position, metadata: gameCoreState.metadata }
      );

      gameCoreState.position = position;
      gameCoreState.legalMoves = initialLegalMoves;
      gameCoreState.history[0] = {
        position,
        timestamp: new Date(),
        gameStatus: 'active',
        legalMoves: initialLegalMoves,
        metadata: gameCoreState.metadata,
      };

      set({
        gameCoreState,
        board,
        pieces: pieceMap,
        selectedSquare: null,
        legalMoves: [],
        gameMessage: `${position.currentTurn === 'white' ? 'White' : 'Black'} to move`,
        isGameActive: true,
        pendingPromotion: null,
        originalMove: null,
      });
    } catch (error) {
      console.error('Error initializing game:', error);
      set({
        gameCoreState: null,
        board: null,
        pieces: new Map(),
        selectedSquare: null,
        legalMoves: [],
        gameMessage: 'Error initializing game',
        isGameActive: false,
        pendingPromotion: null,
        originalMove: null,
      });
    }
  },

  makeMove: async (from, to) => {
    console.log('GameStore makeMove called:', { from, to });
    const state = get();

    if (!state.gameCoreState || !state.isGameActive) {
      console.log(
        'GameStore makeMove: early return - no gameCoreState or not active'
      );
      return;
    }

    const gameCore = state.gameCoreState as GameCoreState;

    // Create move object (ID-based)
    const fromCoords = squareToCoords(from);
    const piece = gameCore.position.board[fromCoords.row]?.[fromCoords.col];
    if (!piece) {
      return;
    }
    const { pieceTypeId, color: pieceColor } = decodePiece(piece);

    // Only allow moves for white or black pieces
    if (pieceColor !== 'white' && pieceColor !== 'black') {
      console.log('Cannot make move with neutral piece');
      return;
    }

    const move: Move = {
      from,
      to,
      piece: piece, // Use the full piece identifier with instance ID
      color: pieceColor as 'white' | 'black',
      moveNumber: gameCore.position.moveNumber,
      notation: `${pieceTypeId}${from}-${to}`,
    };

    // Validate move using rules engine
    const gameStateWithMetadata = {
      position: gameCore.position,
      metadata: gameCore.metadata,
    };

    console.log('🔍 [GAME STORE] Game core metadata:', gameCore.metadata);

    const validation = validateMove(gameCore.position, move, gameCore.rules, {
      evaluateEndState: true,
      gameState: gameStateWithMetadata,
    });
    console.log('GameStore: move validation result:', validation);

    // Check for promotion first (even if move is valid)
    if (validation.isPromotion) {
      // Handle promotion - store the original move
      // Use promotion options from validation, or fallback to available piece types
      const promotionOptions =
        validation.promotionOptions ||
        (gameCore
          ? Array.from(gameCore.rules.pieceRules.keys()).filter(
              symbol => !gameCore.rules.pieceRules.get(symbol)?.isKing
            )
          : []);

      set({
        pendingPromotion: {
          square: to,
          piece: piece || '',
          options: promotionOptions,
        },
        // Store the original move for promotion
        originalMove: { from, to, piece: piece || '' },
      });
      return;
    }

    // Check if move is invalid (after promotion check)
    if (!validation.isValid) {
      // Invalid move
      set({
        gameMessage: `Invalid move: ${validation.reason}`,
      });
      return;
    }

    // Apply move through effects-enabled reducer
    const newGameCoreState = await handleMakeMoveWithEffects(
      gameCore,
      move,
      state.pieces
    );

    // Update UI state
    set({
      gameCoreState: newGameCoreState,
      selectedSquare: null,
      legalMoves: [],
      gameMessage: getGameStatusMessage(newGameCoreState),
    });
  },

  selectSquare: square => {
    const state = get();

    if (!state.gameCoreState || !state.isGameActive) {
      return;
    }

    const coords = squareToCoords(square);
    const piece = state.gameCoreState.position.board[coords.row]?.[coords.col];

    if (!piece) {
      console.log(`Square ${square} clicked - no piece`);
      set({ selectedSquare: null, legalMoves: [] });
      return;
    }

    // Get piece type information for logging
    const { pieceTypeId } = decodePiece(piece);
    const pieceRule = state.gameCoreState.rules.pieceRules.get(pieceTypeId);
    const pieceType = pieceRule?.name || 'Unknown';
    console.log(`Square ${square} clicked - piece: ${piece} (${pieceType})`);

    // Check if it's the current player's piece
    const { color: pieceColor } = decodePiece(piece);
    const isCurrentPlayerPiece =
      pieceColor === state.gameCoreState.position.currentTurn;

    if (!isCurrentPlayerPiece) {
      console.log(
        `Square ${square} clicked - not current player's piece (${piece})`
      );
      set({ selectedSquare: null, legalMoves: [] });
      return;
    }

    // Get legal moves for this piece
    const legalMoves = getLegalMovesForSquare(state.gameCoreState, square);
    console.log(
      `Square ${square} selected - ${pieceType} (${piece}) has ${legalMoves.length} legal moves`
    );

    set({
      selectedSquare: square,
      legalMoves: legalMoves.map(move => move.to),
    });
  },

  deselectSquare: () => {
    set({ selectedSquare: null, legalMoves: [] });
  },

  undoMove: () => {
    const state = get();
    if (!state.gameCoreState || !state.isGameActive) return;

    const newGameCoreState = gameReducer(state.gameCoreState, {
      type: 'UNDO_MOVE',
    });

    set({
      gameCoreState: newGameCoreState,
      selectedSquare: null,
      legalMoves: [],
      gameMessage: getGameStatusMessage(newGameCoreState),
    });
  },

  resign: color => {
    const state = get();
    if (!state.gameCoreState || !state.isGameActive) return;

    const newGameCoreState = gameReducer(state.gameCoreState, {
      type: 'RESIGN',
      color,
    });

    set({
      gameCoreState: newGameCoreState,
      selectedSquare: null,
      legalMoves: [],
      gameMessage: `${color === 'white' ? 'Black' : 'White'} wins by resignation`,
      isGameActive: false,
    });
  },

  resetGame: () => {
    const state = get();
    if (!state.board || !state.pieces.size) return;

    // Reinitialize with the same board
    get().initializeGame(state.board, Array.from(state.pieces.values()));
  },

  setGameMessage: message => {
    set({ gameMessage: message });
  },

  setPendingPromotion: promotion => {
    set({ pendingPromotion: promotion });
  },

  promotePiece: pieceType => {
    const state = get();
    if (!state.gameCoreState || !state.pendingPromotion || !state.originalMove)
      return;

    // Create promotion move using the original move
    const move: Move = {
      from: state.originalMove.from,
      to: state.originalMove.to,
      piece: state.originalMove.piece,
      color: state.gameCoreState.position.currentTurn,
      moveNumber: state.gameCoreState.position.moveNumber,
      notation: `${state.originalMove.piece}${state.originalMove.from}-${state.originalMove.to}=${pieceType}`,
      promotion: pieceType,
    };

    // Apply move
    const newGameCoreState = gameReducer(state.gameCoreState, {
      type: 'MAKE_MOVE',
      move,
    });

    set({
      gameCoreState: newGameCoreState,
      selectedSquare: null,
      legalMoves: [],
      gameMessage: getGameStatusMessage(newGameCoreState),
      pendingPromotion: null,
      originalMove: null,
    });
  },
}));

// Helper functions

function convertBoardToPosition(
  board: GameBoard,
  pieces: Map<Id<'piece_types'>, GamePiece>
): Position {
  const boardArray: (string | null)[][] = [];

  // Initialize empty board
  for (let row = 0; row < board.size.rows; row++) {
    boardArray[row] = new Array(board.size.cols).fill(null);
  }

  // Place pieces
  board.layout.forEach(layoutPiece => {
    const piece = pieces.get(layoutPiece.piece_type_id);
    if (!piece) {
      return;
    }

    // Convert square notation to coordinates
    // Support multi-digit ranks and align top visual row with row index 0
    const match = (layoutPiece.square || '').match(/^([a-z])(\d+)$/i);
    if (!match) {
      return;
    }
    const file: string = (match[1] as string).toLowerCase();
    const rank: number = parseInt(match[2] as string, 10);

    const col = file.charCodeAt(0) - 'a'.charCodeAt(0);
    // Internal row 0 represents rank 1 (bottom). Map rank directly.
    const row = rank - 1;

    // Ensure coordinates are within bounds
    if (
      row >= 0 &&
      row < board.size.rows &&
      col >= 0 &&
      col < board.size.cols
    ) {
      // Use ID-based encoding for pieces with unique instance IDs
      const encodedPiece = encodePieceWithInstanceId(
        layoutPiece.color,
        layoutPiece.piece_type_id
      );

      if (boardArray[row]) {
        boardArray[row][col] = encodedPiece;
      }
    }
  });

  return {
    board: boardArray,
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

function buildRulesFromBoard(
  board: GameBoard,
  pieces: Map<Id<'piece_types'>, GamePiece>
): GameRules {
  const pieceRules = new Map<string, any>();

  // Map each piece type by its Convex ID for robust identification
  pieces.forEach(piece => {
    const key = ((piece as any)._id as string) || ((piece as any).id as string);

    // Debug: log the piece structure to understand what we're working with
    console.log(`🔍 [GAME STORE] Processing piece ${piece.name} (${key}):`, {
      movement: piece.movement,
      hasPattern: !!piece.movement?.pattern,
      movementKeys: Object.keys(piece.movement || {}),
      metadata: JSON.stringify(piece.metadata, null, 2),
      hasCaptureBlock: !!(piece.metadata as any)?.captureBlock,
    });

    // Build movement data with compatibility for both old and new schemas
    const movement: any = (piece as any).movement || {};

    // Helper to normalize infiniteRays to a boolean[8]
    const toEightBools = (
      value: boolean | boolean[] | undefined
    ): boolean[] => {
      if (Array.isArray(value)) return value as boolean[];
      return new Array(8).fill(!!value);
    };

    // Determine base movement source
    const baseSrc: any = movement.baseMovement
      ? movement.baseMovement
      : movement.pattern
        ? {
            pattern: movement.pattern,
            infiniteRays: movement.infiniteRays,
            canJump: movement.canJump,
          }
        : undefined;

    // Determine first move source
    const firstSrc: any = movement.specialFirstMovement
      ? movement.specialFirstMovement
      : movement.firstMove
        ? {
            pattern: movement.firstMove,
            // If legacy firstMove exists without metadata, default to non-ray, non-jump
            infiniteRays: false,
            canJump: false,
          }
        : undefined;

    // Determine capture movement source
    const captureSrc: any = movement.specialCaptureMovement
      ? movement.specialCaptureMovement
      : movement.captureMove
        ? {
            pattern: movement.captureMove,
            infiniteRays: false,
            canJump: false,
          }
        : undefined;

    let movementData;
    if (baseSrc?.pattern) {
      movementData = {
        baseMovement: {
          pattern: baseSrc.pattern,
          infiniteRays: toEightBools(baseSrc.infiniteRays),
          canJump: !!baseSrc.canJump,
        },
        specialFirstMovement: firstSrc?.pattern
          ? {
              pattern: firstSrc.pattern,
              infiniteRays: toEightBools(firstSrc.infiniteRays),
              canJump: !!firstSrc.canJump,
            }
          : undefined,
        specialCaptureMovement: captureSrc?.pattern
          ? {
              pattern: captureSrc.pattern,
              infiniteRays: toEightBools(captureSrc.infiniteRays),
              canJump: !!captureSrc.canJump,
            }
          : undefined,
      };
    } else {
      // Fallback default (immobile piece) to avoid crashes
      console.warn(
        `Piece ${piece.name} (${key}) has no recognizable movement; using fallback.`
      );
      movementData = {
        baseMovement: {
          pattern: [
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
          ],
          infiniteRays: new Array(8).fill(false),
          canJump: false,
        },
        specialFirstMovement: undefined,
        specialCaptureMovement: undefined,
      };
    }

    pieceRules.set(key, {
      name: piece.name,
      symbol: key, // Use ID as symbol to avoid name collisions
      movement: movementData,
      isKing: piece.is_king,
      canPromote: piece.can_promote || false,
      promotionOptions: piece.promotion_options || undefined,
      metadata: piece.metadata || {}, // Include piece metadata (including captureBlock)
    });
  });

  return {
    boardSize: board.size,
    pieceRules,
    turnOrder: ['white', 'black'],
    allowCastling: false,
    allowEnPassant: false,
    allowPromotion: true,
    checkmateCondition: true,
    stalemateCondition: true,
    drawConditions: [],
  } as GameRules;
}

function getLegalMovesForSquare(
  gameCoreState: GameCoreState,
  square: string
): Move[] {
  // Generate all legal moves and filter for the specific square
  // Pass gameState metadata for capture restrictions
  const gameStateWithMetadata = {
    position: gameCoreState.position,
    metadata: gameCoreState.metadata,
  };

  const allLegalMoves = generateLegalMoves(
    gameCoreState.position,
    gameCoreState.position.currentTurn,
    gameCoreState.rules,
    gameStateWithMetadata
  );
  const filteredMoves = allLegalMoves.filter(move => move.from === square);
  return filteredMoves;
}

function getGameStatusMessage(gameCoreState: GameCoreState): string {
  console.log('getGameStatusMessage called with:', {
    gameStatus: gameCoreState.gameStatus,
    currentTurn: gameCoreState.position.currentTurn,
    winner: gameCoreState.winner,
  });

  switch (gameCoreState.gameStatus) {
    case 'checkmate':
      return `Checkmate! ${gameCoreState.winner === 'white' ? 'White' : 'Black'} wins!`;
    case 'stalemate':
      return 'Stalemate! Game is a draw.';
    case 'draw':
      return 'Draw!';
    case 'check':
      return `Check! ${gameCoreState.position.currentTurn === 'white' ? 'White' : 'Black'} to move`;
    case 'resigned':
      return `${gameCoreState.winner === 'white' ? 'White' : 'Black'} wins by resignation`;
    default:
      return `${gameCoreState.position.currentTurn === 'white' ? 'White' : 'Black'} to move`;
  }
}
