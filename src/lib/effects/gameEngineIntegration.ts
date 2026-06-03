/**
 * Game Engine Integration for Chess Move Pipeline
 * Integrates the GameEngine into the existing chess game system
 */

import { ChessGameEngine } from './ChessGameEngine';

import {
  GameCoreState,
  CapturedPiece,
  generateAllLegalMoves,
  determineGameStatus,
} from '../gameCore';
import { Move } from '../serialization';
import {
  mapMoveToContext,
  mapCaptureToContext,
  createEventContext,
  getPieceFromSquare,
  mapGameState,
  sanitizeGameState,
} from './contextMapper';

// Singleton instance
let gameEngineInstance: ChessGameEngine | null = null;

/**
 * Get the global GameEngine instance
 */
export function getGameEngine(): ChessGameEngine {
  if (!gameEngineInstance) {
    gameEngineInstance = new ChessGameEngine();
  }
  return gameEngineInstance;
}

/**
 * Reset the GameEngine instance (useful for testing)
 */
export function resetGameEngine(): void {
  gameEngineInstance = null;
}

/**
 * Enhanced handleMakeMove with GameEngine integration
 */
export async function handleMakeMoveWithEffects(
  state: GameCoreState,
  move: Move,
  pieceDefinitions?: Map<string, any>
): Promise<GameCoreState> {
  console.log('handleMakeMoveWithEffects called:', {
    from: move.from,
    to: move.to,
    piece: move.piece,
  });

  const gameEngine = getGameEngine();

  try {
    // 1. Trigger OnMoveStart event
    const moveStartContext = mapMoveToContext(
      move,
      state,
      'OnMoveStart',
      pieceDefinitions
    );
    await gameEngine.triggerEvent('OnMoveStart', moveStartContext);

    // 2. Validate move (existing logic)
    const validation = validateMove(state.position, move, state.rules, {
      evaluateEndState: true,
      gameState: { position: state.position, metadata: state.metadata as any },
    });
    if (!validation.isValid) {
      const invalidContext = mapMoveToContext(
        move,
        state,
        'OnMoveInvalid',
        pieceDefinitions
      );
      await gameEngine.triggerEvent('OnMoveInvalid', invalidContext);
      return state; // Invalid move, return unchanged state
    }

    // 3. Trigger OnMoveValidated event
    const validatedContext = mapMoveToContext(
      move,
      state,
      'OnMoveValidated',
      pieceDefinitions
    );
    await gameEngine.triggerEvent('OnMoveValidated', validatedContext);

    // 4. Trigger the user-facing "I move" event for the moving piece
    const moveContext = mapMoveToContext(
      move,
      state,
      'OnMove',
      pieceDefinitions
    );
    await gameEngine.triggerEvent('OnMove', moveContext);

    // 5. Apply move to position (existing logic)
    const newPosition = applyMoveToPosition(state.position, move);

    // 6. Handle captured piece (existing logic)
    let capturedPiece: CapturedPiece | undefined;
    const toCoords = squareToCoords(move.to);
    const destinationPiece = state.position.board[toCoords.row]?.[toCoords.col];
    const fromCoords = squareToCoords(move.from);
    const movingPiece = state.position.board[fromCoords.row]?.[fromCoords.col];

    // Capture destination piece if it exists
    if (destinationPiece) {
      capturedPiece = {
        piece: destinationPiece,
        square: move.to,
        moveNumber: newPosition.moveNumber,
        timestamp: new Date(),
      };
    }

    // For promotion, also capture the original piece (it's being replaced)
    if (move.promotion && movingPiece && !destinationPiece) {
      capturedPiece = {
        piece: movingPiece,
        square: move.from,
        moveNumber: newPosition.moveNumber,
        timestamp: new Date(),
      };
    }

    // 7. Trigger OnCapture event if piece was captured
    if (capturedPiece) {
      // Determine the capturing piece from the source square in the pre-move state
      const capturingSourcePiece = getPieceFromSquare(
        move.from,
        state,
        pieceDefinitions
      );

      const captureContext = mapCaptureToContext(
        capturedPiece,
        capturingSourcePiece,
        state,
        pieceDefinitions
      );
      await gameEngine.triggerEvent('OnCapture', captureContext);

      // 7b. Trigger OnCaptured event for the captured piece
      const capturedContext = mapCaptureToContext(
        capturedPiece,
        capturingSourcePiece,
        state,
        pieceDefinitions,
        'OnCaptured'
      );
      await gameEngine.triggerEvent('OnCaptured', capturedContext);
    }

    // 8. Update captured pieces (existing logic)
    const newCapturedPieces = { ...state.capturedPieces };
    if (capturedPiece) {
      const { color: capturedColor } = decodePiece(capturedPiece.piece);
      // Only add to captured pieces if it's white or black (not neutral)
      if (capturedColor === 'white' || capturedColor === 'black') {
        newCapturedPieces[capturedColor] = [
          ...newCapturedPieces[capturedColor],
          capturedPiece,
        ];
      }
    }

    // 9. Apply any queued mutations from commands (e.g., TransformPiece)
    const mutationResult = gameEngine.applyQueuedMutations({
      ...state,
      position: newPosition,
      capturedPieces: newCapturedPieces,
    });
    const stateAfterMutations = mutationResult.state;

    // 9b. Trigger OnTransformed events for each transformed piece
    if (mutationResult.transformations.length > 0) {
      console.log(
        `[OnTransform] Processing ${mutationResult.transformations.length} transformation(s)`
      );
    }
    for (const transformation of mutationResult.transformations) {
      const transformedPiece = getPieceFromSquare(
        transformation.square,
        stateAfterMutations,
        pieceDefinitions
      );
      if (transformedPiece) {
        console.log(
          `[OnTransform] ${transformation.square}: ${transformation.oldType} -> ${transformedPiece.name} (${transformedPiece.effects?.length || 0} effects)`
        );
        const transformContext = {
          gameState: mapGameState(stateAfterMutations, pieceDefinitions),
          event: 'OnTransformed',
          sourcePiece: transformedPiece,
          sourceSquare: transformation.square,
          metadata: {
            oldType: transformation.oldType,
            newType: transformation.newType,
            gameState: sanitizeGameState(stateAfterMutations),
          },
        };
        await gameEngine.triggerEvent('OnTransformed', transformContext);
        await gameEngine.executePieceEffects(
          transformedPiece,
          'OnTransformed',
          transformContext
        );
      } else {
        console.warn(
          `[OnTransform] Could not find transformed piece at ${transformation.square}`
        );
      }
    }

    // 10. Generate legal moves and determine game status
    console.log('About to determine game status...');
    const newLegalMoves = generateAllLegalMoves(
      stateAfterMutations.position,
      state.rules,
      {
        position: stateAfterMutations.position,
        metadata: stateAfterMutations.metadata as any,
      }
    );
    console.log('Generated legal moves:', newLegalMoves.length);
    const newGameStatus = determineGameStatus(
      stateAfterMutations.position,
      newLegalMoves,
      state.rules,
      {
        position: stateAfterMutations.position,
        metadata: stateAfterMutations.metadata as any,
      }
    );
    console.log('New game status determined:', newGameStatus);

    // 11. Create new game state
    const newState: GameCoreState = {
      ...stateAfterMutations,
      moveCount: state.moveCount + 1,
      gameStatus: newGameStatus,
      winner:
        newGameStatus === 'checkmate'
          ? stateAfterMutations.position.currentTurn === 'white'
            ? 'black'
            : 'white'
          : newGameStatus === 'draw' || newGameStatus === 'stalemate'
            ? 'draw'
            : undefined,
      legalMoves: newLegalMoves,
      history: [
        ...state.history,
        {
          position: stateAfterMutations.position,
          timestamp: new Date(),
          gameStatus: newGameStatus,
          legalMoves: newLegalMoves,
          metadata: JSON.parse(
            JSON.stringify(stateAfterMutations.metadata || {})
          ),
        },
      ],
      currentHistoryIndex: state.history.length,
    };

    // 12. Trigger OnMoveApplied event
    const appliedContext = mapMoveToContext(
      move,
      newState,
      'OnMoveApplied',
      pieceDefinitions
    );
    await gameEngine.triggerEvent('OnMoveApplied', appliedContext);

    // 13. Check for game end conditions and trigger appropriate events
    const gameEndContext = createEventContext('OnGameEndCheck', newState);
    await gameEngine.triggerEvent('OnGameEndCheck', gameEndContext);

    // 14. Trigger OnMoveComplete event
    const completeContext = mapMoveToContext(
      move,
      newState,
      'OnMoveComplete',
      pieceDefinitions
    );
    await gameEngine.triggerEvent('OnMoveComplete', completeContext);

    return newState;
  } catch (error) {
    console.error('Error in handleMakeMoveWithEffects:', error);

    // Trigger error event
    const errorContext = mapMoveToContext(
      move,
      state,
      'OnMoveError',
      pieceDefinitions
    );
    errorContext.metadata = {
      ...errorContext.metadata,
      error: error instanceof Error ? error.message : String(error),
    };
    await gameEngine.triggerEvent('OnMoveError', errorContext);

    // Return original state on error
    return state;
  }
}

