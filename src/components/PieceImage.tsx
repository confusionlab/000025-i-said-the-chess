'use client';

import { useQuery } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface PieceImageProps {
  pieceTypeId: Id<'piece_types'> | null;
  color: 'white' | 'black' | 'neutral';
  className?: string;
  fallbackSymbol?: string;
}

const PieceImage: React.FC<PieceImageProps> = ({ pieceTypeId, color }) => {
  const piece = useQuery(
    api.pieces.get,
    pieceTypeId ? { id: pieceTypeId } : 'skip'
  );
  const asset = useQuery(
    api.assets.get,
    piece?.art_asset_id ? { id: piece.art_asset_id } : 'skip'
  );

  const squareFullClass =
    'max-w-full max-h-full object-contain aspect-square relative flex items-center justify-center';
  const backgroundCircle =
    color === 'white'
      ? '/assets/circle-w.png'
      : color === 'black'
        ? '/assets/circle-b.png'
        : null;

  // Determine image source and alt text
  const imageSrc =
    asset && piece
      ? asset.thumb_128_url || asset.thumb_256_url || asset.url
      : '/assets/question.png';
  const imageAlt = asset && piece ? `${color} ${piece.name}` : 'No image';

  return (
    <div className={squareFullClass}>
      {/* Background circle - only for white and black pieces */}
      {backgroundCircle && (
        <img
          src={backgroundCircle}
          alt=""
          className="w-full h-full object-contain absolute inset-0 rounded-full"
        />
      )}
      {/* Piece image - 90% of square wrapper for white/black, 100% for neutral */}
      <img
        src={imageSrc}
        alt={imageAlt}
        className={`${color === 'neutral' ? 'w-full h-full' : 'w-[90%] h-[90%]'} object-contain ${color === 'neutral' ? '' : 'rounded-full'} relative z-10`}
      />
    </div>
  );
};

export default PieceImage;
