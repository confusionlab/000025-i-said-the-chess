'use client';

import React from 'react';

import { Id } from '@/convex/_generated/dataModel';

import BoardRendererDisplay from './shared/BoardRendererDisplay';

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
    color: 'white' | 'black' | 'neutral';
    initial_status?: string;
  }>;
  metadata?: Record<string, unknown>;
}

interface BoardCardProps {
  board: BoardType;
  onView: () => void;
}

const BoardCard: React.FC<BoardCardProps> = ({ board, onView }) => {
  return (
    <div onClick={onView} className="group h-60 w-48 cursor-pointer p-4">
      {/* Board Visual */}
      <div className="mb-2 flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg transition-colors">
        <div className="h-full w-full">
          <BoardRendererDisplay
            boardSize={board.size}
            layout={board.layout}
            enableAnimations={false}
          />
        </div>
      </div>

      {/* Board Info */}
      <div className="flex w-full flex-col items-center justify-center gap-1">
        <h3 className="w-full truncate text-center text-sm font-medium text-gray-900">
          {board.name}
        </h3>
      </div>
    </div>
  );
};

export default BoardCard;
