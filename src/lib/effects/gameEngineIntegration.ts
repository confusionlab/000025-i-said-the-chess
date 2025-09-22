/**
 * Game Engine Integration for Chess Move Pipeline
 * Integrates the GameEngine into the existing chess game system
 */

import { ChessGameEngine } from './ChessGameEngine';

// Helper function to deduplicate pieces array
function deduplicatePieces(pieces: any[]): any[] {
  return pieces.filter(
    (piece, index, self) => index === self.findIndex(p => p.id === piece.id)
  );
}
import { GameCoreState, CapturedPiece } from '../gameCore';
import { Move } from '../serialization';
import {
  mapMoveToContext,
  mapCaptureToContext,
  createEventContext,
  getPieceFromSquare,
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
    const validation = validateMove(state.position, move, state.rules);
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

    // 4. Apply move to position (existing logic)
    const newPosition = applyMoveToPosition(state.position, move);

    // 5. Handle captured piece (existing logic)
    let capturedPiece: CapturedPiece | undefined;
    const toCoords = squareToCoords(move.to);
    const destinationPiece = state.position.board[toCoords.row]?.[toCoords.col];
    const fromCoords = squareToCoords(move.from);
    const movingPiece = state.position.board[fromCoords.row]?.[fromCoords.col];

    console.log(`[DEBUG] Move analysis: from ${move.from} to ${move.to}`);
    console.log(`[DEBUG] Destination piece at ${move.to}:`, destinationPiece);
    console.log(`[DEBUG] Moving piece at ${move.from}:`, movingPiece);
    console.log(`[DEBUG] Promotion:`, move.promotion);

    // Capture destination piece if it exists
    if (destinationPiece) {
      console.log(
        `[DEBUG] Destination piece captured: ${destinationPiece} at ${move.to}`
      );
      capturedPiece = {
        piece: destinationPiece,
        square: move.to,
        moveNumber: newPosition.moveNumber,
        timestamp: new Date(),
      };
    }

    // For promotion, also capture the original piece (it's being replaced)
    if (move.promotion && movingPiece && !destinationPiece) {
      console.log(`[DEBUG] Promotion capture: ${movingPiece} at ${move.from}`);
      capturedPiece = {
        piece: movingPiece,
        square: move.from,
        moveNumber: newPosition.moveNumber,
        timestamp: new Date(),
      };
    }

    console.log(`[DEBUG] Final capturedPiece:`, capturedPiece);

    // 6. Trigger OnCapture event if piece was captured
    if (capturedPiece) {
      console.log(
        `[DEBUG] Piece captured: ${capturedPiece.piece} at ${capturedPiece.square}`
      );

      // Determine the capturing piece from the source square in the pre-move state
      const capturingSourcePiece = getPieceFromSquare(
        move.from,
        state,
        pieceDefinitions
      );
      console.log(`[DEBUG] Capturing piece:`, capturingSourcePiece);

      console.log(`[DEBUG] Creating OnCapture context...`);
      const captureContext = mapCaptureToContext(
        capturedPiece,
        capturingSourcePiece,
        state,
        pieceDefinitions
      );
      console.log(`[DEBUG] Triggering OnCapture event...`);
      await gameEngine.triggerEvent('OnCapture', captureContext);

      // 6b. Trigger OnCaptured event for the captured piece
      console.log(`[DEBUG] Creating OnCaptured context...`);
      const capturedContext = mapCaptureToContext(
        capturedPiece,
        capturingSourcePiece,
        state,
        pieceDefinitions,
        'OnCaptured'
      );
      console.log(`[DEBUG] Triggering OnCaptured event...`);
      await gameEngine.triggerEvent('OnCaptured', capturedContext);
      console.log(`[DEBUG] OnCaptured event triggered successfully`);
    }

    // 7. Update captured pieces (existing logic)
    const newCapturedPieces = { ...state.capturedPieces };
    if (capturedPiece) {
      const { color: capturedColor } = decodePiece(capturedPiece.piece);
      newCapturedPieces[capturedColor] = [
        ...newCapturedPieces[capturedColor],
        capturedPiece,
      ];
    }

    // 8. Create new game state
    const newState: GameCoreState = {
      ...state,
      position: newPosition,
      capturedPieces: newCapturedPieces,
      moveCount: state.moveCount + 1,
      history: [
        ...state.history,
        {
          position: newPosition,
          timestamp: new Date(),
          gameStatus: state.gameStatus,
          legalMoves: state.legalMoves,
        },
      ],
      currentHistoryIndex: state.history.length,
    };

    // 9. Trigger OnMoveApplied event
    const appliedContext = mapMoveToContext(
      move,
      newState,
      'OnMoveApplied',
      pieceDefinitions
    );
    await gameEngine.triggerEvent('OnMoveApplied', appliedContext);

    // 10. Check for game end conditions and trigger appropriate events
    const gameEndContext = createEventContext('OnGameEndCheck', newState);
    await gameEngine.triggerEvent('OnGameEndCheck', gameEndContext);

    // 11. Trigger OnMoveComplete event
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
    errorContext.metadata = { ...errorContext.metadata, error: error.message };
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
      { action, error: error.message }
    );
    await gameEngine.triggerEvent(`OnActionError_${action.type}`, errorContext);

    return state;
  }
}

