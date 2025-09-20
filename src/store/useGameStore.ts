import { create } from 'zustand';

import { Id } from '@/convex/_generated/dataModel';
import {
  GameCoreState,
  createInitialGameState,
  gameReducer,
} from '@/lib/gameCore';
import { validateMove, GameRules, generateLegalMoves } from '@/lib/rulesEngine';
import { Position, Move, squareToCoords } from '@/lib/serialization';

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
  promotion_rules?: Record<string, string[]>;
}

export interface GamePiece {
  id: Id<'piece_types'>;
  name: string;
  movement: {
    pattern: number[][];
    infiniteRays: boolean;
    canJump: boolean;
    firstMove?: number[][];
  };
  art_asset_id?: Id<'assets'>;
  effect_triggers: string[];
  is_king: boolean;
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
  makeMove: (from: string, to: string) => void;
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
    console.log('useGameStore.initializeGame called with:', {
      boardId: (board as any)._id,
      boardSize: board.size,
      layoutLength: board.layout.length,
      piecesCount: pieces.length,
      pieces: pieces.map((p: any) => ({ id: p._id ?? p.id, name: p.name })),
    });

    try {
      // Create piece map for quick lookup
      const pieceMap = new Map<Id<'piece_types'>, GamePiece>();
      pieces.forEach(piece => {
        const pid = (piece as any).id ?? (piece as any)._id;
        if (pid) {
          pieceMap.set(pid as Id<'piece_types'>, piece as any);
        }
      });

      console.log('Piece map created:', {
        mapSize: pieceMap.size,
        mapKeys: Array.from(pieceMap.keys()),
      });

      // Convert board layout to position
      const position = convertBoardToPosition(board, pieceMap);
      console.log('Position converted:', {
        boardSize: position.board.length,
        currentTurn: position.currentTurn,
        moveNumber: position.moveNumber,
      });

      // Build rules from board + pieces (custom rules required)
      const rules: GameRules = buildRulesFromBoard(board, pieceMap);

      // Create initial game state with custom rules
      const gameCoreState = createInitialGameState(rules);
      gameCoreState.position = position;

      // Generate legal moves for the initial position
      gameCoreState.legalMoves = generateLegalMoves(
        position,
        position.currentTurn,
        rules
      );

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

  makeMove: (from, to) => {
    const state = get();
    console.log('makeMove called:', {
      from,
      to,
      hasGameCoreState: !!state.gameCoreState,
      isGameActive: state.isGameActive,
    });

    if (!state.gameCoreState || !state.isGameActive) {
      console.log('Early return: no game state or not active');
      return;
    }

    const gameCore = state.gameCoreState as GameCoreState;

    // Create move object
    const fromCoords = squareToCoords(from);
    const piece = gameCore.position.board[fromCoords.row]?.[fromCoords.col];

    const move: Move = {
      from,
      to,
      piece: piece || '',
      color: gameCore.position.currentTurn,
      moveNumber: gameCore.position.moveNumber,
      notation: `${piece}${from}-${to}`,
    };

    console.log('Move object created:', move);

    // Validate move using rules engine
    const validation = validateMove(gameCore.position, move, gameCore.rules);

    console.log('Move validation result:', validation);

    if (!validation.isValid) {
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
      } else {
        // Invalid move
        set({
          gameMessage: `Invalid move: ${validation.reason}`,
        });
        return;
      }
    }

    // Apply move through reducer
    console.log('Applying move through reducer...');
    const newGameCoreState = gameReducer(gameCore, {
      type: 'MAKE_MOVE',
      move,
    });

    console.log('Move applied successfully, updating UI state');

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
    console.log('selectSquare called:', square);

    if (!state.gameCoreState || !state.isGameActive) {
      console.log('Early return: no game state or not active');
      return;
    }

    const coords = squareToCoords(square);
    const piece = state.gameCoreState.position.board[coords.row]?.[coords.col];

    console.log('Piece at square:', piece, 'coords:', coords);

    if (!piece) {
      console.log('No piece at square, deselecting');
      set({ selectedSquare: null, legalMoves: [] });
      return;
    }

    // Check if it's the current player's piece
    const isWhitePiece = piece === piece.toUpperCase();
    const isCurrentPlayerPiece =
      (isWhitePiece && state.gameCoreState.position.currentTurn === 'white') ||
      (!isWhitePiece && state.gameCoreState.position.currentTurn === 'black');

    console.log('Piece check:', {
      isWhitePiece,
      currentTurn: state.gameCoreState.position.currentTurn,
      isCurrentPlayerPiece,
    });

    if (!isCurrentPlayerPiece) {
      console.log('Not current player piece, deselecting');
      set({ selectedSquare: null, legalMoves: [] });
      return;
    }

    // Get legal moves for this piece
    console.log('Getting legal moves for square:', square);
    const legalMoves = getLegalMovesForSquare(state.gameCoreState, square);
    console.log('Legal moves found:', legalMoves);

    set({
      selectedSquare: square,
      legalMoves: legalMoves.map(move => move.to),
    });

    console.log(
      'Square selected, legal moves set:',
      legalMoves.map(move => move.to)
    );

    // Check state after setting
    const newState = get();
    console.log('State after selection:', {
      selectedSquare: newState.selectedSquare,
      legalMoves: newState.legalMoves,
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
  console.log('convertBoardToPosition called with:', {
    boardSize: board.size,
    layoutLength: board.layout.length,
    piecesMapSize: pieces.size,
  });

  const boardArray: (string | null)[][] = [];

  // Initialize empty board
  for (let row = 0; row < board.size.rows; row++) {
    boardArray[row] = new Array(board.size.cols).fill(null);
  }

  console.log('Empty board initialized:', {
    rows: boardArray.length,
    cols: boardArray[0]?.length,
  });

  // Place pieces
  board.layout.forEach((layoutPiece, index) => {
    console.log(`Processing layout piece ${index}:`, {
      square: layoutPiece.square,
      pieceTypeId: layoutPiece.piece_type_id,
      color: layoutPiece.color,
    });

    const piece = pieces.get(layoutPiece.piece_type_id);
    if (!piece) {
      console.warn(
        'Piece not found for ID:',
        layoutPiece.piece_type_id,
        'skipping piece'
      );
      return;
    }

    // Convert square notation to coordinates
    // Support multi-digit ranks and align top visual row with row index 0
    const match = (layoutPiece.square || '').match(/^([a-z])(\d+)$/i);
    if (!match) {
      console.warn('Invalid square format:', layoutPiece.square, 'skipping');
      return;
    }
    const file: string = (match[1] as string).toLowerCase();
    const rank: number = parseInt(match[2] as string, 10);

    const col = file.charCodeAt(0) - 'a'.charCodeAt(0);
    // Builder uses top row = highest rank. Internal row 0 should be the top.
    const row = board.size.rows - rank;

    // Ensure coordinates are within bounds
    if (
      row >= 0 &&
      row < board.size.rows &&
      col >= 0 &&
      col < board.size.cols
    ) {
      // Use piece name directly from database - no hardcoded chess symbols
      // For white pieces, use uppercase first letter; for black pieces, use lowercase first letter
      const pieceName = piece.name || 'Piece';
      console.log('Creating piece symbol for:', {
        pieceName,
        pieceId: layoutPiece.piece_type_id,
        color: layoutPiece.color,
        square: layoutPiece.square,
      });

      const pieceSymbol =
        layoutPiece.color === 'white'
          ? pieceName[0]?.toUpperCase() || '?'
          : pieceName[0]?.toLowerCase() || '?';

      console.log('Generated piece symbol:', pieceSymbol);

      if (boardArray[row]) {
        boardArray[row][col] = pieceSymbol;
      }
    } else {
      console.warn(
        `Invalid coordinates for piece ${layoutPiece.square}: (${row},${col})`
      );
    }
  });

  console.log('Final board array:', boardArray);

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
  };
}

function buildRulesFromBoard(
  board: GameBoard,
  pieces: Map<Id<'piece_types'>, GamePiece>
): GameRules {
  const pieceRules = new Map<string, any>();

  // Map each piece type to an uppercase symbol (first letter of piece name)
  pieces.forEach(piece => {
    const baseSymbol = (piece.name?.[0] || 'P').toUpperCase();

    pieceRules.set(baseSymbol, {
      name: piece.name,
      symbol: baseSymbol,
      movement: {
        pattern: piece.movement.pattern,
        infiniteRays: piece.movement.infiniteRays,
        canJump: piece.movement.canJump,
        firstMove: piece.movement.firstMove,
      },
      isKing: piece.is_king,
      canPromote: true,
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
  const allLegalMoves = generateLegalMoves(
    gameCoreState.position,
    gameCoreState.position.currentTurn,
    gameCoreState.rules
  );
  const filteredMoves = allLegalMoves.filter(move => move.from === square);
  return filteredMoves;
}

function getGameStatusMessage(gameCoreState: GameCoreState): string {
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
