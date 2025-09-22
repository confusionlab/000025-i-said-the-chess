'use client';

import { useQuery } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import BoardDetails from '@/components/BoardDetails';
import Library from '@/components/library';
import GameInterface from '@/components/GameInterface';

export default function BoardsPage() {
  const [selectedBoardId, setSelectedBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [isCreating, setIsCreating] = useState(false);
  const [playingBoardId, setPlayingBoardId] = useState<Id<'boards'> | null>(
    null
  );

  const boards = useQuery(api.boards.list);

  const handleCreateNew = () => {
    setSelectedBoardId(null);
    setIsCreating(true);
  };

  const handleEditBoard = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
    setIsCreating(false);
  };

  const handleViewBoard = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
    setIsCreating(false);
  };

  const handleCloseDetails = () => {
    setSelectedBoardId(null);
    setIsCreating(false);
  };

  const handlePlayBoard = (boardId: Id<'boards'>) => {
    setPlayingBoardId(boardId);
    setSelectedBoardId(null);
    setIsCreating(false);
  };

  const handleExitGame = () => {
    setPlayingBoardId(null);
  };

  if (playingBoardId) {
    return <GameInterface boardId={playingBoardId} onExit={handleExitGame} />;
  }

  if (isCreating || selectedBoardId) {
    return (
      <BoardDetails
        boardId={selectedBoardId}
        onClose={handleCloseDetails}
        onEdit={handleEditBoard}
        onPlay={handlePlayBoard}
        onSave={isCreating ? handleCloseDetails : undefined}
        isEditMode={isCreating}
      />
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
