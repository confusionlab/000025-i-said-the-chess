'use client';

import React from 'react';
import { Button } from '../ui/button';
import PieceImage from '../PieceImage';
import { Id } from '@/convex/_generated/dataModel';

interface PieceType {
  _id: Id<'piece_types'>;
  name: string;
  // Add other piece properties as needed
}

interface PiecePromotionDisplayProps {
  canPromote: boolean;
  promotionOptions: Id<'piece_types'>[];
  isEditing?: boolean;
  onCanPromoteChange?: (canPromote: boolean) => void;
  onPromotionOptionsChange?: (options: Id<'piece_types'>[]) => void;
  onShowPromotionDrawer?: () => void;
  availablePieces?: PieceType[];
  className?: string;
}

const PiecePromotionDisplay: React.FC<PiecePromotionDisplayProps> = ({
  canPromote,
  promotionOptions,
  isEditing = false,
  onCanPromoteChange,
  onPromotionOptionsChange,
  onShowPromotionDrawer,
  availablePieces = [],
  className = ""
}) => {
  const getPromotionPiece = (pieceId: Id<'piece_types'>) => {
    return availablePieces?.find(p => p._id === pieceId);
  };

  if (isEditing) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">
            Promotion Options
          </h4>
          <p className="text-sm text-gray-600 mb-4">
            Select which pieces this piece can promote to when reaching
            the opposite side of the board.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Button
            onClick={onShowPromotionDrawer}
            variant="outline"
            disabled={!canPromote}
          >
            {promotionOptions.length > 0
              ? `Edit Promotion Options (${promotionOptions.length})`
              : 'Select Promotion Options'}
          </Button>
          {promotionOptions.length > 0 && (
            <Button
              onClick={() => onPromotionOptionsChange?.([])}
              variant="outline"
              className="text-red-600 hover:text-red-700"
            >
              Clear All
            </Button>
          )}
        </div>

        {promotionOptions.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Selected Promotion Options ({promotionOptions.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {promotionOptions.map(pieceId => {
                const promotionPiece = getPromotionPiece(pieceId);
                return (
                  <div
                    key={pieceId}
                    className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-2 rounded-lg text-sm"
                  >
                    {promotionPiece && (
                      <>
                        <PieceImage pieceTypeId={pieceId} color="white" />
                        <span>{promotionPiece.name}</span>
                        <button
                          onClick={() => {
                            onPromotionOptionsChange?.(
                              promotionOptions.filter(id => id !== pieceId)
                            );
                          }}
                          className="ml-1 text-blue-600 hover:text-blue-800 font-bold"
                          type="button"
                        >
                          ×
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {promotionOptions.length === 0 && canPromote && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <p className="text-sm text-gray-500 text-center">
              No promotion options selected. Click the button above to
              choose which pieces this piece can promote to.
            </p>
          </div>
        )}

        {!canPromote && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <p className="text-sm text-gray-500 text-center">
              Enable "Can Promote" to configure promotion options.
            </p>
          </div>
        )}
      </div>
    );
  }

  // View mode
  return (
    <div className={`space-y-2 ${className}`}>
      {canPromote &&
      promotionOptions &&
      promotionOptions.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">
              Can promote to:
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {promotionOptions.map(pieceId => {
              const promotionPiece = getPromotionPiece(pieceId);
              return (
                <div
                  key={pieceId}
                  className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-2 rounded-lg text-sm"
                >
                  {promotionPiece && (
                    <>
                      <PieceImage pieceTypeId={pieceId} color="white" />
                      <span>{promotionPiece.name}</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : canPromote ? (
        <p className="text-sm text-gray-500">
          No promotion options configured
        </p>
      ) : (
        <p className="text-sm text-gray-500">Cannot promote</p>
      )}
    </div>
  );
};

export default PiecePromotionDisplay;
