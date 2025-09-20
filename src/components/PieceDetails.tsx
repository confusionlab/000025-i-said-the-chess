'use client';

import { useQuery } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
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
      <div className="grid grid-cols-5 gap-1 w-32 h-32 bg-gray-100 dark:bg-gray-700 p-2 rounded-lg">
        {pattern.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`w-5 h-5 rounded-sm border border-gray-300 dark:border-gray-600 ${
                cell === 1
                  ? 'bg-amber-500 dark:bg-amber-600'
                  : 'bg-white dark:bg-gray-800'
              }`}
              title={cell === 1 ? 'Can move here' : 'Cannot move here'}
            />
          ))
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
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
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
            {piece.name}
          </h2>
          {piece.is_king && (
            <span className="bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-3 py-1 rounded-full text-sm font-medium">
              King Piece
            </span>
          )}
        </div>

        <button
          onClick={() => onEdit(pieceId)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
        >
          Edit Piece
        </button>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Visual Preview */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Visual Preview
            </h3>
            <div className="w-full h-48 bg-gray-50 dark:bg-gray-700 rounded-lg flex items-center justify-center">
              {piece.art_asset_id ? (
                <div className="w-24 h-24 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                  <span className="text-4xl">🎨</span>
                </div>
              ) : (
                <span className="text-8xl">{piece.is_king ? '♔' : '♟️'}</span>
              )}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              {piece.art_asset_id
                ? 'Custom artwork assigned'
                : 'Using default piece symbol'}
            </p>
          </div>

          {/* Movement Pattern */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Movement Pattern
            </h3>
            <div className="flex items-start gap-4">
              {renderMovementPattern()}
              <div className="space-y-2">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="w-4 h-4 bg-amber-500 dark:bg-amber-600 rounded-sm inline-block mr-2"></span>
                  Can move to this square
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="w-4 h-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-sm inline-block mr-2"></span>
                  Cannot move to this square
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Properties */}
        <div className="space-y-6">
          {/* Movement Properties */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Movement Properties
            </h3>
            <div className="space-y-3">
              {getMovementSummary().map((feature, index) => (
                <div key={index} className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                  <span className="text-gray-700 dark:text-gray-300">
                    {feature}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Effects */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
              Effects
            </h3>
            {piece.effect_triggers.length > 0 ? (
              <div className="space-y-2">
                {piece.effect_triggers.map((effect, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-gray-700 dark:text-gray-300">
                      {effect}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-500 italic">
                No effects assigned
              </p>
            )}
          </div>

          {/* Metadata */}
          {piece.metadata && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
                Additional Information
              </h3>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <pre className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                  {JSON.stringify(piece.metadata, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onClose}
          className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
        >
          Back to Pieces Library
        </button>
        <div className="flex gap-3">
          <button
            onClick={() => onEdit(pieceId)}
            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Duplicate
          </button>
          <button
            onClick={() => onEdit(pieceId)}
            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Edit Piece
          </button>
        </div>
      </div>
    </div>
  );
};

export default PieceDetails;
