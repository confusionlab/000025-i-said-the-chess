/**
 * React hook for managing game state persistence with Convex
 */

import { useQuery } from 'convex/react';
import { useCallback, useMemo } from 'react';

import { GameState, applyMove, undoMove } from '@/lib/gameState';
import {
  gameStateToPersisted,
  createPieceTypeMap,
  createReversePieceTypeMap,
  validatePersistedGameState,
  PersistedGameState,
} from '@/lib/persistence';
import { Move } from '@/lib/serialization';

import { api } from '../../convex/_generated/api';
import { Id } from '../../convex/_generated/dataModel';

export function useGamePersistence(boardId?: Id<'boards'>) {
  // Query piece types for mapping
  const pieceTypes = useQuery(api.pieces.list);
  const boards = useQuery(api.boards.list);

  // Mutations - TODO: Uncomment when gameStates API is generated
  // const createGameStateMutation = useMutation(api.gameStates.create);
  // const updateGameStateMutation = useMutation(api.gameStates.update);
  // const getGameStateQuery = useQuery(api.gameStates.get, boardId ? { id: boardId } : 'skip');

  // Create piece type maps
  const pieceTypeMap = useMemo(() => {
    if (!pieceTypes) return new Map();
    return createPieceTypeMap(pieceTypes);
  }, [pieceTypes]);

  const reversePieceTypeMap = useMemo(() => {
    if (!pieceTypes) return new Map();
    return createReversePieceTypeMap(pieceTypes);
  }, [pieceTypes]);

  // Create a new game state
  const createNewGame = useCallback(async (): Promise<Id<'game_states'>> => {
    if (!pieceTypes) {
      throw new Error('Piece types not loaded');
    }

    // const gameState = createGameState();
    // const persisted = gameStateToPersisted(gameState, boardId, reversePieceTypeMap);

    // TODO: Implement when gameStates API is available
    // return await createGameStateMutation(persisted);
    throw new Error('Game state creation not yet implemented');
  }, [pieceTypes]);

  // Load game state
  const loadGameState = useCallback((): GameState | null => {
    if (!pieceTypes) {
      return null;
    }

    // TODO: Implement when gameStates API is available
    // if (!getGameStateQuery) return null;
    // try {
    //     return persistedToGameState(getGameStateQuery, pieceTypeMap);
    // } catch (error) {
    //     return null;
    // }
    return null;
  }, [pieceTypes]);

  // Save game state
  const saveGameState = useCallback(
    async (
      _gameStateId: Id<'game_states'>,
      gameState: GameState,
      boardId: Id<'boards'>
    ): Promise<void> => {
      if (!pieceTypes) {
        throw new Error('Piece types not loaded');
      }

      const persisted = gameStateToPersisted(
        gameState,
        boardId,
        reversePieceTypeMap
      );

      // Validate before saving
      const validation = validatePersistedGameState(
        persisted as PersistedGameState
      );
      if (!validation.isValid) {
        throw new Error(`Invalid game state: ${validation.errors.join(', ')}`);
      }

      // TODO: Implement when gameStates API is available
      // await updateGameStateMutation({
      //     id: gameStateId,
      //     ...persisted,
      // });
      throw new Error('Game state saving not yet implemented');
    },
    [pieceTypes, reversePieceTypeMap]
  );

  // Make a move and save
  const makeMove = useCallback(
    async (
      gameStateId: Id<'game_states'>,
      currentGameState: GameState,
      move: Move, // Move type from serialization
      boardId: Id<'boards'>
    ): Promise<GameState> => {
      const newGameState = applyMove(currentGameState, move);
      await saveGameState(gameStateId, newGameState, boardId);
      return newGameState;
    },
    [saveGameState]
  );

  // Undo a move and save
  const undoLastMove = useCallback(
    async (
      gameStateId: Id<'game_states'>,
      currentGameState: GameState,
      boardId: Id<'boards'>
    ): Promise<GameState> => {
      const newGameState = undoMove(currentGameState);
      await saveGameState(gameStateId, newGameState, boardId);
      return newGameState;
    },
    [saveGameState]
  );

  // Get active games - TODO: Uncomment when gameStates API is generated
  // const activeGames = useQuery(api.gameStates.getActiveGames);

  // Get games by board - TODO: Uncomment when gameStates API is generated
  // const gamesByBoard = useQuery(
  //     api.gameStates.getByBoardId,
  //     boardId ? { boardId } : 'skip'
  // );

  return {
    // Data
    pieceTypes,
    boards,
    activeGames: null, // TODO: Return when API is available
    gamesByBoard: null, // TODO: Return when API is available
    currentGameState: boardId ? loadGameState() : null,

    // Actions
    createNewGame,
    loadGameState,
    saveGameState,
    makeMove,
    undoLastMove,

    // Utilities
    pieceTypeMap,
    reversePieceTypeMap,
    isLoading: !pieceTypes || !boards,
  };
}

/**
 * Hook for managing a specific game session
 */
export function useGameSession(
  gameStateId?: Id<'game_states'>,
  boardId?: Id<'boards'>
) {
  const {
    currentGameState,
    makeMove: makeMoveAndSave,
    undoLastMove: undoLastMoveAndSave,
    isLoading,
  } = useGamePersistence(boardId);

  // Make a move in the current game
  const makeMove = useCallback(
    async (move: Move) => {
      if (!gameStateId || !boardId || !currentGameState) {
        throw new Error('Game not initialized');
      }

      return await makeMoveAndSave(
        gameStateId,
        currentGameState,
        move,
        boardId
      );
    },
    [gameStateId, boardId, currentGameState, makeMoveAndSave]
  );

  // Undo last move in the current game
  const undoLastMove = useCallback(async () => {
    if (!gameStateId || !boardId || !currentGameState) {
      throw new Error('Game not initialized');
    }

    return await undoLastMoveAndSave(gameStateId, currentGameState, boardId);
  }, [gameStateId, boardId, currentGameState, undoLastMoveAndSave]);

  return {
    gameState: currentGameState,
    makeMove,
    undoLastMove,
    isLoading,
    canUndo: currentGameState?.moveHistory.length
      ? currentGameState.moveHistory.length > 0
      : false,
  };
}
