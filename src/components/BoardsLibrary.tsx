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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">Your Boards</h2>
          <p className="text-gray-600 mt-1">
            {boards ? `${boards.length} boards` : 'Loading...'}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleCreateNew}
            className="bg-stone-600 text-white px-6 py-2 rounded-lg transition-colors font-medium"
          >
            Create New Board
          </button>
        </div>
      </div>

      {/* Boards Grid */}
      {!boards ? (
        <div className="text-center py-12">
          <div className="text-gray-500">Loading boards...</div>
        </div>
      ) : boards.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-gray-400"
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
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No boards yet
          </h3>
          <p className="text-gray-600 mb-6">
            Create your first custom chess board to get started.
          </p>
          <button
            onClick={handleCreateNew}
            className="bg-stone-600 text-white px-6 py-2 rounded-lg transition-colors font-medium"
          >
            Create Your First Board
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {boards.map(board => (
            <div
              key={board._id}
              className="bg-white rounded-lg border border-gray-200 p-6 transition-shadow cursor-pointer"
              onClick={() => handleViewBoard(board._id)}
            >
              <div className="space-y-4">
                {/* Board Preview */}
                <div className="w-full h-32 bg-gray-100 rounded-lg flex items-center justify-center">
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
