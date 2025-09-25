'use client';

import React from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
import BoardNameDisplay from './shared/BoardNameDisplay';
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
            <svg
              className="h-5 w-5"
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
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </Button>
            <Button onClick={onDelete} variant="link" title="Delete board">
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </Button>
            <Button
              onClick={onEdit}
              variant="link"
              className="text-gray-600 hover:text-gray-700"
              title="Edit board"
            >
              <svg
                className="h-4 w-4"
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
