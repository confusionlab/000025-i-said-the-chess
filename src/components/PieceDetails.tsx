'use client';

import { useQuery } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import PieceImage from './PieceImage';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
import PiecePropertySection from './PiecePropertySection';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';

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

  const renderMovementPattern = (pattern: number[][], title: string) => {
    return (
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-sm font-medium text-gray-700">{title}</h3>
        <div className="grid grid-cols-5 gap-1 w-24 h-24 bg-gray-100 p-2 rounded-lg">
          {pattern.map((row, rowIndex) =>
            row.map((cell, colIndex) => (
              <div
                key={`${rowIndex}-${colIndex}`}
                className={`w-4 h-4 rounded-sm border border-gray-300 ${
                  cell === 1 ? 'bg-stone-500' : 'bg-white'
                }`}
                title={cell === 1 ? 'Can move here' : 'Cannot move here'}
              />
            ))
          )}
        </div>
      </div>
    );
  };

  const renderMovementPatterns = () => {
    const { pattern, firstMove, captureMove } = piece.movement;

    // Create an all-off pattern (5x5 grid of zeros) for undefined patterns
    const allOffPattern = Array(5)
      .fill(null)
      .map(() => Array(5).fill(0));

    return (
      <div className="flex justify-center gap-8">
        {/* Main Movement Pattern */}
        {renderMovementPattern(pattern || allOffPattern, 'Main Movement')}

        {/* Special First Move Pattern */}
        {renderMovementPattern(
          firstMove || allOffPattern,
          'Special First Move'
        )}

        {/* Special Capture Move Pattern */}
        {renderMovementPattern(
          captureMove || allOffPattern,
          'Special Capture Move'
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
      {/* Title, Images*/}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        <h1 className="text-7xl font-bold">{piece.name}</h1>
        <div className="flex items-center justify-center gap-8">
          <PieceImage pieceTypeId={pieceId} color="white" />
          <PieceImage pieceTypeId={pieceId} color="black" />
        </div>
        <Button onClick={() => onEdit(pieceId)}>Edit Piece</Button>
      </div>
      {/* sections */}
      <PiecePropertySection
        sectionTitle="Movement"
        sectionCheckboxes={[
          <div key="can-jump" className="flex items-start gap-3">
            <Checkbox />
            <Label>Can Jump</Label>
          </div>,

          <div key="can-go-infinite" className="flex items-start gap-3">
            <Checkbox />
            <Label>Can Go Infinate</Label>
          </div>,
        ]}
        sectionContent={renderMovementPatterns()}
      />
    </div>
  );
};

export default PieceDetails;
