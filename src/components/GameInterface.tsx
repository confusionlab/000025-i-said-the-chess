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
import PieceSelectorButton from './PieceSelectorButton';
import GameStateDisplay from './GameStateDisplay';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface GameInterfaceProps {
  boardId: Id<'boards'>;
  onExit: () => void;
}

const GameInterface: React.FC<GameInterfaceProps> = ({ boardId, onExit }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load board and pieces data
  const board = useQuery(api.boards.get, { id: boardId });
  // Load ALL pieces, not just the ones in the initial board layout
  // This ensures promoted pieces can be properly resolved
  const pieces = useQuery(api.pieces.list);

  // Game state
  const {
    gameCoreState,
    board: gameBoard,
    // pieces: gamePieces,
    selectedSquare,
    legalMoves,
    isGameActive,
    pendingPromotion,
    initializeGame,
    makeMove,
    selectSquare,
    deselectSquare,
    undoMove,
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

    // Set up debug access to game state
    if (typeof window !== 'undefined') {
      (window as any).debugGame = {
        getGameState: () => {
          const state = useGameStore.getState();
          return {
            gameCoreState: state.gameCoreState,
            board: state.board,
            pieces: state.pieces,
            selectedSquare: state.selectedSquare,
            legalMoves: state.legalMoves,
            isGameActive: state.isGameActive,
          };
        },
        getPiecesArray: () => {
          const state = useGameStore.getState();
          if (!state.gameCoreState) return null;

          const piecesArray: Array<{
            square: string;
            piece: string;
            color: string;
            type: string;
            row: number;
            col: number;
            metadata?: any;
            carriedObjects?: string[];
            pieceTypeData?: any;
          }> = [];

          for (
            let row = 0;
            row < state.gameCoreState.position.board.length;
            row++
          ) {
            for (
              let col = 0;
              col < (state.gameCoreState.position.board[row]?.length || 0);
              col++
            ) {
              const pieceString =
                state.gameCoreState.position.board[row]?.[col];
              if (pieceString) {
                const square = coordsToSquare(row, col);
                const [color, type] = pieceString.split(':');

                // Get piece type data from the pieces map
                const pieceTypeData = state.pieces.get(type as any);

                // Extract metadata and carried objects from effects system
                let metadata: any = undefined;
                let carriedObjects: string[] = [];

                // Try to get metadata from gameCoreState metadata
                if (state.gameCoreState.metadata) {
                  console.log(
                    '🔍 Game state metadata:',
                    state.gameCoreState.metadata
                  );

                  // First try the new pieceMetadata structure
                  const pieceMetadata = (state.gameCoreState.metadata as any)
                    .pieceMetadata;
                  if (pieceMetadata) {
                    // Extract instance ID from piece string (format: "color:type:instanceId")
                    const parts = pieceString.split(':');
                    const instanceId =
                      parts.length > 2 ? parts[2] : `${type}-${square}`;

                    console.log('🔍 Debug piece metadata lookup:', {
                      pieceString,
                      parts,
                      instanceId,
                      pieceMetadataKeys: Object.keys(pieceMetadata),
                      hasInstanceData: !!pieceMetadata[instanceId || ''],
                    });

                    const pieceInstanceData = pieceMetadata[instanceId || ''];
                    if (pieceInstanceData) {
                      metadata = pieceInstanceData;
                      carriedObjects = pieceInstanceData.carriedObjects || [];
                      console.log('✅ Found piece metadata:', {
                        instanceId,
                        carriedObjects,
                      });
                    } else {
                      console.log(
                        '❌ No piece metadata found for instanceId:',
                        instanceId
                      );
                    }
                  }

                  // Fallback to old structure for backward compatibility
                  if (!metadata) {
                    const oldPieceMetadata = (
                      state.gameCoreState.metadata as any
                    ).pieces?.[pieceString];
                    if (oldPieceMetadata) {
                      metadata = oldPieceMetadata;
                      carriedObjects = oldPieceMetadata.carriedObjects || [];
                    }
                  }
                }

                // Try to get carried objects from effects system metadata (legacy)
                if (
                  !metadata &&
                  (state.gameCoreState as any).metadata?.carriedObjects
                ) {
                  const carriedObjectsMap = (state.gameCoreState as any)
                    .metadata.carriedObjects;
                  carriedObjects = carriedObjectsMap[pieceString] || [];
                }

                piecesArray.push({
                  square,
                  piece: pieceString,
                  color: color || 'unknown',
                  type: type || 'unknown',
                  row,
                  col,
                  metadata,
                  carriedObjects,
                  pieceTypeData: pieceTypeData
                    ? {
                        id: pieceTypeData.id || (pieceTypeData as any)._id,
                        name: pieceTypeData.name,
                        isKing: pieceTypeData.is_king,
                        canPromote: pieceTypeData.can_promote,
                        effects: pieceTypeData.effects || [],
                      }
                    : undefined,
                });
              }
            }
          }
          return piecesArray;
        },
        getCapturedPieces: () => {
          const state = useGameStore.getState();
          return state.gameCoreState?.capturedPieces || [];
        },
        getBoardAsArray: () => {
          const state = useGameStore.getState();
          return state.gameCoreState?.position.board || [];
        },
        logCurrentState: () => {
          const state = useGameStore.getState();
          console.log('=== GAME DEBUG STATE ===');
          console.log('Game Core State:', state.gameCoreState);
          console.log('Board:', state.board);
          console.log('Pieces Map:', state.pieces);
          console.log('Selected Square:', state.selectedSquare);
          console.log('Legal Moves:', state.legalMoves);
          console.log('Is Game Active:', state.isGameActive);
          console.log('========================');
        },
      };

      console.log('🎮 Debug access available! Use window.debugGame methods:');
      console.log('- window.debugGame.getGameState() - Full game state');
      console.log(
        '- window.debugGame.getPiecesArray() - Pieces on board as array'
      );
      console.log('- window.debugGame.getCapturedPieces() - Captured pieces');
      console.log('- window.debugGame.getBoardAsArray() - Raw board array');
      console.log(
        '- window.debugGame.logCurrentState() - Log everything to console'
      );
    }

    if (!board || !pieces) {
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
    async (square: string) => {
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
          await makeMove(currentSelectedSquare, square);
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

  // Handle double tap (for mobile)
  const handleDoubleTap = useCallback(
    async (square: string) => {
      if (
        selectedSquare === square &&
        legalMoves.length > 0 &&
        selectedSquare &&
        legalMoves[0]
      ) {
        // Double tap on selected piece - confirm move to first legal move
        await makeMove(selectedSquare, legalMoves[0]);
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
      <div className="flex min-h-96 items-center justify-center">
        <div className="text-center">
          <div className="border-primary mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2"></div>
          <p className="text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-8 text-center">
        <div className="text-destructive mb-4">
          <svg
            className="mx-auto mb-2 h-12 w-12"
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
        <Button onClick={onExit}>Back to Board Selection</Button>
      </div>
    );
  }

  if (!gameCoreState || !gameBoard) {
    return (
      <div className="py-8 text-center">
        <p className="text-muted-foreground mb-4">Game not initialized</p>
        <Button onClick={onExit}>Back to Board Selection</Button>
      </div>
    );
  }

  return (
    <div className="game-interface">
      {/* Game Header */}
      <div className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{gameBoard.name}</h2>
            <p className="text-muted-foreground text-sm">
              {gameBoard.size.rows}×{gameBoard.size.cols} board
            </p>
          </div>
          <Button variant="ghost" onClick={onExit}>
            Exit Game
          </Button>
        </div>

        {/* Game Status Display */}
        {(() => {
          console.log('GameInterface: rendering GameStateDisplay with:', {
            gameStatus: gameCoreState.gameStatus,
            currentTurn: gameCoreState.position.currentTurn,
            winner: gameCoreState.winner,
            processedWinner:
              gameCoreState.winner === 'draw'
                ? undefined
                : gameCoreState.winner,
          });
          return (
            <GameStateDisplay
              gameStatus={gameCoreState.gameStatus}
              currentTurn={gameCoreState.position.currentTurn}
              winner={
                gameCoreState.winner === 'draw'
                  ? undefined
                  : gameCoreState.winner
              }
              className="mb-4"
            />
          );
        })()}

        {/* Game Controls */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                {/* Turn Indicator */}
                <div className="flex items-center space-x-2">
                  <div
                    className={`h-4 w-4 rounded-full ${
                      gameCoreState.position.currentTurn === 'white'
                        ? 'border-2 border-gray-800 bg-white'
                        : 'border-2 border-white bg-gray-800'
                    }`}
                  />
                  <span className="font-semibold">
                    {gameCoreState.position.currentTurn === 'white'
                      ? 'White'
                      : 'Black'}
                  </span>
                  <span className="text-muted-foreground text-sm">to move</span>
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

                {/* TEMPORARY DEBUG BUTTONS */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    console.log(
                      'DEBUG: Current game state:',
                      gameCoreState.gameStatus
                    );
                    console.log('DEBUG: Current winner:', gameCoreState.winner);
                    console.log(
                      'DEBUG: Current turn:',
                      gameCoreState.position.currentTurn
                    );
                  }}
                >
                  Debug State
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Game Board */}
      <div className="mb-6 flex justify-center">
        <BoardRenderer
          boardSize={gameBoard.size}
          position={convertPositionToFlat(gameCoreState.position)}
          squareToPieceTypeId={createSquareToPieceTypeMap(
            gameBoard,
            gameCoreState.position,
            pieces || []
          )}
          pieceMetadata={createPieceMetadataMap(gameCoreState)}
          squareToIsKing={createSquareToIsKingMap(
            gameBoard,
            gameCoreState.position,
            pieces || []
          )}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          onSquareClick={handleSquareClick}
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
                    <span className="text-muted-foreground">{index + 1}.</span>
                    <span>{snapshot.move?.notation || 'Unknown move'}</span>
                    <span className="text-muted-foreground text-xs">
                      {new Date(snapshot.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No moves yet</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Promotion Chooser Modal */}
      {pendingPromotion && (
        <div className="fixed top-4 right-4 z-50">
          <div className="max-w-sm rounded-lg border border-gray-200 bg-white p-6 shadow-xl">
            <div className="mb-4">
              <h3 className="mb-1 text-lg font-semibold text-gray-800">
                Piece Promotion
              </h3>
              <p className="text-sm text-gray-600">
                Choose promotion piece for {pendingPromotion.square}
              </p>
            </div>

            <div className="mb-4">
              <PieceSelectorButton
                selectedPieces={[]}
                onSelectionChange={pieceIds => {
                  if (pieceIds.length > 0) {
                    handlePromotion(pieceIds[0]);
                  }
                }}
                allowMultiple={false}
                placeholder="Select promotion piece"
                title="Select Promotion Piece"
                description="Choose which piece to promote to"
                filterByKings={false} // Don't allow promoting to kings
                disableBulkSelections={true}
                buttonVariant="outline"
                buttonSize="md"
                className="w-full"
              />
            </div>

            <div className="flex justify-end">
              <button
                onClick={handlePromotionCancel}
                className="text-sm text-gray-500 transition-colors hover:text-gray-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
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
        // Use the proper coordinate conversion function
        const square = coordsToSquare(row, col);
        const [, id] = cell.split(':');
        if (id) {
          map.set(square, id as Id<'piece_types'>);
        }
      }
    }
  }

  return map;
}

// Helper function to create square-to-is-king mapping
function createSquareToIsKingMap(
  _board: any,
  position: any,
  pieces: any[]
): Map<string, boolean> {
  const map = new Map<string, boolean>();

  // Create a lookup map for piece types by ID
  const pieceTypeMap = new Map<string, any>();
  pieces.forEach((piece: any) => {
    const id = piece._id || piece.id;
    if (id) {
      pieceTypeMap.set(id, piece);
    }
  });

  // Iterate through the board and check if each piece is a king
  for (let row = 0; row < position.board.length; row++) {
    for (let col = 0; col < position.board[row].length; col++) {
      const cell = position.board[row][col] as string | null;
      if (cell && typeof cell === 'string' && cell.includes(':')) {
        const square = coordsToSquare(row, col);
        const [, pieceTypeId] = cell.split(':');
        if (pieceTypeId) {
          const pieceType = pieceTypeMap.get(pieceTypeId as string);
          const isKing = pieceType?.is_king || pieceType?.isKing || false;
          map.set(square, isKing);
        }
      }
    }
  }

  return map;
}

// Helper function to create piece metadata map for carried objects
function createPieceMetadataMap(
  gameCoreState: any
): Map<string, { carriedObjects?: string[] }> {
  const metadataMap = new Map<string, { carriedObjects?: string[] }>();

  console.log('🔍 createPieceMetadataMap called with:', {
    hasGameCoreState: !!gameCoreState,
    hasMetadata: !!gameCoreState?.metadata,
    hasPieceMetadata: !!gameCoreState?.metadata?.pieceMetadata,
    pieceMetadataKeys: gameCoreState?.metadata?.pieceMetadata
      ? Object.keys(gameCoreState.metadata.pieceMetadata)
      : [],
  });

  // Extract carried objects from game state metadata
  if (gameCoreState?.metadata?.pieceMetadata) {
    const pieceMetadata = gameCoreState.metadata.pieceMetadata;

    // Iterate through all pieces on the board to find their metadata
    for (let row = 0; row < gameCoreState.position.board.length; row++) {
      for (let col = 0; col < gameCoreState.position.board[row].length; col++) {
        const pieceString = gameCoreState.position.board[row][col];
        if (pieceString) {
          // Extract instance ID from piece string (format: "color:type:instanceId")
          const parts = pieceString.split(':');
          const instanceId = parts.length > 2 ? parts[2] : null;

          console.log('🔍 Processing piece:', {
            pieceString,
            parts,
            instanceId,
            row,
            col,
          });

          // Check if this piece has metadata with carried objects
          if (instanceId) {
            const pieceInstanceData = pieceMetadata[instanceId];
            console.log('🔍 Piece instance data:', {
              instanceId,
              pieceInstanceData,
              hasCarriedObjects: !!pieceInstanceData?.carriedObjects,
              carriedObjects: pieceInstanceData?.carriedObjects,
            });

            if (pieceInstanceData?.carriedObjects) {
              const square = coordsToSquare(row, col);
              metadataMap.set(square, {
                carriedObjects: pieceInstanceData.carriedObjects,
              });
              console.log(
                '✅ Added carried objects for square:',
                square,
                pieceInstanceData.carriedObjects
              );
            }
          }
        }
      }
    }
  }

  console.log('🔍 Final metadata map:', Array.from(metadataMap.entries()));
  return metadataMap;
}

export default GameInterface;
