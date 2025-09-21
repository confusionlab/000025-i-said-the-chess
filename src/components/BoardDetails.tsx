'use client';

import { useQuery, useMutation } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import BoardRenderer from './BoardRenderer';

interface BoardDetailsProps {
  boardId: Id<'boards'>;
  onClose: () => void;
  onEdit: (boardId: Id<'boards'>) => void;
  onPlay?: (boardId: Id<'boards'>) => void;
}

const BoardDetails: React.FC<BoardDetailsProps> = ({
  boardId,
  onClose,
  onEdit,
  onPlay,
}) => {
  const board = useQuery(api.boards.get, { id: boardId });
  const removeBoard = useMutation(api.boards.remove);
  const duplicateBoard = useMutation(api.boards.duplicate);

  if (!board) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-stone-600"></div>
      </div>
    );
  }

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this board?')) {
      await removeBoard({ id: boardId });
      onClose();
    }
  };

  const handleDuplicate = async () => {
    try {
      await duplicateBoard({ id: boardId });
      // Optionally show a success message or close the details view
      // For now, we'll just show an alert
      alert('Board duplicated successfully!');
    } catch (error) {
      console.error('Failed to duplicate board:', error);
      alert('Failed to duplicate board. Please try again.');
    }
  };

  const renderBoardPreview = () => {
    // Convert board layout to position format for BoardRenderer
    const position: Record<string, string> = {};
    const squareToPieceTypeId = new Map<string, Id<'piece_types'>>();

    board.layout.forEach(piece => {
      const colorPrefix = piece.color === 'white' ? 'w' : 'b';
      position[piece.square] = `${colorPrefix}:${piece.piece_type_id}`;
      squareToPieceTypeId.set(piece.square, piece.piece_type_id);
    });

    return (
      <div className="w-full max-w-md mx-auto">
        <BoardRenderer
          boardSize={board.size}
          position={position}
          squareToPieceTypeId={squareToPieceTypeId}
          squareSize={40}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 rounded-lg transition-colors"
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
          <h2 className="text-2xl font-semibold text-gray-800">{board.name}</h2>
          <div className="flex items-center gap-2">
            <span className="bg-stone-100 text-stone-800 px-3 py-1 rounded-full text-sm font-medium">
              {board.size.rows}×{board.size.cols}
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          {onPlay && (
            <button
              onClick={() => onPlay(boardId)}
              className="bg-green-600 text-white px-4 py-2 rounded-lg transition-colors font-medium"
            >
              Play
            </button>
          )}
          <button
            onClick={handleDuplicate}
            className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Duplicate
          </button>
          <button
            onClick={handleDelete}
            className="bg-red-100 text-red-700 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Delete
          </button>
          <button
            onClick={() => onEdit(boardId)}
            className="bg-stone-600 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Edit Board
          </button>
        </div>
      </div>

      {/* Board Preview */}
      <div className="flex justify-center">
        <div className="w-full max-w-md bg-gray-50 rounded-lg p-4 flex items-center justify-center">
          {renderBoardPreview()}
        </div>
      </div>
    </div>
  );
};

export default BoardDetails;
