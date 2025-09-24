'use client';

import { useQuery } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import BoardDetails from './BoardDetails';

interface BoardsLibraryProps {
  className?: string;
  onPlay?: (boardId: Id<'boards'>) => void;
}

const BoardsLibrary: React.FC<BoardsLibraryProps> = ({ className, onPlay }) => {
  const [selectedBoardId, setSelectedBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingBoardId, setEditingBoardId] = useState<Id<'boards'> | null>(
    null
  );

  const boards = useQuery(api.boards.list);

  const handleCreateNew = () => {
    setEditingBoardId(null);
    setIsEditMode(true);
    setSelectedBoardId(null);
  };

  const handleEditBoard = (boardId: Id<'boards'>) => {
    setEditingBoardId(boardId);
    setIsEditMode(true);
    setSelectedBoardId(null);
  };

  const handleViewBoard = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
    setIsEditMode(false);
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

  if (isEditMode) {
    return (
      <div className={className}>
        <BoardDetails
          boardId={editingBoardId}
          onClose={handleCloseEdit}
          onEdit={handleEditBoard}
          onPlay={onPlay}
          onSave={handleSave}
          isEditMode={true}
        />
      </div>
    );
  }

  if (selectedBoardId) {
    return (
      <div className={className}>
        <BoardDetails
          boardId={selectedBoardId}
          onClose={handleCloseDetails}
          onEdit={handleEditBoard}
          onPlay={onPlay}
          isEditMode={false}
        />
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">Your Boards</h2>
          <p className="mt-1 text-gray-600">
            {boards ? `${boards.length} boards` : 'Loading...'}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleCreateNew}
            className="rounded-lg bg-stone-600 px-6 py-2 font-medium text-white transition-colors"
          >
            Create New Board
          </button>
        </div>
      </div>

      {/* Boards Grid */}
      {!boards ? (
        <div className="py-12 text-center">
          <div className="text-gray-500">Loading boards...</div>
        </div>
      ) : boards.length === 0 ? (
        <div className="py-12 text-center">
          <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gray-100">
            <svg
              className="h-8 w-8 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
          </div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">
            No boards yet
          </h3>
          <p className="mb-6 text-gray-600">
            Create your first custom chess board to get started.
          </p>
          <button
            onClick={handleCreateNew}
            className="rounded-lg bg-stone-600 px-6 py-2 font-medium text-white transition-colors"
          >
            Create Your First Board
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {boards.map(board => (
            <div
              key={board._id}
              className="cursor-pointer rounded-lg border border-gray-200 bg-white p-6 transition-shadow"
              onClick={() => handleViewBoard(board._id)}
            >
              <div className="space-y-4">
                {/* Board Preview */}
                <div className="flex h-32 w-full items-center justify-center rounded-lg bg-gray-100">
                  <span className="text-gray-400">
                    {board.size.rows}×{board.size.cols}
                  </span>
                </div>

                {/* Board Info */}
                <div>
                  <h3 className="font-medium text-gray-900">{board.name}</h3>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BoardsLibrary;
