'use client';

import { useQuery } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import PieceImage from './PieceImage';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';

interface PieceDetailsProps {
  pieceId: Id<'piece_types'>;
  onClose: () => void;
  onEdit: (pieceId: Id<'piece_types'>) => void;
}

const PieceDetails: React.FC<PieceDetailsProps> = ({
  pieceId,
  onClose,
  onEdit,
}) => {
  const piece = useQuery(api.pieces.get, { id: pieceId });

  if (!piece) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-stone-600"></div>
      </div>
    );
  }

  const getMovementSummary = () => {
    const { pattern, infiniteRays, canJump, firstMove } = piece.movement;
    const features = [];

    if (pattern.some(row => row.some(cell => cell === 1))) {
      features.push('5x5 movement pattern');
    }
    if (infiniteRays) {
      features.push('infinite rays');
    }
    if (canJump) {
      features.push('can jump over pieces');
    }
    if (firstMove) {
      features.push('special first move');
    }

    return features;
  };

  const renderMovementPattern = () => {
    const { pattern } = piece.movement;

    return (
      <div className="grid grid-cols-5 gap-1 w-32 h-32 bg-gray-100 p-2 rounded-lg">
        {pattern.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`w-5 h-5 rounded-sm border border-gray-300 ${
                cell === 1 ? 'bg-stone-500' : 'bg-white'
              }`}
              title={cell === 1 ? 'Can move here' : 'Cannot move here'}
            />
          ))
        )}
      </div>
    );
  };

  return (
    <div className="">
      <NavHeader
        leftButton={
          <button
            onClick={onClose}
            className="p-2 rounded-lg transition-colors"
            title="Back to pieces library"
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
        }
        rightButton={
          <Button onClick={() => onEdit(pieceId)} variant="link">
            Edit Piece
          </Button>
        }
      />
    </div>
  );
};

export default PieceDetails;
