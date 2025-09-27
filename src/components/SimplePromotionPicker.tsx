'use client';

import { useQuery } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import PieceImage from './PieceImage';

interface SimplePromotionPickerProps {
  promotionOptions: Id<'piece_types'>[];
  onSelect: (pieceId: Id<'piece_types'>) => void;
  onCancel: () => void;
}

const SimplePromotionPicker: React.FC<SimplePromotionPickerProps> = ({
  promotionOptions,
  onSelect,
  onCancel,
}) => {
  // Get all pieces to find the promotion options
  const allPieces = useQuery(api.pieces.list);

  // Filter pieces to only show promotion options
  const availablePieces =
    allPieces?.filter(piece => promotionOptions.includes(piece._id)) || [];

  if (availablePieces.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="bg-paper rounded-lg p-6 shadow-xl">
          <p className="text-gray-600">No promotion options available</p>
          <button
            onClick={onCancel}
            className="mt-4 text-gray-600 transition-colors hover:text-gray-700"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-opacity-50 fixed inset-0 z-50 flex items-center justify-center bg-black">
      <div className="bg-paper rounded-lg p-6 shadow-xl">
        <h3 className="mb-4 text-lg font-semibold text-gray-800">
          Choose promotion piece
        </h3>

        <div className="flex flex-wrap gap-4">
          {availablePieces.map(piece => (
            <button
              key={piece._id}
              onClick={() => onSelect(piece._id)}
              className="flex w-[200px] flex-col items-center rounded-lg p-4"
            >
              <div className="mb-2 flex h-32 w-32 items-center justify-center">
                <PieceImage pieceTypeId={piece._id} color="white" />
              </div>
              <span className="text-sm font-medium text-gray-700">
                {piece.name}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={onCancel}
            className="text-gray-600 transition-colors hover:text-gray-700"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default SimplePromotionPicker;
