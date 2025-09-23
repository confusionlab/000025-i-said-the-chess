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
      <div className={`text-center py-8 ${className}`}>
        <div className="text-muted-foreground">No pieces available</div>
      </div>
    );
  }

  const whitePieces = pieces.filter(piece => !piece.is_object_piece);
  const blackPieces = pieces.filter(piece => !piece.is_object_piece);
  const neutralPieces = pieces.filter(piece => piece.is_object_piece);

  const renderPieceSection = (
    title: string,
    pieces: PieceType[],
    color: 'white' | 'black' | 'neutral'
  ) => (
    <div>
      <h4 className="text-sm font-medium mb-3">{title}</h4>
      <div className="grid grid-cols-3 gap-2">
        {pieces.map(piece => (
          <div
            key={`${color}-${piece._id}`}
            className={`p-3 rounded-lg cursor-pointer transition-colors ${
              draggedPiece?.pieceTypeId === piece._id &&
              draggedPiece?.color === color
                ? 'bg-blue-200 ring-2 ring-blue-500'
                : 'bg-muted'
            }`}
            onClick={() => onPieceDragStart?.(piece._id, color)}
            title={`Click to place ${piece.name} on board`}
          >
            <div className="text-center">
              <div className="mb-1 flex justify-center">
                <PieceImage pieceTypeId={piece._id} color={color} />
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {piece.name}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`space-y-6 ${className}`}>
      {renderPieceSection('White Pieces', whitePieces, 'white')}
      {renderPieceSection('Black Pieces', blackPieces, 'black')}
      {neutralPieces.length > 0 &&
        renderPieceSection('Neutral Pieces', neutralPieces, 'neutral')}
    </div>
  );
};

export default PiecesLibraryDisplay;
