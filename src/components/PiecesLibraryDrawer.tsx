'use client';

import { useQuery } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface PiecesLibraryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPieces: Id<'piece_types'>[];
  onSelectionChange: (pieceIds: Id<'piece_types'>[]) => void;
  title?: string;
  description?: string;
}

const PiecesLibraryDrawer: React.FC<PiecesLibraryDrawerProps> = ({
  isOpen,
  onClose,
  selectedPieces,
  onSelectionChange,
  title = 'Select Promotion Pieces',
  description = 'Choose which pieces this piece can promote to when reaching the opposite side of the board.',
}) => {
  const pieces = useQuery(api.pieces.list);

  const handlePieceToggle = (pieceId: Id<'piece_types'>) => {
    const isSelected = selectedPieces.includes(pieceId);
    if (isSelected) {
      onSelectionChange(selectedPieces.filter(id => id !== pieceId));
    } else {
      onSelectionChange([...selectedPieces, pieceId]);
    }
  };

  const handleSelectAll = () => {
    if (!pieces) return;
    if (selectedPieces.length === pieces.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(pieces.map(piece => piece._id));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
              {title}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {description}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Controls */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleSelectAll}
                  className="text-sm text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 font-medium"
                >
                  {pieces && selectedPieces.length === pieces.length
                    ? 'Deselect All'
                    : 'Select All'}
                </button>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedPieces.length} of {pieces?.length || 0} pieces selected
                </span>
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {selectedPieces.length > 0
                  ? `${selectedPieces.length} piece${selectedPieces.length === 1 ? '' : 's'} selected`
                  : 'No pieces selected'}
              </div>
            </div>
          </div>

          {/* Pieces Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            {pieces && pieces.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {pieces.map(piece => {
                  const isSelected = selectedPieces.includes(piece._id);
                  return (
                    <div
                      key={piece._id}
                      className={`relative border-2 rounded-lg p-4 cursor-pointer transition-all duration-200 ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                      onClick={() => handlePieceToggle(piece._id)}
                    >
                      {/* Selection indicator */}
                      <div
                        className={`absolute top-2 right-2 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isSelected
                            ? 'border-amber-500 bg-amber-500'
                            : 'border-gray-300 dark:border-gray-600'
                        }`}
                      >
                        {isSelected && (
                          <svg
                            className="w-3 h-3 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>

                      {/* Piece info */}
                      <div className="flex flex-col items-center text-center">
                        {/* Piece icon/artwork */}
                        <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mb-3">
                          {piece.art_asset_id ? (
                            <img
                              src={`/api/assets/${piece.art_asset_id}`}
                              alt={piece.name}
                              className="w-full h-full object-contain rounded"
                              onError={e => {
                                // Fallback to symbol if image fails to load
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                const fallback = target.nextElementSibling as HTMLElement;
                                if (fallback) fallback.style.display = 'block';
                              }}
                            />
                          ) : null}
                          <span
                            className="text-2xl"
                            style={{
                              display: piece.art_asset_id ? 'none' : 'block',
                            }}
                          >
                            {piece.is_king ? '♔' : '♟️'}
                          </span>
                        </div>

                        {/* Piece name */}
                        <h4 className="font-medium text-gray-900 dark:text-gray-100 text-sm mb-1">
                          {piece.name}
                        </h4>

                        {/* Piece type indicator */}
                        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                          {piece.is_king && (
                            <span className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-2 py-1 rounded">
                              King
                            </span>
                          )}
                          {piece.can_promote && (
                            <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
                              Promotable
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-gray-400 dark:text-gray-600 mb-4">
                  <svg
                    className="w-16 h-16 mx-auto"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No Pieces Available
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  Create some pieces first to set up promotion options.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors font-medium"
          >
            Done ({selectedPieces.length})
          </button>
        </div>
      </div>
    </div>
  );
};

export default PiecesLibraryDrawer;

