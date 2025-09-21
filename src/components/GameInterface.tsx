/**
 * Game Interface Component
 * Main game UI with turn indicator, move history, undo, resign functionality
 */

'use client';

import { useQuery } from 'convex/react';
import React, { useState, useEffect, useCallback } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { useGameStore } from '@/store/useGameStore';

import BoardRenderer from './BoardRenderer';
import { coordsToSquare } from '@/lib/serialization';
import PromotionChooser from './PromotionChooser';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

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
  const handleLongPress = useCallback(() => {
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-destructive mb-4">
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
        <p className="text-muted-foreground mb-4">{error}</p>
        <Button onClick={onExit}>
          Back to Board Selection
        </Button>
      </div>
    );
  }

  if (!gameCoreState || !gameBoard) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground mb-4">
          Game not initialized
        </p>
        <Button onClick={onExit}>
          Back to Board Selection
        </Button>
      </div>
    );
  }

  return (
    <div className="game-interface">
      {/* Game Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold">
              {gameBoard.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {gameBoard.size.rows}×{gameBoard.size.cols} board
            </p>
          </div>
          <Button variant="ghost" onClick={onExit}>
            Exit Game
          </Button>
        </div>

        {/* Game Status */}
        <Card>
          <CardContent className="p-4">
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
                  <span className="font-semibold">
                    {gameCoreState.position.currentTurn === 'white'
                      ? 'White'
                      : 'Black'}{' '}
                    to move
                  </span>
                </div>

                {/* Game Status */}
                <div className="text-sm text-muted-foreground">
                  {gameMessage}
                </div>
              </div>

              {/* Game Actions */}
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleUndo}
                  disabled={
                    !isGameActive || gameCoreState.currentHistoryIndex <= 0
                  }
                >
                  Undo
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleReset}
                  disabled={!isGameActive}
                >
                  New Game
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleResign}
                  disabled={!isGameActive}
                >
                  Resign
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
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
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Move History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-32 overflow-y-auto">
            {gameCoreState.history.length > 1 ? (
              <div className="space-y-1">
                {gameCoreState.history.slice(1).map((snapshot, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-muted-foreground">
                      {index + 1}.
                    </span>
                    <span>
                      {snapshot.move?.notation || 'Unknown move'}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {new Date(snapshot.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                No moves yet
              </p>
            )}
          </div>
        </CardContent>
      </Card>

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
        // Use shared helper to ensure consistency with clicks/moves
        const square = coordsToSquare(row, col);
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
  _pieces: any[]
): Map<string, Id<'piece_types'>> {
  const map = new Map<string, Id<'piece_types'>>();

  // Board encodes pieces as "w:<id>" / "b:<id>". Extract IDs directly.
  for (let row = 0; row < position.board.length; row++) {
    for (let col = 0; col < position.board[row].length; col++) {
      const cell = position.board[row][col] as string | null;
      if (cell && typeof cell === 'string' && cell.includes(':')) {
        const square = String.fromCharCode(97 + col) + (row + 1);
        const [, id] = cell.split(':');
        if (id) {
          map.set(square, id as Id<'piece_types'>);
        }
      }
    }
  }

  return map;
}

// Helper function to get piece symbol from piece data
function getPieceSymbol(piece: any, _color: 'white' | 'black'): string {
  // Deprecated: symbols are no longer first-letter based; we use IDs in the board.
  // Keep for compatibility where needed, but prefer PieceImage with pieceTypeId.
  return String(piece._id || piece.id || '?');
}

export default GameInterface;
