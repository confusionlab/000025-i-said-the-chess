'use client';

import React from 'react';

import { Id } from '@/convex/_generated/dataModel';

import PieceImage from './PieceImage';

interface PieceType {
  _id: Id<'piece_types'>;
  name: string;
  movement: {
    pattern: number[][];
    infiniteRays: boolean[]; // 8-element array for each direction: [up, down, left, right, up-left, up-right, down-left, down-right]
    canJump: boolean;
    firstMove?: number[][];
  };
  art_asset_id?: Id<'assets'>;
  effects?: Array<{
    id: string;
    name: string;
    trigger: {
      event: string;
      condition?: any;
    };
    commands: Array<{
      command: string;
      params?: any;
    }>;
    priority?: number;
  }>;
  is_king: boolean;
  is_object_piece: boolean;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

interface PieceCardProps {
  piece: PieceType;
  onView: () => void;
}

const PieceCard: React.FC<PieceCardProps> = ({ piece, onView }) => {
  return (
    <div onClick={onView} className="h-fit w-36 cursor-pointer p-3">
      {/* Piece Visual */}
      <PieceImage
        pieceTypeId={piece._id}
        color={piece.is_object_piece ? 'neutral' : 'white'}
      />

      {/* Piece Info */}
      <div className="mt-2 flex w-full flex-col items-center justify-center gap-1">
        <h3 className="text-md w-full truncate text-center font-medium text-gray-900">
          {piece.name}
        </h3>
        <div className="flex flex-wrap justify-center gap-1">
          {piece.is_king && (
            <span className="bg-paper-grey rounded-full px-3 py-1 text-xs text-gray-700">
              King
            </span>
          )}
          {piece.tags &&
            piece.tags.slice(0, 2).map((tag, index) => (
              <span
                key={index}
                className="bg-paper-grey rounded-full px-3 py-1 text-xs text-gray-700"
              >
                {tag}
              </span>
            ))}
          {piece.tags && piece.tags.length > 2 && (
            <span className="bg-paper-grey rounded-full px-3 py-1 text-xs text-gray-700">
              +{piece.tags.length - 2}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default PieceCard;
