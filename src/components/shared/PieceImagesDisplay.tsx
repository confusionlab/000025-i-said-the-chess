'use client';

import React from 'react';
import PieceImage from '../PieceImage';
import { Id } from '@/convex/_generated/dataModel';

interface PieceImagesDisplayProps {
  pieceTypeId: Id<'piece_types'> | null;
  tempAssetId?: Id<'assets'> | null;
  isEditing?: boolean;
  onEditClick?: () => void;
  className?: string;
  isObjectPiece?: boolean;
  isKing?: boolean; // Override for preview mode
}

const PieceImagesDisplay: React.FC<PieceImagesDisplayProps> = ({
  pieceTypeId,
  tempAssetId,
  isEditing = false,
  onEditClick,
  className = '',
  isObjectPiece = false,
  isKing,
}) => {
  const imageContainer = (
    <div
      className={`flex h-fit w-fit items-center justify-center gap-8 ${className}`}
    >
      {isObjectPiece ? (
        // For object pieces, show only neutral color
        <div className="h-48 w-48 flex-1">
          <PieceImage
            pieceTypeId={pieceTypeId}
            color="neutral"
            tempAssetId={tempAssetId}
            isKing={isKing}
          />
        </div>
      ) : (
        // For regular pieces, show both white and black
        <>
          <div className="h-48 w-48 flex-1">
            <PieceImage
              pieceTypeId={pieceTypeId}
              color="white"
              tempAssetId={tempAssetId}
              isKing={isKing}
            />
          </div>
          <div className="h-48 w-48 flex-1">
            <PieceImage
              pieceTypeId={pieceTypeId}
              color="black"
              tempAssetId={tempAssetId}
              isKing={isKing}
            />
          </div>
        </>
      )}
    </div>
  );

  if (isEditing && onEditClick) {
    return (
      <div className="group relative">
        <button
          type="button"
          className="w-full cursor-pointer border-none bg-transparent p-0"
          onClick={onEditClick}
        >
          {imageContainer}
        </button>

        {/* Pencil Edit Icon */}
        <div className="absolute top-2 right-2 z-10">
          <div className="rounded-full bg-blue-500 p-1.5 text-white shadow-lg">
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  return imageContainer;
};

export default PieceImagesDisplay;
