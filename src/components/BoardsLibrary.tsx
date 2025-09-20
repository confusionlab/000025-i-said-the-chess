'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState } from 'react';

import BoardBuilder from './BoardBuilder';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface BoardsLibraryProps {
  className?: string;
}

interface BoardDetailsProps {
  boardId: Id<'boards'>;
  onClose: () => void;
  onEdit: (boardId: Id<'boards'>) => void;
}

const BoardDetails: React.FC<BoardDetailsProps> = ({
  boardId,
  onClose,
  onEdit,
}) => {
  const board = useQuery(api.boards.get, { id: boardId });
  const pieces = useQuery(api.pieces.list);
  const removeBoard = useMutation(api.boards.remove);

  if (!board) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-500">Loading board details...</div>
      </div>
    );
  }

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this board?')) {
      await removeBoard({ id: boardId });
      onClose();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Back to boards library"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
            Board Details
          </h2>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Close
          </button>
          <button
            onClick={() => onEdit(boardId)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Edit Board
          </button>
          <button
            onClick={handleDelete}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Board Info */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
              Board Information
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Name
                </label>
                <p className="text-gray-900 dark:text-gray-100">{board.name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Size
                </label>
                <p className="text-gray-900 dark:text-gray-100">
                  {board.size.rows} × {board.size.cols}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Pieces on Board
                </label>
                <p className="text-gray-900 dark:text-gray-100">
                  {board.layout.length}
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
              Board Preview
            </h3>
            <div className="w-64 h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
              <span className="text-gray-400">Board Preview</span>
            </div>
          </div>
        </div>
      </div>

      {/* Board Layout */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
          Board Layout
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {board.layout.map((piece, index) => {
            // Get piece symbol using actual piece data
            const getPieceSymbol = (
              pieceTypeId: string,
              color: 'white' | 'black'
            ) => {
              if (!pieces) return color === 'white' ? '♔' : '♚';

              const pieceType = pieces.find(p => p._id === pieceTypeId);
              if (!pieceType) return color === 'white' ? '♔' : '♚';

              const symbols: Record<string, { white: string; black: string }> =
                {
                  King: { white: '♔', black: '♚' },
                  Queen: { white: '♕', black: '♛' },
                  Rook: { white: '♖', black: '♜' },
                  Bishop: { white: '♗', black: '♝' },
                  Knight: { white: '♘', black: '♞' },
                  Pawn: { white: '♙', black: '♟' },
                };

              return (
                symbols[pieceType.name]?.[color] ||
                (color === 'white' ? '♔' : '♚')
              );
            };

            const pieceType = pieces?.find(p => p._id === piece.piece_type_id);
            const pieceName = pieceType?.name || 'Unknown';

            return (
              <div
                key={index}
                className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="w-8 h-8 bg-white dark:bg-gray-600 rounded flex items-center justify-center">
                  <span className="text-sm">
                    {getPieceSymbol(piece.piece_type_id, piece.color)}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {piece.square}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {piece.color} {pieceName}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const BoardsLibrary: React.FC<BoardsLibraryProps> = ({ className }) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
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
          {/* View Mode Toggle */}
          <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              List
            </button>
          </div>

          <button
            onClick={handleCreateNew}
            className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2 rounded-lg transition-colors font-medium"
          >
            Create New Board
          </button>
        </div>
      </div>

      {/* Boards Grid/List */}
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
            className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2 rounded-lg transition-colors font-medium"
          >
            Create Your First Board
          </button>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
              : 'space-y-4'
          }
        >
          {boards.map(board => (
            <div
              key={board._id}
              className={
                viewMode === 'grid'
                  ? 'bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow cursor-pointer'
                  : 'bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:shadow-lg transition-shadow cursor-pointer'
              }
              onClick={() => handleViewBoard(board._id)}
            >
              {viewMode === 'grid' ? (
                <div className="space-y-4">
                  {/* Board Preview */}
                  <div className="w-full h-32 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <span className="text-gray-400">
                      {board.size.rows}×{board.size.cols}
                    </span>
                  </div>

                  {/* Board Info */}
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-1">
                      {board.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {board.size.rows} × {board.size.cols} board
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {board.layout.length} pieces
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center space-x-4">
                  {/* Board Preview */}
                  <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-sm text-gray-400">
                      {board.size.rows}×{board.size.cols}
                    </span>
                  </div>

                  {/* Board Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate">
                      {board.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {board.size.rows} × {board.size.cols} board •{' '}
                      {board.layout.length} pieces
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        handleEditBoard(board._id);
                      }}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                      title="Edit board"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BoardsLibrary;
