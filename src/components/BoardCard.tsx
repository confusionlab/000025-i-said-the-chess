'use client';

import React from 'react';

import { Id } from '@/convex/_generated/dataModel';

import BoardRenderer from './BoardRenderer';

interface BoardType {
  _id: Id<'boards'>;
  name: string;
  size: {
    rows: number;
    cols: number;
  };
  layout: Array<{
    square: string;
    piece_type_id: Id<'piece_types'>;
    color: 'white' | 'black';
    initial_status?: string;
  }>;
  metadata?: Record<string, unknown>;
}

interface BoardCardProps {
  board: BoardType;
  onView: () => void;
}

const BoardCard: React.FC<BoardCardProps> = ({ board, onView }) => {
  // Convert board layout to position format for BoardRenderer
  const position = React.useMemo(() => {
    const pos: Record<string, string> = {};
    board.layout.forEach(piece => {
      const colorPrefix = piece.color === 'white' ? 'w' : 'b';
      pos[piece.square] = `${colorPrefix}:${piece.piece_type_id}`;
    });
    return pos;
  }, [board.layout]);

  // Create square to piece type ID mapping
  const squareToPieceTypeId = React.useMemo(() => {
    const map = new Map<string, Id<'piece_types'>>();
    board.layout.forEach(piece => {
      map.set(piece.square, piece.piece_type_id);
    });
    return map;
  }, [board.layout]);

  return (
    <div
      onClick={onView}
      className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-stone-300 dark:hover:border-stone-600 transition-colors cursor-pointer group p-4"
    >
      {/* Board Visual */}
      <div className="w-full h-24 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center mb-3 group-hover:bg-gray-100 dark:group-hover:bg-gray-600 transition-colors overflow-hidden">
        <div className="scale-[0.25] origin-center">
          <BoardRenderer
            boardSize={board.size}
            position={position}
            squareToPieceTypeId={squareToPieceTypeId}
            squareSize={60}
            enableAnimations={false}
          />
        </div>
      </div>

      {/* Board Info */}
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate">
          {board.name}
        </h3>
        <span className="text-xs bg-stone-100 dark:bg-stone-900 text-stone-800 dark:text-stone-200 px-2 py-1 rounded-full">
          {board.size.rows}×{board.size.cols}
        </span>
      </div>

      {/* Additional Info */}
      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        {board.layout.length} pieces
      </div>
    </div>
  );
};

export default BoardCard;
