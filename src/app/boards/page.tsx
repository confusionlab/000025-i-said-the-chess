'use client';

import { useQuery } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import Library from '@/components/library';
import BoardDetails from '@/components/BoardDetails';
import GameInterface from '@/components/GameInterface';

export default function BoardsPage() {
  const [selectedBoardId, setSelectedBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingBoardId, setEditingBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [playingBoardId, setPlayingBoardId] = useState<Id<'boards'> | null>(
    null
  );

  const boards = useQuery(api.boards.list);

  const handleCreateNew = () => {
    setEditingBoardId(null);
    setIsEditMode(true);
    setSelectedBoardId(null);
    setPlayingBoardId(null);
  };

  const handleEditBoard = (boardId: Id<'boards'>) => {
    setEditingBoardId(boardId);
    setIsEditMode(true);
    setSelectedBoardId(null);
    setPlayingBoardId(null);
  };

  const handleViewBoard = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
    setIsEditMode(false);
    setPlayingBoardId(null);
  };

  const handleCloseEdit = () => {
    setIsEditMode(false);
    setEditingBoardId(null);
  };

  const handleSave = () => {
    setIsEditMode(false);
    setEditingBoardId(null);
    setSelectedBoardId(null);
  };

  const handleCloseDetails = () => {
    setSelectedBoardId(null);
  };

  const handlePlayBoard = (boardId: Id<'boards'>) => {
    setPlayingBoardId(boardId);
    setSelectedBoardId(null);
    setIsEditMode(false);
  };

  const handleExitGame = () => {
    setPlayingBoardId(null);
  };

  if (isEditMode) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <main className="max-w-6xl mx-auto">
            <BoardDetails
              boardId={editingBoardId}
              onClose={handleCloseEdit}
              onEdit={handleEditBoard}
              onPlay={handlePlayBoard}
              onSave={handleSave}
              isEditMode={true}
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
              isEditMode={false}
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
