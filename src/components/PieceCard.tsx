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
  tags?: string[];
  metadata?: Record<string, unknown>;
}

interface PieceCardProps {
  piece: PieceType;
  onView: () => void;
}

const PieceCard: React.FC<PieceCardProps> = ({ piece, onView }) => {
  return (
    <div onClick={onView} className="cursor-pointer p-3 w-36 h-fit">
      {/* Piece Visual */}
      <PieceImage pieceTypeId={piece._id} color="white" />

      {/* Piece Info */}
      <div className="flex flex-col items-center justify-center gap-1 w-full mt-2">
        <h3 className="font-medium text-gray-900 truncate text-base w-full text-center">
          {piece.name}
        </h3>
        <div className="flex flex-wrap gap-1 justify-center">
          {piece.is_king && (
            <span className="text-xs bg-stone-100 text-stone-800 px-2 py-0.5 rounded-full">
              King
            </span>
          )}
          {piece.tags &&
            piece.tags.slice(0, 2).map((tag, index) => (
              <span
                key={index}
                className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full"
              >
                {tag}
              </span>
            ))}
          {piece.tags && piece.tags.length > 2 && (
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
              +{piece.tags.length - 2}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default PieceCard;
