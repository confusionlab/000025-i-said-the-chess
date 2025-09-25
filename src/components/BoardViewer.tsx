'use client';

import React from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
import BoardNameDisplay from './shared/BoardNameDisplay';
import BoardRendererDisplay from './shared/BoardRendererDisplay';
import Icon from './Icon';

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
  availablePieces?: any[];
  onPlay?: (boardId: Id<'boards'>) => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onClose?: () => void;
  className?: string;
}

const BoardViewer: React.FC<BoardViewerProps> = ({
  board,
  availablePieces = [],
  onPlay,
  onEdit,
  onDuplicate,
  onDelete,
  onClose,
  className = '',
}) => {
  return (
    <div className={className}>
      <NavHeader
        leftButton={
          <button
            onClick={onClose}
            className="rounded-lg p-2 transition-colors"
            title="Back to boards library"
          >
            <Icon name="back" alt="Back" />
          </button>
        }
        rightButton={
          <div className="flex items-center">
            {onPlay && board._id && (
              <Button onClick={() => onPlay(board._id)} variant="link">
                Play
              </Button>
            )}
            <Button
              onClick={onDuplicate}
              variant="link"
              title="Duplicate board"
            >
              <Icon name="duplicate" alt="Duplicate" />
            </Button>
            <Button onClick={onDelete} variant="link" title="Delete board">
              <Icon name="trash" alt="Delete" />
            </Button>
            <Button
              onClick={onEdit}
              variant="link"
              className="text-gray-600 hover:text-gray-700"
              title="Edit board"
            >
              <Icon name="edit" alt="Edit" />
            </Button>
          </div>
        }
      />

      {/* Title */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        <BoardNameDisplay name={board.name} />
      </div>

      {/* Board Preview - Full Screen */}
      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="flex w-full justify-center">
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
