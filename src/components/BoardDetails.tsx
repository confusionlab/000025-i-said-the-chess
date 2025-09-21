'use client';

import { useQuery, useMutation } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import BoardRenderer from './BoardRenderer';
import PieceImage from './PieceImage';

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

  const getBoardStats = () => {
    const whitePieces = board.layout.filter(piece => piece.color === 'white');
    const blackPieces = board.layout.filter(piece => piece.color === 'black');

    const pieceCounts = board.layout.reduce(
      (acc, piece) => {
        const pieceType = pieces?.find(p => p._id === piece.piece_type_id);
        const pieceName = pieceType?.name || 'Unknown';
        acc[pieceName] = (acc[pieceName] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const kings = board.layout.filter(piece => {
      const pieceType = pieces?.find(p => p._id === piece.piece_type_id);
      return pieceType?.is_king;
    });

    return {
      totalPieces: board.layout.length,
      whitePieces: whitePieces.length,
      blackPieces: blackPieces.length,
      pieceCounts,
      kings: kings.length,
      hasValidKings: kings.length === 2,
    };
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

  const renderPieceList = () => {
    if (!pieces) return null;

    const pieceGroups = board.layout.reduce(
      (groups, piece) => {
        const pieceType = pieces.find(p => p._id === piece.piece_type_id);
        const pieceName = pieceType?.name || 'Unknown';
        const key = `${piece.color}-${pieceName}`;

        if (!groups[key]) {
          groups[key] = {
            pieceType,
            color: piece.color,
            count: 0,
            squares: [],
          };
        }

        groups[key].count++;
        groups[key].squares.push(piece.square);

        return groups;
      },
      {} as Record<string, any>
    );

    return (
      <div className="space-y-4">
        {Object.entries(pieceGroups).map(([key, group]) => (
          <div
            key={key}
            className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white dark:bg-gray-600 rounded flex items-center justify-center">
                <PieceImage
                  pieceTypeId={group.pieceType._id}
                  color={group.color}
                  size="small"
                />
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-100">
                  {group.color} {group.pieceType.name}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {group.count} piece{group.count !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {group.squares.join(', ')}
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const stats = getBoardStats();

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
            {board.name}
          </h2>
          <div className="flex items-center gap-2">
            <span className="bg-stone-100 dark:bg-stone-900 text-stone-800 dark:text-stone-200 px-3 py-1 rounded-full text-sm font-medium">
              {board.size.rows}×{board.size.cols}
            </span>
            {stats.hasValidKings && (
              <span className="bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-3 py-1 rounded-full text-sm font-medium">
                Valid Setup
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleDelete}
            className="bg-red-100 dark:bg-red-900 hover:bg-red-200 dark:hover:bg-red-800 text-red-700 dark:text-red-300 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Delete
          </button>
          <button
            onClick={() => onEdit(boardId)}
            className="bg-stone-600 hover:bg-stone-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Edit Board
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Visual Preview */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Board Preview
            </h3>
            <div className="w-full bg-gray-50 dark:bg-gray-700 rounded-lg p-4 flex items-center justify-center">
              {renderBoardPreview()}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 text-center">
              {board.size.rows}×{board.size.cols} board with {stats.totalPieces}{' '}
              pieces
            </p>
          </div>

          {/* Board Statistics */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Board Statistics
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stats.totalPieces}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Total Pieces
                </div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stats.kings}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Kings
                </div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {stats.whitePieces}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  White Pieces
                </div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                  {stats.blackPieces}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Black Pieces
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Properties */}
        <div className="space-y-6">
          {/* Board Information */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Board Information
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Name:</span>
                <span className="text-gray-900 dark:text-gray-100 font-medium">
                  {board.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Size:</span>
                <span className="text-gray-900 dark:text-gray-100 font-medium">
                  {board.size.rows} × {board.size.cols}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">
                  Total Squares:
                </span>
                <span className="text-gray-900 dark:text-gray-100 font-medium">
                  {board.size.rows * board.size.cols}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">
                  Occupied Squares:
                </span>
                <span className="text-gray-900 dark:text-gray-100 font-medium">
                  {stats.totalPieces}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">
                  Empty Squares:
                </span>
                <span className="text-gray-900 dark:text-gray-100 font-medium">
                  {board.size.rows * board.size.cols - stats.totalPieces}
                </span>
              </div>
            </div>
          </div>

          {/* Piece Composition */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Piece Composition
            </h3>
            <div className="space-y-2">
              {Object.entries(stats.pieceCounts).map(([pieceName, count]) => (
                <div
                  key={pieceName}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-stone-500 rounded-full"></div>
                    <span className="text-gray-700 dark:text-gray-300">
                      {pieceName}
                    </span>
                  </div>
                  <span className="text-gray-900 dark:text-gray-100 font-medium">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Validation Status */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Validation Status
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div
                  className={`w-2 h-2 rounded-full ${stats.hasValidKings ? 'bg-green-500' : 'bg-red-500'}`}
                ></div>
                <span className="text-gray-700 dark:text-gray-300">
                  {stats.hasValidKings
                    ? 'Valid king setup'
                    : 'Invalid king setup'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div
                  className={`w-2 h-2 rounded-full ${stats.totalPieces > 0 ? 'bg-green-500' : 'bg-yellow-500'}`}
                ></div>
                <span className="text-gray-700 dark:text-gray-300">
                  {stats.totalPieces > 0 ? 'Has pieces' : 'Empty board'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div
                  className={`w-2 h-2 rounded-full ${stats.whitePieces === stats.blackPieces ? 'bg-green-500' : 'bg-yellow-500'}`}
                ></div>
                <span className="text-gray-700 dark:text-gray-300">
                  {stats.whitePieces === stats.blackPieces
                    ? 'Balanced sides'
                    : 'Unbalanced sides'}
                </span>
              </div>
            </div>
          </div>

          {/* Metadata */}
          {board.metadata && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
                Additional Information
              </h3>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <pre className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                  {JSON.stringify(board.metadata, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Piece List */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
          Piece Layout
        </h3>
        {renderPieceList()}
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onClose}
          className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
        >
          Back to Boards Library
        </button>
        <div className="flex gap-3">
          <button
            onClick={handleDelete}
            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Delete Board
          </button>
          <button
            onClick={() => onEdit(boardId)}
            className="bg-stone-600 hover:bg-stone-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Edit Board
          </button>
        </div>
      </div>
    </div>
  );
};

export default BoardDetails;
