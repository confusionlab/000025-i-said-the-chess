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
  // Convert board layout to position format for BoardRenderer
  const position = React.useMemo(() => {
    const pos: Record<string, string> = {};
    board.layout.forEach(piece => {
      const colorPrefix =
        piece.color === 'white' ? 'w' : piece.color === 'black' ? 'b' : 'n';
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
    <div onClick={onView} className="group h-60 w-48 cursor-pointer p-4">
      {/* Board Visual */}
      <div className="mb-2 flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-gray-50 transition-colors">
        <div className="origin-center scale-[0.3]">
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
      <div className="flex w-full flex-col items-center justify-center gap-1">
        <h3 className="w-full truncate text-center text-sm font-medium text-gray-900">
          {board.name}
        </h3>
      </div>
    </div>
  );
};

export default BoardCard;
