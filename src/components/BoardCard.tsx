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
      className="bg-white rounded-lg border border-gray-200 transition-colors cursor-pointer group p-4 w-48 h-60"
    >
      {/* Board Visual */}
      <div className="w-full aspect-square bg-gray-50 rounded-lg flex items-center justify-center mb-2 transition-colors overflow-hidden">
        <div className="scale-[0.3] origin-center">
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
      <div className="flex flex-col items-center justify-center gap-1 w-full">
        <h3 className="font-medium text-gray-900 truncate text-sm w-full text-center">
          {board.name}
        </h3>
      </div>
    </div>
  );
};

export default BoardCard;
