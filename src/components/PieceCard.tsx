'use client';

import React from 'react';

import { Id } from '@/convex/_generated/dataModel';

interface PieceType {
  _id: Id<'piece_types'>;
  name: string;
  movement: {
    pattern: number[][];
    infiniteRays: boolean;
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
  viewMode: 'list' | 'grid';
  onView: () => void;
  onEdit: () => void;
}

const PieceCard: React.FC<PieceCardProps> = ({
  piece,
  viewMode,
  onView,
  onEdit,
}) => {
  const isGrid = viewMode === 'grid';

  const getMovementSummary = () => {
    const { pattern, infiniteRays, canJump, firstMove } = piece.movement;
    const patterns = [];

    if (pattern.some(row => row.some(cell => cell === 1))) {
      patterns.push('5x5 pattern');
    }
    if (infiniteRays) {
      patterns.push('infinite rays');
    }
    if (canJump) {
      patterns.push('jump');
    }
    if (firstMove) {
      patterns.push('first-move');
    }

    return patterns.join(', ') || 'no movement';
  };

  const getEffectSummary = () => {
    if (piece.effect_triggers.length === 0) return 'no effects';
    return `${piece.effect_triggers.length} effect${piece.effect_triggers.length > 1 ? 's' : ''}`;
  };

  if (isGrid) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-600 transition-colors cursor-pointer group">
        <div onClick={onView} className="p-4">
          {/* Piece Visual */}
          <div className="w-full h-24 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center mb-3 group-hover:bg-gray-100 dark:group-hover:bg-gray-600 transition-colors">
            {piece.art_asset_id ? (
              <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                <span className="text-2xl">🎨</span>
              </div>
            ) : (
              <span className="text-4xl">{piece.is_king ? '♔' : '♟️'}</span>
            )}
          </div>

          {/* Piece Info */}
          <div className="space-y-2">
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

            <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
              {getMovementSummary()}
            </p>

            <p className="text-xs text-gray-500 dark:text-gray-500">
              {getEffectSummary()}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="px-4 pb-4 flex gap-2">
          <button
            onClick={e => {
              e.stopPropagation();
              onView();
            }}
            className="flex-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-3 py-2 rounded-md text-sm font-medium transition-colors"
          >
            View
          </button>
          <button
            onClick={e => {
              e.stopPropagation();
              onEdit();
            }}
            className="flex-1 bg-amber-100 dark:bg-amber-900 hover:bg-amber-200 dark:hover:bg-amber-800 text-amber-800 dark:text-amber-200 px-3 py-2 rounded-md text-sm font-medium transition-colors"
          >
            Edit
          </button>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-600 transition-colors">
      <div
        onClick={onView}
        className="p-4 flex items-center gap-4 cursor-pointer group"
      >
        {/* Piece Visual */}
        <div className="w-16 h-16 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center group-hover:bg-gray-100 dark:group-hover:bg-gray-600 transition-colors flex-shrink-0">
          {piece.art_asset_id ? (
            <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
              <span className="text-lg">🎨</span>
            </div>
          ) : (
            <span className="text-2xl">{piece.is_king ? '♔' : '♟️'}</span>
          )}
        </div>

        {/* Piece Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate">
              {piece.name}
            </h3>
            {piece.is_king && (
              <span className="text-xs bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-2 py-1 rounded-full">
                King
              </span>
            )}
          </div>

          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
            {getMovementSummary()}
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-500">
            {getEffectSummary()}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={e => {
              e.stopPropagation();
              onView();
            }}
            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-3 py-2 rounded-md text-sm font-medium transition-colors"
          >
            View
          </button>
          <button
            onClick={e => {
              e.stopPropagation();
              onEdit();
            }}
            className="bg-amber-100 dark:bg-amber-900 hover:bg-amber-200 dark:hover:bg-amber-800 text-amber-800 dark:text-amber-200 px-3 py-2 rounded-md text-sm font-medium transition-colors"
          >
            Edit
          </button>
        </div>
      </div>
    </div>
  );
};

export default PieceCard;
