'use client';

import React from 'react';
import { Id } from '@/convex/_generated/dataModel';
import PieceImage from '../PieceImage';

interface PieceType {
  _id: Id<'piece_types'>;
  name: string;
  is_object_piece: boolean;
}

interface PiecesLibraryDisplayProps {
  pieces: PieceType[];
  draggedPiece?: {
    pieceTypeId: Id<'piece_types'>;
    color: 'white' | 'black' | 'neutral';
  } | null;
  onPieceDragStart?: (
    pieceTypeId: Id<'piece_types'>,
    color: 'white' | 'black' | 'neutral'
  ) => void;
  className?: string;
}

const PiecesLibraryDisplay: React.FC<PiecesLibraryDisplayProps> = ({
  pieces,
  draggedPiece,
  onPieceDragStart,
  className = '',
}) => {
  if (!pieces || pieces.length === 0) {
    return (
      <div className={`py-8 text-center ${className}`}>
        <div className="text-muted-foreground">No pieces available</div>
      </div>
    );
  }

  const playerPieces = pieces.filter(piece => !piece.is_object_piece);
  const neutralPieces = pieces.filter(piece => piece.is_object_piece);

  const renderPieceWithColors = (piece: PieceType) => (
    <div key={piece._id} className="mb-4">
      <h4 className="mb-2 text-sm font-medium">{piece.name}</h4>
      <div className="flex gap-2">
        {/* White variant */}
        <div
          className={`cursor-pointer rounded-lg p-2 transition-colors ${
            draggedPiece?.pieceTypeId === piece._id &&
            draggedPiece?.color === 'white'
              ? 'bg-blue-200 ring-2 ring-blue-500'
              : 'bg-muted'
          }`}
          onClick={() => onPieceDragStart?.(piece._id, 'white')}
          title={`Click to place white ${piece.name} on board`}
        >
          <div className="text-center">
            <div className="mb-1 flex h-[100px] w-[100px] items-center justify-center">
              <PieceImage pieceTypeId={piece._id} color="white" />
            </div>
          </div>
        </div>

        {/* Black variant */}
        <div
          className={`cursor-pointer rounded-lg p-2 transition-colors ${
            draggedPiece?.pieceTypeId === piece._id &&
            draggedPiece?.color === 'black'
              ? 'bg-blue-200 ring-2 ring-blue-500'
              : 'bg-muted'
          }`}
          onClick={() => onPieceDragStart?.(piece._id, 'black')}
          title={`Click to place black ${piece.name} on board`}
        >
          <div className="text-center">
            <div className="mb-1 flex h-[100px] w-[100px] items-center justify-center">
              <PieceImage pieceTypeId={piece._id} color="black" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNeutralPiece = (piece: PieceType) => (
    <div key={piece._id} className="mb-4">
      <h4 className="mb-2 text-sm font-medium">{piece.name}</h4>
      <div className="flex gap-2">
        <div
          className={`cursor-pointer rounded-lg p-2 transition-colors ${
            draggedPiece?.pieceTypeId === piece._id &&
            draggedPiece?.color === 'neutral'
              ? 'bg-blue-200 ring-2 ring-blue-500'
              : 'bg-muted'
          }`}
          onClick={() => onPieceDragStart?.(piece._id, 'neutral')}
          title={`Click to place ${piece.name} on board`}
        >
          <div className="text-center">
            <div className="mb-1 flex h-[100px] w-[100px] items-center justify-center">
              <PieceImage pieceTypeId={piece._id} color="neutral" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`space-y-4 ${className}`}>
      {playerPieces.map(renderPieceWithColors)}
      {neutralPieces.length > 0 && (
        <div>
          <h3 className="text-muted-foreground mb-3 text-sm font-medium">
            Neutral Pieces
          </h3>
          {neutralPieces.map(renderNeutralPiece)}
        </div>
      )}
    </div>
  );
};

export default PiecesLibraryDisplay;
