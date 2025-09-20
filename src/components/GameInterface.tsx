/**
 * Game Interface Component
 * Main game UI with turn indicator, move history, undo, resign functionality
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { useGameStore } from '@/store/useGameStore';
import BoardRenderer from './BoardRenderer';
import PromotionChooser from './PromotionChooser';

interface GameInterfaceProps {
  boardId: Id<'boards'>;
  onExit: () => void;
}

const GameInterface: React.FC<GameInterfaceProps> = ({ boardId, onExit }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load board and pieces data
  const board = useQuery(api.boards.get, { id: boardId });
  const pieces = useQuery(
    api.pieces.listByIds,
    board
      ? { ids: Array.from(new Set(board.layout.map(p => p.piece_type_id))) }
      : 'skip'
  );

  // Game state
  const {
    gameCoreState,
    board: gameBoard,
    // pieces: gamePieces,
    selectedSquare,
    legalMoves,
    gameMessage,
    isGameActive,
    pendingPromotion,
    initializeGame,
    makeMove,
    selectSquare,
    deselectSquare,
    undoMove,
    resign,
    resetGame,
    // setGameMessage,
    setPendingPromotion,
    promotePiece,
  } = useGameStore();

  // Initialize game when board and all referenced piece types are loaded
  useEffect(() => {
    console.log('GameInterface useEffect triggered:', {
      hasBoard: !!board,
      hasPieces: !!pieces,
      hasGameCoreState: !!gameCoreState,
      boardId,
      piecesLength: pieces?.length,
      boardLayoutLength: board?.layout?.length,
    });

    if (!board || !pieces || gameCoreState) {
      console.log('Early return:', {
        noBoard: !board,
        noPieces: !pieces,
        hasGameCoreState: !!gameCoreState,
      });
      return;
    }

    const neededIds = Array.from(
      new Set(board.layout.map(p => p.piece_type_id))
    );
    const haveAllPieces =
      Array.isArray(pieces) &&
      neededIds.every(id => pieces.some((p: any) => (p?._id ?? p?.id) === id));

    console.log('Piece loading check:', {
      neededIds,
      piecesIds: pieces.map((p: any) => p?._id ?? p?.id),
      haveAllPieces,
      missingIds: neededIds.filter(
        id => !pieces.some((p: any) => (p?._id ?? p?.id) === id)
      ),
    });

    if (haveAllPieces) {
      console.log('Initializing game with board and pieces');
      try {
        initializeGame(board as any, pieces as any);
        setIsLoading(false);
        console.log('Game initialized successfully');
      } catch (err) {
        console.error('Game initialization error:', err);
        setError(
          err instanceof Error ? err.message : 'Failed to initialize game'
        );
        setIsLoading(false);
      }
    } else {
      console.log('Not all pieces loaded yet, waiting...');
    }
  }, [board, pieces, initializeGame, boardId]);

  // Handle square clicks
  const handleSquareClick = useCallback(
    (square: string) => {
      // Get fresh state from store instead of relying on component state
      const storeState = useGameStore.getState();
      const {
        selectedSquare: currentSelectedSquare,
        legalMoves: currentLegalMoves,
      } = storeState;

      console.log('Square clicked:', square, {
        selectedSquare: currentSelectedSquare,
        legalMoves: currentLegalMoves,
        isGameActive,
        pendingPromotion,
      });

      if (!isGameActive || pendingPromotion) {
        console.log('Early return: game not active or promotion pending');
        return;
      }

      if (currentSelectedSquare) {
        // Try to make a move
        if (currentLegalMoves.includes(square)) {
          console.log('Making move from', currentSelectedSquare, 'to', square);
          makeMove(currentSelectedSquare, square);
        } else {
          // Select a different piece or deselect
          console.log('Selecting different piece:', square);
          selectSquare(square);
        }
      } else {
        // Select a piece
        console.log('Selecting piece:', square);
        selectSquare(square);
      }
    },
    [isGameActive, pendingPromotion, makeMove, selectSquare]
  );

  // Handle square hover
  const handleSquareHover = useCallback(() => {
    // Could add hover effects here
  }, []);

  // Handle double tap (for mobile)
  const handleDoubleTap = useCallback(
    (square: string) => {
      if (
        selectedSquare === square &&
        legalMoves.length > 0 &&
        selectedSquare &&
        legalMoves[0]
      ) {
        // Double tap on selected piece - confirm move to first legal move
        makeMove(selectedSquare, legalMoves[0]);
      }
    },
    [selectedSquare, legalMoves, makeMove]
  );

  // Handle long press (for mobile context menu)
  const handleLongPress = useCallback((_square: string) => {
    // Could add context menu functionality here
  }, []);

  // Handle undo
  const handleUndo = useCallback(() => {
    if (
      isGameActive &&
      gameCoreState &&
      gameCoreState.currentHistoryIndex > 0
    ) {
      undoMove();
    }
  }, [isGameActive, gameCoreState, undoMove]);

  // Handle resign
  const handleResign = useCallback(() => {
    if (isGameActive && gameCoreState) {
      const currentPlayer = gameCoreState.position.currentTurn;
      if (confirm(`Are you sure you want to resign as ${currentPlayer}?`)) {
        resign(currentPlayer);
      }
    }
  }, [isGameActive, gameCoreState, resign]);

  // Handle reset
  const handleReset = useCallback(() => {
    if (confirm('Are you sure you want to start a new game?')) {
      resetGame();
    }
  }, [resetGame]);

  // Handle promotion
  const handlePromotion = useCallback(
    (pieceType: string) => {
      promotePiece(pieceType);
    },
    [promotePiece]
  );

  // Handle promotion cancel
  const handlePromotionCancel = useCallback(() => {
    setPendingPromotion(null);
    deselectSquare();
  }, [setPendingPromotion, deselectSquare]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 dark:text-red-400 mb-4">
          <svg
            className="w-12 h-12 mx-auto mb-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
          <p className="text-lg font-semibold">Error Loading Game</p>
        </div>
        <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
        <button
          onClick={onExit}
          className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors"
        >
          Back to Board Selection
        </button>
      </div>
    );
  }

  if (!gameCoreState || !gameBoard) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Game not initialized
        </p>
        <button
          onClick={onExit}
          className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors"
        >
          Back to Board Selection
        </button>
      </div>
    );
  }

  return (
    <div className="game-interface">
      {/* Game Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
              {gameBoard.name}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {gameBoard.size.rows}×{gameBoard.size.cols} board
            </p>
          </div>
          <button
            onClick={onExit}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
          >
            Exit Game
          </button>
        </div>

        {/* Game Status */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {/* Turn Indicator */}
              <div className="flex items-center space-x-2">
                <div
                  className={`w-4 h-4 rounded-full ${
                    gameCoreState.position.currentTurn === 'white'
                      ? 'bg-white border-2 border-gray-800'
                      : 'bg-gray-800 border-2 border-white'
                  }`}
                />
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {gameCoreState.position.currentTurn === 'white'
                    ? 'White'
                    : 'Black'}{' '}
                  to move
                </span>
              </div>

              {/* Game Status */}
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {gameMessage}
              </div>
            </div>

            {/* Game Actions */}
            <div className="flex items-center space-x-2">
              <button
                onClick={handleUndo}
                disabled={
                  !isGameActive || gameCoreState.currentHistoryIndex <= 0
                }
                className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Undo
              </button>
              <button
                onClick={handleReset}
                disabled={!isGameActive}
                className="px-3 py-1 text-sm bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 rounded hover:bg-amber-200 dark:hover:bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                New Game
              </button>
              <button
                onClick={handleResign}
                disabled={!isGameActive}
                className="px-3 py-1 text-sm bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Resign
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Game Board */}
      <div className="flex justify-center mb-6">
        <BoardRenderer
          boardSize={gameBoard.size}
          position={convertPositionToFlat(gameCoreState.position)}
          squareToPieceTypeId={createSquareToPieceTypeMap(
            gameBoard,
            gameCoreState.position,
            pieces || []
          )}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          onSquareClick={handleSquareClick}
          onSquareHover={handleSquareHover}
          onSquareDoubleTap={handleDoubleTap}
          onSquareLongPress={handleLongPress}
          enableAnimations={true}
          animationDuration={200}
        />
      </div>

      {/* Move History */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
          Move History
        </h3>
        <div className="max-h-32 overflow-y-auto">
          {gameCoreState.history.length > 1 ? (
            <div className="space-y-1">
              {gameCoreState.history.slice(1).map((snapshot, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-gray-600 dark:text-gray-400">
                    {index + 1}.
                  </span>
                  <span className="text-gray-800 dark:text-gray-200">
                    {snapshot.move?.notation || 'Unknown move'}
                  </span>
                  <span className="text-gray-500 dark:text-gray-500 text-xs">
                    {new Date(snapshot.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              No moves yet
            </p>
          )}
        </div>
      </div>

      {/* Promotion Chooser Modal */}
      {pendingPromotion && (
        <PromotionChooser
          square={pendingPromotion.square}
          piece={pendingPromotion.piece}
          options={pendingPromotion.options}
          onSelect={handlePromotion}
          onCancel={handlePromotionCancel}
        />
      )}
    </div>
  );
};

// Helper function to convert position to flat format for BoardRenderer
function convertPositionToFlat(position: any): Record<string, string> {
  const flat: Record<string, string> = {};

  for (let row = 0; row < position.board.length; row++) {
    for (let col = 0; col < position.board[row].length; col++) {
      const piece = position.board[row][col];
      if (piece) {
        // Convert 0-based coordinates to 1-based square notation
        const square = String.fromCharCode(97 + col) + (row + 1);
        flat[square] = piece;
      }
    }
  }

  return flat;
}

// Helper function to create square-to-piece-type mapping
function createSquareToPieceTypeMap(
  _board: any,
  position: any,
  pieces: any[]
): Map<string, Id<'piece_types'>> {
  const map = new Map<string, Id<'piece_types'>>();

  // Create a mapping from piece symbols to piece type IDs
  const symbolToPieceTypeId = new Map<string, Id<'piece_types'>>();
  pieces.forEach(piece => {
    const pieceId = piece._id || piece.id;
    const symbol = getPieceSymbol(piece, 'white'); // Default to white symbol
    symbolToPieceTypeId.set(symbol, pieceId);
    symbolToPieceTypeId.set(symbol.toLowerCase(), pieceId); // Also map lowercase
  });

  // Map current position to piece type IDs
  for (let row = 0; row < position.board.length; row++) {
    for (let col = 0; col < position.board[row].length; col++) {
      const piece = position.board[row][col];
      if (piece) {
        const square = String.fromCharCode(97 + col) + (row + 1);
        const pieceTypeId = symbolToPieceTypeId.get(piece);
        if (pieceTypeId) {
          map.set(square, pieceTypeId);
        }
      }
    }
  }

  return map;
}

// Helper function to get piece symbol from piece data
function getPieceSymbol(piece: any, color: 'white' | 'black'): string {
  // This is a simplified mapping - you might need to adjust based on your piece data structure
  const name = (piece.name || '').toLowerCase();
  const nameToSymbol: Record<string, string> = {
    pawn: 'P',
    rook: 'R',
    knight: 'N',
    bishop: 'B',
    queen: 'Q',
    king: 'K',
  };

  let baseSymbol = nameToSymbol[name] || 'P';
  if (!nameToSymbol[name]) {
    // Fallback: use first letter, special-case if marked as king
    baseSymbol = piece.is_king ? 'K' : name[0]?.toUpperCase() || 'P';
  }

  return color === 'white' ? baseSymbol : baseSymbol.toLowerCase();
}

export default GameInterface;
