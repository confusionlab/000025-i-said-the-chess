/**
 * Chess Game Demo - Demonstrates the BoardRenderer component
 * Shows a basic chess game with piece selection and legal move highlighting
 */

'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';

import {
  createGameState,
  applyMove,
  getLegalMoves,
  GameState,
  getPieceAt,
  positionToFlat,
} from '@/lib/gameState';
import { GameRules } from '@/lib/rulesEngine';
import { MoveVisualizationManager } from '@/lib/moveVisualization';
import { Move } from '@/lib/serialization';

import BoardRenderer from './BoardRenderer';

const ChessGameDemo: React.FC = () => {
  // Demo-only rules (since engine no longer has defaults)
  const demoRules: GameRules = {
    boardSize: { rows: 8, cols: 8 },
    pieceRules: new Map([
      [
        'P',
        {
          name: 'Basic Piece',
          symbol: 'P',
          movement: {
            pattern: [
              [0, 0, 0, 0, 0],
              [0, 0, 1, 0, 0],
              [0, 0, 0, 0, 0],
              [0, 0, 0, 0, 0],
              [0, 0, 0, 0, 0],
            ],
            infiniteRays: false,
            canJump: false,
            firstMove: [
              [0, 0, 0, 0, 0],
              [0, 0, 0, 0, 0],
              [0, 0, 1, 0, 0],
              [0, 0, 0, 0, 0],
              [0, 0, 0, 0, 0],
            ],
          },
          isKing: false,
          canPromote: true,
          promotionOptions: ['Q', 'R', 'B', 'N'],
        },
      ],
      [
        'R',
        {
          name: 'Linear Piece',
          symbol: 'R',
          movement: {
            pattern: [
              [0, 0, 1, 0, 0],
              [0, 0, 1, 0, 0],
              [1, 1, 0, 1, 1],
              [0, 0, 1, 0, 0],
              [0, 0, 1, 0, 0],
            ],
            infiniteRays: true,
            canJump: false,
          },
          isKing: false,
          canPromote: false,
        },
      ],
      [
        'N',
        {
          name: 'Jumping Piece',
          symbol: 'N',
          movement: {
            pattern: [
              [0, 1, 0, 1, 0],
              [1, 0, 0, 0, 1],
              [0, 0, 0, 0, 0],
              [1, 0, 0, 0, 1],
              [0, 1, 0, 1, 0],
            ],
            infiniteRays: false,
            canJump: true,
          },
          isKing: false,
          canPromote: false,
        },
      ],
      [
        'B',
        {
          name: 'Diagonal Piece',
          symbol: 'B',
          movement: {
            pattern: [
              [1, 0, 0, 0, 1],
              [0, 1, 0, 1, 0],
              [0, 0, 0, 0, 0],
              [0, 1, 0, 1, 0],
              [1, 0, 0, 0, 1],
            ],
            infiniteRays: true,
            canJump: false,
          },
          isKing: false,
          canPromote: false,
        },
      ],
      [
        'Q',
        {
          name: 'Universal Piece',
          symbol: 'Q',
          movement: {
            pattern: [
              [1, 0, 1, 0, 1],
              [0, 1, 1, 1, 0],
              [1, 1, 0, 1, 1],
              [0, 1, 1, 1, 0],
              [1, 0, 1, 0, 1],
            ],
            infiniteRays: true,
            canJump: false,
          },
          isKing: false,
          canPromote: false,
        },
      ],
      [
        'K',
        {
          name: 'King',
          symbol: 'K',
          movement: {
            pattern: [
              [0, 0, 0, 0, 0],
              [0, 1, 1, 1, 0],
              [0, 1, 0, 1, 0],
              [0, 1, 1, 1, 0],
              [0, 0, 0, 0, 0],
            ],
            infiniteRays: false,
            canJump: false,
          },
          isKing: true,
          canPromote: false,
        },
      ],
    ]),
    turnOrder: ['white', 'black'],
    allowCastling: false,
    allowEnPassant: false,
    allowPromotion: true,
    checkmateCondition: true,
    stalemateCondition: true,
    drawConditions: [],
  };
  const [gameState, setGameState] = useState<GameState>(() =>
    createGameState()
  );
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<string[]>([]);
  const [, setCaptureMoves] = useState<string[]>([]);
  const [gameMessage, setGameMessage] = useState<string>('');

  // Move visualization manager
  const moveVisualizationRef = useRef<MoveVisualizationManager | null>(null);

  // Initialize move visualization
  useEffect(() => {
    moveVisualizationRef.current = new MoveVisualizationManager({
      moveDuration: 200,
      captureDuration: 300,
      shakeDuration: 150,
      highlightDuration: 500,
      legalMoveDotColor: '#4ade80',
      captureRingColor: '#ef4444',
    });

    return () => {
      moveVisualizationRef.current?.cleanup();
    };
  }, []);

  // Handle square clicks
  const handleSquareClick = useCallback(
    async (square: string) => {
      if (!selectedSquare) {
        // Select a piece
        const piece = getPieceAt(gameState.position, square);
        if (piece && piece !== '--' && typeof piece === 'string') {
          const isWhitePiece = piece === piece.toUpperCase();
          const isWhiteTurn = gameState.position.currentTurn === 'white';

          if (
            (isWhitePiece && isWhiteTurn) ||
            (!isWhitePiece && !isWhiteTurn)
          ) {
            setSelectedSquare(square);
            const moves = getLegalMoves(gameState, demoRules, square);
            setLegalMoves(moves.map(move => move.to));
            setGameMessage(
              `Selected ${piece} on ${square}. ${moves.length} legal moves.`
            );
          } else {
            setGameMessage("It's not your turn!");
          }
        } else {
          setSelectedSquare(null);
          setLegalMoves([]);
          setCaptureMoves([]);
          moveVisualizationRef.current?.clearHighlights();
          setGameMessage('');
        }
      } else {
        // Try to make a move
        if (legalMoves.includes(square)) {
          try {
            const fromPiece = getPieceAt(gameState.position, selectedSquare);
            const toPiece = getPieceAt(gameState.position, square);
            if (!fromPiece) return;

            const move: Move = {
              from: selectedSquare,
              to: square,
              piece: fromPiece,
              color: fromPiece === fromPiece.toUpperCase() ? 'white' : 'black',
              ...(toPiece && toPiece !== '--' && { capturedPiece: toPiece }),
              moveNumber: gameState.position.moveNumber,
              notation: `${fromPiece}${selectedSquare}${square}`,
            };

            // Clear visualizations
            moveVisualizationRef.current?.clearHighlights();

            // Animate the move
            const isCapture = toPiece !== '--';
            await moveVisualizationRef.current?.animateMove(
              selectedSquare,
              square,
              fromPiece,
              isCapture
            );

            const newGameState = applyMove(gameState, move);
            setGameState(newGameState);
            setSelectedSquare(null);
            setLegalMoves([]);
            setCaptureMoves([]);

            // Check for game end conditions
            if (newGameState.gameStatus === 'checkmate') {
              setGameMessage(
                `Checkmate! ${newGameState.position.currentTurn === 'white' ? 'Black' : 'White'} wins!`
              );
            } else if (newGameState.gameStatus === 'stalemate') {
              setGameMessage('Stalemate! Game is a draw.');
            } else if (newGameState.gameStatus === 'draw') {
              setGameMessage('Draw!');
            } else {
              setGameMessage(
                `${newGameState.position.currentTurn === 'white' ? 'White' : 'Black'} to move`
              );
            }
          } catch (error) {
            // Show invalid move shake
            moveVisualizationRef.current?.showInvalidMoveShake(square);
            setGameMessage(
              `Invalid move: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
          }
        } else {
          // Select a different piece
          const piece = getPieceAt(gameState.position, square);
          if (piece && piece !== '--' && typeof piece === 'string') {
            const isWhitePiece = piece === piece.toUpperCase();
            const isWhiteTurn = gameState.position.currentTurn === 'white';

            if (
              (isWhitePiece && isWhiteTurn) ||
              (!isWhitePiece && !isWhiteTurn)
            ) {
              setSelectedSquare(square);
              const moves = getLegalMoves(gameState, demoRules, square);
              const legalMoveSquares = moves.map(move => move.to);
              const captureMoveSquares = moves
                .filter(move => move.capturedPiece)
                .map(move => move.to);

              setLegalMoves(legalMoveSquares);
              setCaptureMoves(captureMoveSquares);

              // Show move visualizations with a small delay to ensure DOM is ready
              setTimeout(() => {
                moveVisualizationRef.current?.showLegalMoves(
                  legalMoveSquares,
                  captureMoveSquares
                );
              }, 100);

              setGameMessage(
                `Selected ${piece} on ${square}. ${moves.length} legal moves.`
              );
            } else {
              setSelectedSquare(null);
              setLegalMoves([]);
              setCaptureMoves([]);
              moveVisualizationRef.current?.clearHighlights();
              setGameMessage("It's not your turn!");
            }
          } else {
            setSelectedSquare(null);
            setLegalMoves([]);
            setCaptureMoves([]);
            moveVisualizationRef.current?.clearHighlights();
            setGameMessage('');
          }
        }
      }
    },
    [selectedSquare, legalMoves, gameState]
  );

  // Handle square hover
  const handleSquareHover = useCallback(() => {
    // Could add hover effects here
  }, []);

  // Reset game
  const resetGame = useCallback(() => {
    moveVisualizationRef.current?.cleanup();
    setGameState(createGameState());
    setSelectedSquare(null);
    setLegalMoves([]);
    setCaptureMoves([]);
    setGameMessage('');
  }, []);

  // Handle double tap (for mobile)
  const handleDoubleTap = useCallback(
    async (square: string) => {
      if (selectedSquare === square) {
        // Double tap on selected piece - confirm move to first legal move
        if (legalMoves.length > 0 && legalMoves[0]) {
          await handleSquareClick(legalMoves[0]);
        }
      }
    },
    [selectedSquare, legalMoves, handleSquareClick]
  );

  // Handle long press (for mobile context menu)
  const handleLongPress = useCallback(
    (square: string) => {
      const piece = getPieceAt(gameState.position, square);
      if (piece && piece !== '--') {
        setGameMessage(`Long press: ${piece} on ${square}`);
      }
    },
    [gameState.position]
  );

  return (
    <div className="chess-game-demo">
      <div className="game-controls mb-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="game-info">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Chess Game Demo
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {gameMessage ||
              `${gameState.position.currentTurn === 'white' ? 'White' : 'Black'} to move`}
          </p>
        </div>

        <div className="game-actions flex gap-2">
          <button
            onClick={resetGame}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors"
          >
            New Game
          </button>
        </div>
      </div>

      <div className="board-container flex justify-center">
        <BoardRenderer
          boardSize={{ rows: 8, cols: 8 }}
          position={positionToFlat(gameState.position)}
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

      <div className="game-stats mt-4 text-center">
        <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Move Count
            </p>
            <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {gameState.moveHistory.length}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">Captured</p>
            <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {gameState.capturedPieces.length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChessGameDemo;
