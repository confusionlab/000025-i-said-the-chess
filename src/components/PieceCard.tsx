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
  effect_triggers: string[];
  is_king: boolean;
  metadata?: Record<string, unknown>;
}

interface PieceCardProps {
  piece: PieceType;
  onView: () => void;
}

const PieceCard: React.FC<PieceCardProps> = ({ piece, onView }) => {
  return (
    <div onClick={onView} className="bg-white cursor-pointer p-2 w-24 h-32">
      {/* Piece Visual */}
      <div className="w-full aspect-square bg-gray-50 flex items-center justify-center mb-2 transition-colors overflow-hidden">
        <PieceImage pieceTypeId={piece._id} color="white" />
      </div>

      {/* Piece Info */}
      <div className="flex flex-col items-center justify-center gap-1 w-full">
        <h3 className="font-medium text-gray-900 truncate text-sm w-full text-center">
          {piece.name}
        </h3>
        {piece.is_king && (
          <span className="text-xs bg-stone-100 text-stone-800 px-2 py-0.5 rounded-full">
            King
          </span>
        )}
      </div>
    </div>
  );
};

export default PieceCard;
