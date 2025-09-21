/**
 * Promotion Chooser Component
 * Shows piece selection options when a pawn reaches the end rank
 */

'use client';

import React from 'react';

interface PromotionChooserProps {
  square: string;
  piece: string;
  options: string[];
  onSelect: (pieceType: string) => void;
  onCancel: () => void;
  pieceNames?: Record<string, string>; // Map of piece IDs to names
  pieceImages?: Record<string, string>; // Map of piece IDs to image URLs
}

const PromotionChooser: React.FC<PromotionChooserProps> = ({
  square,
  // piece,
  options,
  onSelect,
  onCancel,
  pieceNames = {},
  pieceImages = {},
}) => {
  const defaultPieceNames: Record<string, string> = {
    Q: 'Queen',
    R: 'Rook',
    B: 'Bishop',
    N: 'Knight',
  };

  const pieceSymbols: Record<string, string> = {
    Q: '♕',
    R: '♖',
    B: '♗',
    N: '♘',
  };

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-6 max-w-sm">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-1">
            Piece Promotion
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Choose promotion piece for {square}
          </p>
        </div>

        <div className="space-y-2 mb-4">
          {options.map(option => (
            <button
              key={option}
              onClick={() => onSelect(option)}
              className="w-full flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-amber-500 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all duration-200 group"
            >
              {/* Piece icon/image */}
              <div className="w-8 h-8 flex items-center justify-center">
                {pieceImages[option] ? (
                  <img
                    src={pieceImages[option]}
                    alt={pieceNames[option] || option}
                    className="w-full h-full object-contain"
                    onError={e => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const fallback = target.nextElementSibling as HTMLElement;
                      if (fallback) fallback.style.display = 'block';
                    }}
                  />
                ) : null}
                <span
                  className="text-xl"
                  style={{ display: pieceImages[option] ? 'none' : 'block' }}
                >
                  {pieceSymbols[option] || option}
                </span>
              </div>

              {/* Piece name */}
              <div className="flex-1 text-left">
                <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                  {pieceNames[option] || defaultPieceNames[option] || option}
                </div>
              </div>

              {/* Arrow indicator */}
              <div className="text-gray-400 group-hover:text-amber-500 transition-colors">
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
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromotionChooser;