/**
 * Setup GameEngine with chess-specific configuration
 */
export function setupChessGameEngine(): ChessGameEngine {
  const gameEngine = getGameEngine();

  // Clear existing listeners to prevent duplicates
  console.log(`[DEBUG] Clearing existing listeners before setup`);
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
  gameEngine.registerCommand('CheckGameEnd', async (params, context) => {
    // Check for checkmate, stalemate, etc.
    console.log('Checking game end conditions...');
  });

  gameEngine.registerCommand('UpdateGameStatus', async (params, context) => {
    // Update game status based on conditions
    console.log(`Updating game status to: ${params.status}`);
  });

  gameEngine.registerCommand('AddToCapturedPieces', async (params, context) => {
    // Add piece to captured pieces list
    console.log(`Adding ${params.piece} to captured pieces`);
  });

  // Register event listeners for common chess events
  gameEngine.addEventListener('OnMoveStart', async context => {
    console.log(
      `Move starting: ${context.sourceSquare} to ${context.targetSquare}`
    );

    // Execute effects for all pieces when move starts
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnMoveStart effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnMoveStart', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnMoveComplete', async context => {
    console.log(
      `Move completed: ${context.sourceSquare} to ${context.targetSquare}`
    );

    // Execute effects for all pieces when move completes
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnMoveComplete effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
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
      `Capture: ${context.sourcePiece?.name} captured ${context.targetPiece?.name}`
    );

    // Execute effects for all pieces when capture occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      // Remove duplicates based on piece ID
      const uniquePieces = deduplicatePieces(pieces);
      console.log(
        `[DEBUG] OnCapture: ${pieces.length} pieces -> ${uniquePieces.length} unique`
      );

      for (const piece of uniquePieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          await gameEngine.executePieceEffects(piece, 'OnCapture', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnCaptured', async context => {
    console.log(
      `[DEBUG] OnCaptured listener in gameEngineIntegration triggered!`
    );
    console.log(
      `[DEBUG] Captured: ${context.targetPiece?.name} was captured by ${context.sourcePiece?.name}`
    );
    console.log(`[DEBUG] Context details:`, {
      event: context.event,
      sourcePiece: context.sourcePiece?.name,
      targetPiece: context.targetPiece?.name,
      sourceSquare: context.sourceSquare,
      targetSquare: context.targetSquare,
    });

    // Execute effects for all pieces when captured event occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      // Remove duplicates based on piece ID
      const uniquePieces = deduplicatePieces(pieces);
      console.log(
        `[DEBUG] OnCaptured: ${pieces.length} pieces -> ${uniquePieces.length} unique`
      );

      for (const piece of uniquePieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnCaptured', context);
        }
      }
    }
  });

  // Add listeners for other important events
  gameEngine.addEventListener('OnPromotion', async context => {
    console.log(
      `[DEBUG] Promotion: ${context.sourcePiece?.name} promoted to ${context.targetPiece?.name}`
    );

    // Execute effects for all pieces when promotion occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnPromotion effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnPromotion', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnTurnStart', async context => {
    console.log(
      `[DEBUG] Turn starting for ${context.sourcePiece?.color || 'unknown'}`
    );

    // Execute effects for all pieces when turn starts
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnTurnStart effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnTurnStart', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnTurnEnd', async context => {
    console.log(
      `[DEBUG] Turn ending for ${context.sourcePiece?.color || 'unknown'}`
    );

    // Execute effects for all pieces when turn ends
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnTurnEnd effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnTurnEnd', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnCheck', async context => {
    console.log(`[DEBUG] Check: ${context.sourcePiece?.name} is in check`);

    // Execute effects for all pieces when check occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnCheck effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnCheck', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnCheckmate', async context => {
    console.log(
      `[DEBUG] Checkmate: ${context.sourcePiece?.name} is checkmated`
    );

    // Execute effects for all pieces when checkmate occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnCheckmate effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnCheckmate', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnStalemate', async context => {
    console.log(`[DEBUG] Stalemate: Game is in stalemate`);

    // Execute effects for all pieces when stalemate occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnStalemate effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnStalemate', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnGameEnd', async context => {
    console.log(`[DEBUG] Game ended`);

    // Execute effects for all pieces when game ends
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnGameEnd effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnGameEnd', context);
        }
      }
    }
  });

  // Add listeners for other events that are triggered but missing listeners
  gameEngine.addEventListener('OnMoveInvalid', async context => {
    console.log(
      `[DEBUG] Move invalid: ${context.sourceSquare} to ${context.targetSquare}`
    );

    // Execute effects for all pieces when move is invalid
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnMoveInvalid effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnMoveInvalid', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnMoveValidated', async context => {
    console.log(
      `[DEBUG] Move validated: ${context.sourceSquare} to ${context.targetSquare}`
    );

    // Execute effects for all pieces when move is validated
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnMoveValidated effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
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
    console.log(
      `[DEBUG] Move applied: ${context.sourceSquare} to ${context.targetSquare}`
    );

    // Execute effects for all pieces when move is applied
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnMoveApplied effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnMoveApplied', context);
        }
      }
    }
  });

  gameEngine.addEventListener('OnGameEndCheck', async context => {
    console.log(`[DEBUG] Game end check`);

    // Execute effects for all pieces when game end is checked
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnGameEndCheck effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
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
    console.log(
      `[DEBUG] Move error: ${context.sourceSquare} to ${context.targetSquare}`
    );

    // Execute effects for all pieces when move error occurs
    if (context.gameState && context.gameState.pieces) {
      const pieces = Array.isArray(context.gameState.pieces)
        ? context.gameState.pieces
        : Object.values(context.gameState.pieces);

      console.log(
        `[DEBUG] Executing OnMoveError effects for ${pieces.length} pieces`
      );

      for (const piece of pieces) {
        if (piece.effects && Array.isArray(piece.effects)) {
          console.log(
            `[DEBUG] Executing effects for piece: ${piece.name} (${piece.effects.length} effects)`
          );
          await gameEngine.executePieceEffects(piece, 'OnMoveError', context);
        }
      }
    }
  });

  // Debug: Log listener counts
  console.log(`[DEBUG] Setup complete. Listener counts:`);
  console.log(
    `[DEBUG] OnMoveStart: ${gameEngine.getListenerCount('OnMoveStart')}`
  );
  console.log(
    `[DEBUG] OnMoveComplete: ${gameEngine.getListenerCount('OnMoveComplete')}`
  );
  console.log(`[DEBUG] OnCapture: ${gameEngine.getListenerCount('OnCapture')}`);
  console.log(
    `[DEBUG] OnCaptured: ${gameEngine.getListenerCount('OnCaptured')}`
  );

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
