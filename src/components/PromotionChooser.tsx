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
      <div className="max-w-sm rounded-lg border border-gray-200 bg-white p-6 shadow-xl">
        <div className="mb-4">
          <h3 className="mb-1 text-lg font-semibold text-gray-800">
            Piece Promotion
          </h3>
          <p className="text-sm text-gray-600">
            Choose promotion piece for {square}
          </p>
        </div>

        <div className="mb-4 space-y-2">
          {options.map(option => (
            <button
              key={option}
              onClick={() => onSelect(option)}
              className="group flex w-full items-center gap-3 rounded-lg border border-gray-200 p-3 transition-all duration-200 hover:border-stone-500 hover:bg-stone-50"
            >
              {/* Piece icon/image */}
              <div className="flex h-8 w-8 items-center justify-center">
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
              <div className="text-gray-400 transition-colors group-hover:text-stone-500">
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
            className="text-sm text-gray-500 transition-colors hover:text-gray-700"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromotionChooser;