/**
 * Enhanced gameReducer with GameEngine integration
 */
export async function gameReducerWithEffects(
  state: GameCoreState,
  action: any
): Promise<GameCoreState> {
  const gameEngine = getGameEngine();

  try {
    // Trigger action start event
    const actionContext = createEventContext(
      `OnActionStart_${action.type}`,
      state,
      { action }
    );
    await gameEngine.triggerEvent(
      `OnActionStart_${action.type}`,
      actionContext
    );

    let newState: GameCoreState;

    switch (action.type) {
      case 'MAKE_MOVE':
        newState = await handleMakeMoveWithEffects(state, action.move);
        break;

      case 'UNDO_MOVE':
        newState = handleUndoMove(state);
        break;

      case 'REDO_MOVE':
        newState = handleRedoMove(state);
        break;

      case 'SELECT_SQUARE':
        newState = handleSelectSquare(state, action.square);
        break;

      case 'DESELECT_SQUARE':
        newState = handleDeselectSquare(state);
        break;

      case 'PROMOTE_PIECE':
        newState = handlePromotePiece(state);
        break;

      case 'RESIGN':
        newState = handleResign(state, action.color);
        break;

      case 'OFFER_DRAW':
        newState = handleOfferDraw(state);
        break;

      case 'ACCEPT_DRAW':
        newState = handleAcceptDraw(state);
        break;

      case 'RESET_GAME':
        newState = createInitialGameState(action.rules || state.rules);
        break;

      case 'LOAD_POSITION':
        newState = handleLoadPosition(state, action.position, action.rules);
        break;

      default:
        newState = state;
    }

    // Trigger action complete event
    const completeContext = createEventContext(
      `OnActionComplete_${action.type}`,
      newState,
      { action }
    );
    await gameEngine.triggerEvent(
      `OnActionComplete_${action.type}`,
      completeContext
    );

    return newState;
  } catch (error) {
    console.error('Error in gameReducerWithEffects:', error);

    // Trigger error event
    const errorContext = createEventContext(
      `OnActionError_${action.type}`,
      state,
      { action, error: error instanceof Error ? error.message : String(error) }
    );
    await gameEngine.triggerEvent(`OnActionError_${action.type}`, errorContext);

    return state;
  }
}

