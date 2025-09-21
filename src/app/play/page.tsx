'use client';

import React, { useState } from 'react';

import BoardSelector from '@/components/BoardSelector';
import GameInterface from '@/components/GameInterface';
import BackButton from '@/components/BackButton';
import { Id } from '@/convex/_generated/dataModel';
import { Card, CardContent } from '@/components/ui/card';

export default function PlayPage() {
  const [selectedBoardId, setSelectedBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [showBoardSelector, setShowBoardSelector] = useState(true);

  const handleBoardSelected = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
    setShowBoardSelector(false);
  };

  const handleExitGame = () => {
    setSelectedBoardId(null);
    setShowBoardSelector(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <BackButton />
        </div>
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-800 dark:text-amber-200 mb-4">
            Play Chess
          </h1>
          <p className="text-lg text-amber-700 dark:text-amber-300">
            Choose a board configuration and start your game
          </p>
        </header>

        <main className="max-w-6xl mx-auto">
          <Card>
            <CardContent className="p-8">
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
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
