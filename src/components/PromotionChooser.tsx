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
}

const PromotionChooser: React.FC<PromotionChooserProps> = ({
  square,
  // piece,
  options,
  onSelect,
  onCancel,
}) => {
  const pieceNames: Record<string, string> = {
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-xl max-w-md w-full mx-4">
        <div className="text-center mb-6">
          <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-2">
            Pawn Promotion
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Choose a piece to promote your pawn to on {square}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {options.map(option => (
            <button
              key={option}
              onClick={() => onSelect(option)}
              className="flex flex-col items-center p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-amber-500 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all duration-200 group"
            >
              <div className="text-3xl mb-2 group-hover:scale-110 transition-transform duration-200">
                {pieceSymbols[option] || option}
              </div>
              <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                {pieceNames[option] || option}
              </div>
            </button>
          ))}
        </div>

        <div className="flex justify-end space-x-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromotionChooser;