/**
 * Handle promotion piece selection for edit mode
 */
export function handlePromotionSelection(
  pieceType: string,
  pieceDefinitions?: Map<string, any>
): void {
  console.log('Promotion piece selected:', pieceType);

  const gameEngine = getGameEngine();

  // Trigger promotion selection event
  const promotionContext = createEventContext(
    'OnPromotionSelection',
    {} as any,
    {
      selectedPiece: pieceType,
      pieceDefinitions,
    }
  );

  gameEngine.triggerEvent('OnPromotionSelection', promotionContext);
}

/**
 * Setup GameEngine with chess-specific configuration
 */
export function setupChessGameEngine(): ChessGameEngine {
  const gameEngine = getGameEngine();

  // Clear existing listeners to prevent duplicates
  gameEngine.removeAllListeners('OnMove');
  gameEngine.removeAllListeners('OnMoveStart');
  gameEngine.removeAllListeners('OnMoveComplete');
  gameEngine.removeAllListeners('OnCapture');
  gameEngine.removeAllListeners('OnCaptured');
  gameEngine.removeAllListeners('OnPromotion');
  gameEngine.removeAllListeners('OnTurnStart');
  gameEngine.removeAllListeners('OnTurnEnd');
  gameEngine.removeAllListeners('OnCheck');
  gameEngine.removeAllListeners('OnCheckmate');
  gameEngine.removeAllListeners('OnStalemate');
  gameEngine.removeAllListeners('OnGameEnd');
  gameEngine.removeAllListeners('OnMoveInvalid');
  gameEngine.removeAllListeners('OnMoveValidated');
  gameEngine.removeAllListeners('OnMoveApplied');
  gameEngine.removeAllListeners('OnGameEndCheck');
  gameEngine.removeAllListeners('OnMoveError');

  // Register additional chess-specific commands
  gameEngine.registerCommand('CheckGameEnd', async (_params, _context) => {
    // Check for checkmate, stalemate, etc.
    console.log('Checking game end conditions...');
  });

  gameEngine.registerCommand('UpdateGameStatus', async (params, _context) => {
    // Update game status based on conditions
    console.log(`Updating game status to: ${params.status}`);
  });

  gameEngine.registerCommand(
    'AddToCapturedPieces',
    async (params, _context) => {
      // Add piece to captured pieces list
      console.log(`Adding ${params.piece} to captured pieces`);
    }
  );

  // Register event listeners for common chess events
  gameEngine.addEventListener('OnMoveStart', async context => {
    console.log(
      `[DEDUP] Move starting: ${context.sourceSquare} to ${context.targetSquare}`
    );

    // Execute effects for all pieces when move starts
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEDUP] OnMoveStart: Executing effects for ${pieces.length} pieces`
      );
      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEDUP] OnMoveStart: Executing ${piece.effects.length} effects for piece ${piece.name}`
          );
          await gameEngine.executePieceEffects(piece, 'OnMoveStart', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnMove', async context => {
    console.log(
      `[DEDUP] Move: ${context.sourceSquare} to ${context.targetSquare}`
    );

    if (
      context.sourcePiece &&
      context.sourcePiece.effects &&
      Array.isArray(context.sourcePiece.effects)
    ) {
      console.log(
        `[DEDUP] OnMove: Executing ${context.sourcePiece.effects.length} effects for moving piece ${context.sourcePiece.name}`
      );
      await gameEngine.executePieceEffects(
        context.sourcePiece,
        'OnMove',
        context
      );
    }
  });

  gameEngine.addEventListener('OnMoveComplete', async context => {
    console.log(
      `[DEDUP] Move completed: ${context.sourceSquare} to ${context.targetSquare}`
    );

    // Execute effects for all pieces when move completes
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEDUP] OnMoveComplete: Executing effects for ${pieces.length} pieces`
      );
      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEDUP] OnMoveComplete: Executing ${piece.effects.length} effects for piece ${piece.name}`
          );
          await gameEngine.executePieceEffects(
            piece,
            'OnMoveComplete',
            context
          );
        }
      }
    }
  });

  gameEngine.addEventListener('OnCapture', async context => {
    console.log(
      `[DEDUP] Capture: ${context.sourcePiece?.name} captured ${context.targetPiece?.name}`
    );

    // Execute effects only for the capturing piece
    if (
      context.sourcePiece &&
      context.sourcePiece.effects &&
      Array.isArray(context.sourcePiece.effects)
    ) {
      console.log(
        `[DEDUP] OnCapture: Executing ${context.sourcePiece.effects.length} effects for capturing piece ${context.sourcePiece.name}`
      );
      await gameEngine.executePieceEffects(
        context.sourcePiece,
        'OnCapture',
        context
      );
    }
  });

  gameEngine.addEventListener('OnCaptured', async context => {
    console.log('[Kill] OnCaptured event triggered');
    console.log('[Kill] Context targetPiece:', context.targetPiece);
    console.log('[Kill] Context sourcePiece:', context.sourcePiece);

    // Execute effects only for the captured piece
    if (
      context.targetPiece &&
      context.targetPiece.effects &&
      Array.isArray(context.targetPiece.effects)
    ) {
      console.log(
        '[Kill] Captured piece has effects:',
        context.targetPiece.effects.length
      );
      context.targetPiece.effects.forEach((effect, index) => {
        console.log(`[Kill] Effect ${index}:`, effect.name, effect.commands);
      });

      await gameEngine.executePieceEffects(
        context.targetPiece,
        'OnCaptured',
        context
      );
    } else {
      console.log('[Kill] No effects found for captured piece');
    }
  });

  // Add listeners for other important events
  gameEngine.addEventListener('OnPromotion', async context => {
    // Execute effects for all pieces when promotion occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnPromotion', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnTurnStart', async context => {
    // Execute effects for all pieces when turn starts
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnTurnStart', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnTurnEnd', async context => {
    // Execute effects for all pieces when turn ends
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnTurnEnd', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnCheck', async context => {
    // Execute effects for all pieces when check occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnCheck', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnCheckmate', async context => {
    // Execute effects for all pieces when checkmate occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnCheckmate', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnStalemate', async context => {
    // Execute effects for all pieces when stalemate occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnStalemate', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnGameEnd', async context => {
    // Execute effects for all pieces when game ends
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnGameEnd', context);
        }
      }
    }
  });

  // Add listeners for other events that are triggered but missing listeners
  gameEngine.addEventListener('OnMoveInvalid', async context => {
    // Execute effects for all pieces when move is invalid
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnMoveInvalid', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnMoveValidated', async context => {
    // Execute effects for all pieces when move is validated
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(
            piece,
            'OnMoveValidated',
            context
          );
        }
      }
    }
  });

  gameEngine.addEventListener('OnMoveApplied', async context => {
    // Execute effects for all pieces when move is applied
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnMoveApplied', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnGameEndCheck', async context => {
    // Execute effects for all pieces when game end is checked
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(
            piece,
            'OnGameEndCheck',
            context
          );
        }
      }
    }
  });

  gameEngine.addEventListener('OnMoveError', async context => {
    // Execute effects for all pieces when move error occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnMoveError', context);
        }
      }
    }
  });

  // Debug: Log listener counts

  return gameEngine;
}

// Import the existing functions from their respective modules
import { validateMove } from '../rulesEngine';
import { squareToCoords, decodePiece } from '../serialization';
import {
  applyMoveToPosition,
  handleUndoMove,
  handleRedoMove,
  handleSelectSquare,
  handleDeselectSquare,
  handlePromotePiece,
  handleResign,
  handleOfferDraw,
  handleAcceptDraw,
  createInitialGameState,
  handleLoadPosition,
} from '../gameCore';
