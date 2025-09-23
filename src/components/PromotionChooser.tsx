/**
 * Promotion Chooser Component
 * Shows piece selection options when a pawn reaches the end rank
 */

'use client';

import React from 'react';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import PieceImage from './PieceImage';
import { Id } from '@/convex/_generated/dataModel';

interface PromotionChooserProps {
  square: string;
  piece: string;
  options: string[];
  onSelect: (pieceType: string) => void;
  onCancel: () => void;
  pieceNames?: Record<string, string>; // Map of piece IDs to names
}

const PromotionChooser: React.FC<PromotionChooserProps> = ({
  square,
  // piece,
  options,
  onSelect,
  onCancel,
  pieceNames = {},
}) => {
  // Get all pieces to look up promotion options
  const allPieces = useQuery(api.pieces.list);

  // Helper function to get piece by ID
  const getPieceById = (pieceId: string) => {
    return allPieces?.find(p => p._id === pieceId);
  };

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-6 max-w-sm">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-800 mb-1">
            Piece Promotion
          </h3>
          <p className="text-sm text-gray-600">
            Choose promotion piece for {square}
          </p>
        </div>

        <div className="space-y-2 mb-4">
          {options.map(option => (
            <button
              key={option}
              onClick={() => onSelect(option)}
              className="w-full flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:border-stone-500 hover:bg-stone-50 transition-all duration-200 group"
            >
              {/* Piece icon/image */}
              <div className="w-8 h-8 flex items-center justify-center">
                <PieceImage
                  pieceTypeId={option as Id<'piece_types'>}
                  color="white"
                />
              </div>

              {/* Piece name */}
              <div className="flex-1 text-left">
                <div className="text-sm font-medium text-gray-800">
                  {getPieceById(option)?.name || pieceNames[option] || option}
                </div>
              </div>

              {/* Arrow indicator */}
              <div className="text-gray-400 group-hover:text-stone-500 transition-colors">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </button>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            onClick={onCancel}
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromotionChooser;
