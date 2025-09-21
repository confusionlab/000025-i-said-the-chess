'use client';

import { useQuery } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import Library from '@/components/library';
import BoardDetails from '@/components/BoardDetails';
import BoardBuilder from '@/components/BoardBuilder';
import GameInterface from '@/components/GameInterface';

export default function BoardsPage() {
  const [selectedBoardId, setSelectedBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingBoardId, setEditingBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [playingBoardId, setPlayingBoardId] = useState<Id<'boards'> | null>(
    null
  );

  const boards = useQuery(api.boards.list);

  const handleCreateNew = () => {
    setEditingBoardId(null);
    setShowBuilder(true);
    setSelectedBoardId(null);
    setPlayingBoardId(null);
  };

  const handleEditBoard = (boardId: Id<'boards'>) => {
    setEditingBoardId(boardId);
    setShowBuilder(true);
    setSelectedBoardId(null);
    setPlayingBoardId(null);
  };

  const handleViewBoard = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
    setShowBuilder(false);
    setPlayingBoardId(null);
  };

  const handleCloseBuilder = () => {
    setShowBuilder(false);
    setEditingBoardId(null);
  };

  const handleCloseDetails = () => {
    setSelectedBoardId(null);
  };

  const handlePlayBoard = (boardId: Id<'boards'>) => {
    setPlayingBoardId(boardId);
    setSelectedBoardId(null);
    setShowBuilder(false);
  };

  const handleExitGame = () => {
    setPlayingBoardId(null);
  };

  if (showBuilder) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <main className="max-w-6xl mx-auto">
            <BoardBuilder
              boardId={editingBoardId}
              onClose={handleCloseBuilder}
              onSave={handleCloseBuilder}
            />
          </main>
        </div>
      </div>
    );
  }

  if (playingBoardId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <main className="max-w-6xl mx-auto">
            <GameInterface boardId={playingBoardId} onExit={handleExitGame} />
          </main>
        </div>
      </div>
    );
  }

  if (selectedBoardId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <main className="max-w-6xl mx-auto">
            <BoardDetails
              boardId={selectedBoardId}
              onClose={handleCloseDetails}
              onEdit={handleEditBoard}
              onPlay={handlePlayBoard}
            />
          </main>
        </div>
      </div>
    );
  }

  return (
    <Library
      title="Boards Library"
      actionLabel="Create New Board"
      type="boards"
      items={boards}
      onViewItem={handleViewBoard}
      onCreateNew={handleCreateNew}
    />
  );
}
