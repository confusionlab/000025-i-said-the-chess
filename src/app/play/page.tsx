'use client';

import React, { useState } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import BoardSelector from '@/components/BoardSelector';
import GameInterface from '@/components/GameInterface';
import { useGameStore } from '@/store/useGameStore';

export default function PlayPage() {
  const [selectedBoardId, setSelectedBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [showBoardSelector, setShowBoardSelector] = useState(true);
  const { resetGame } = useGameStore();

  const handleBoardSelected = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
    setShowBoardSelector(false);
  };

  const handleExitGame = () => {
    // Reset the game store to clear any previous game state
    resetGame();
    setSelectedBoardId(null);
    setShowBoardSelector(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-amber-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8 text-center">
          <h1 className="mb-4 text-4xl font-bold text-amber-800 dark:text-amber-200">
            Play Chess
          </h1>
          <p className="text-lg text-amber-700 dark:text-amber-300">
            Choose a board configuration and start your game
          </p>
        </header>

        <main className="mx-auto max-w-6xl">
          <div className="rounded-xl bg-white p-8 shadow-lg dark:bg-gray-800">
            {showBoardSelector ? (
              <BoardSelector
                onBoardSelected={handleBoardSelected}
                onCancel={() => window.history.back()}
              />
            ) : selectedBoardId ? (
              <GameInterface
                boardId={selectedBoardId}
                onExit={handleExitGame}
              />
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
