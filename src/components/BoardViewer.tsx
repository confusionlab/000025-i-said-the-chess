'use client';

import React from 'react';
import { Id } from '@/convex/_generated/dataModel';
import BoardNameDisplay from './shared/BoardNameDisplay';
import BoardSizeDisplay from './shared/BoardSizeDisplay';
import BoardRendererDisplay from './shared/BoardRendererDisplay';

interface BoardLayout {
  square: string;
  piece_type_id: Id<'piece_types'>;
  color: 'white' | 'black' | 'neutral';
  initial_status?: string;
}

interface BoardSize {
  rows: number;
  cols: number;
}

interface BoardType {
  _id: Id<'boards'>;
  name: string;
  size: BoardSize;
  layout: BoardLayout[];
}

interface BoardViewerProps {
  board: BoardType;
  className?: string;
}

const BoardViewer: React.FC<BoardViewerProps> = ({ board, className = '' }) => {
  return (
    <div className={className}>
      {/* Title and Size */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        <BoardNameDisplay name={board.name} />
        <BoardSizeDisplay size={board.size} />
      </div>

      {/* Board Preview - Full Screen */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full flex justify-center">
          <div className="w-fit">
            <BoardRendererDisplay
              boardSize={board.size}
              layout={board.layout}
              squareSize={80}
              enableAnimations={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BoardViewer;
