'use client';

import { useQuery } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import BoardBuilder from './BoardBuilder';
import BoardDetails from './BoardDetails';

interface BoardsLibraryProps {
  className?: string;
}

const BoardsLibrary: React.FC<BoardsLibraryProps> = ({ className }) => {
  const [selectedBoardId, setSelectedBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingBoardId, setEditingBoardId] = useState<Id<'boards'> | null>(
    null
  );

  const boards = useQuery(api.boards.list);

  const handleCreateNew = () => {
    setEditingBoardId(null);
    setShowBuilder(true);
    setSelectedBoardId(null);
  };

  const handleEditBoard = (boardId: Id<'boards'>) => {
    setEditingBoardId(boardId);
    setShowBuilder(true);
    setSelectedBoardId(null);
  };

  const handleViewBoard = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
    setShowBuilder(false);
  };

  const handleCloseBuilder = () => {
    setShowBuilder(false);
    setEditingBoardId(null);
  };

  const handleCloseDetails = () => {
    setSelectedBoardId(null);
  };

  if (showBuilder) {
    return (
      <div className={className}>
        <BoardBuilder
          boardId={editingBoardId}
          onClose={handleCloseBuilder}
          onSave={handleCloseBuilder}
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
        />
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
            Your Boards
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {boards ? `${boards.length} boards` : 'Loading...'}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleCreateNew}
            className="bg-stone-600 hover:bg-stone-700 text-white px-6 py-2 rounded-lg transition-colors font-medium"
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
          <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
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
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No boards yet
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Create your first custom chess board to get started.
          </p>
          <button
            onClick={handleCreateNew}
            className="bg-stone-600 hover:bg-stone-700 text-white px-6 py-2 rounded-lg transition-colors font-medium"
          >
            Create Your First Board
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {boards.map(board => (
            <div
              key={board._id}
              className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => handleViewBoard(board._id)}
            >
              <div className="space-y-4">
                {/* Board Preview */}
                <div className="w-full h-32 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                  <span className="text-gray-400">
                    {board.size.rows}×{board.size.cols}
                  </span>
                </div>

                {/* Board Info */}
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-gray-100">
                    {board.name}
                  </h3>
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
