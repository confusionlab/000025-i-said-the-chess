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
    <div
      onClick={onView}
      className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-600 transition-colors cursor-pointer group p-4"
    >
      {/* Piece Visual */}
      <div className="w-full h-24 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center mb-3 group-hover:bg-gray-100 dark:group-hover:bg-gray-600 transition-colors">
        <PieceImage pieceTypeId={piece._id} color="white" size="large" />
      </div>

      {/* Piece Info */}
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate">
          {piece.name}
        </h3>
        {piece.is_king && (
          <span className="text-xs bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-2 py-1 rounded-full">
            King
          </span>
        )}
      </div>
    </div>
  );
};

export default PieceCard;
