/**
 * Chess Game Demo - Demonstrates the BoardRenderer component
 * Shows a basic chess game with piece selection and legal move highlighting
 */

'use client';

import React, { useState, useCallback } from 'react';

import { createGameState, applyMove, getLegalMoves } from '@/lib/gameState';
import { GameState, Move } from '@/lib/gameState';

import BoardRenderer from './BoardRenderer';

const ChessGameDemo: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(() =>
    createGameState()
  );
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<string[]>([]);
  const [gameMessage, setGameMessage] = useState<string>('');

  // Handle square clicks
  const handleSquareClick = useCallback(
    (square: string) => {
      if (!selectedSquare) {
        // Select a piece
        const piece = gameState.position[square];
        if (piece && piece !== '--') {
          const isWhitePiece = piece === piece.toUpperCase();
          const isWhiteTurn = gameState.position.turn === 'white';

          if (
            (isWhitePiece && isWhiteTurn) ||
            (!isWhitePiece && !isWhiteTurn)
          ) {
            setSelectedSquare(square);
            const moves = getLegalMoves(gameState, square);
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
          setGameMessage('');
        }
      } else {
        // Try to make a move
        if (legalMoves.includes(square)) {
          try {
            const fromPiece = gameState.position[selectedSquare];
            const toPiece = gameState.position[square];
            if (!fromPiece) return;

            const move: Move = {
              from: selectedSquare,
              to: square,
              piece: fromPiece,
              capture: toPiece !== '--' ? toPiece : undefined,
              promotion: undefined,
              timestamp: Date.now(),
            };

            const newGameState = applyMove(gameState, move);
            setGameState(newGameState);
            setSelectedSquare(null);
            setLegalMoves([]);

            // Check for game end conditions
            if (newGameState.gameStatus === 'checkmate') {
              setGameMessage(
                `Checkmate! ${newGameState.position.turn === 'white' ? 'Black' : 'White'} wins!`
              );
            } else if (newGameState.gameStatus === 'stalemate') {
              setGameMessage('Stalemate! Game is a draw.');
            } else if (newGameState.gameStatus === 'draw') {
              setGameMessage('Draw!');
            } else {
              setGameMessage(
                `${newGameState.position.turn === 'white' ? 'White' : 'Black'} to move`
              );
            }
          } catch (error) {
            setGameMessage(
              `Invalid move: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
          }
        } else {
          // Select a different piece
          const piece = gameState.position[square];
          if (piece && piece !== '--') {
            const isWhitePiece = piece === piece.toUpperCase();
            const isWhiteTurn = gameState.position.turn === 'white';

            if (
              (isWhitePiece && isWhiteTurn) ||
              (!isWhitePiece && !isWhiteTurn)
            ) {
              setSelectedSquare(square);
              const moves = getLegalMoves(gameState, square);
              setLegalMoves(moves.map(move => move.to));
              setGameMessage(
                `Selected ${piece} on ${square}. ${moves.length} legal moves.`
              );
            } else {
              setSelectedSquare(null);
              setLegalMoves([]);
              setGameMessage("It's not your turn!");
            }
          } else {
            setSelectedSquare(null);
            setLegalMoves([]);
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
    setGameState(createGameState());
    setSelectedSquare(null);
    setLegalMoves([]);
    setGameMessage('');
  }, []);

  return (
    <div className="chess-game-demo">
      <div className="game-controls mb-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="game-info">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Chess Game Demo
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {gameMessage ||
              `${gameState.position.turn === 'white' ? 'White' : 'Black'} to move`}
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
          position={gameState.position}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          onSquareClick={handleSquareClick}
          onSquareHover={handleSquareHover}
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
