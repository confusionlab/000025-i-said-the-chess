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
  tempAssetId?: Id<'assets'> | null;
  isKing?: boolean; // Override for preview mode
  rotate180?: boolean;
}

const PieceImage: React.FC<PieceImageProps> = ({
  pieceTypeId,
  color,
  className,
  tempAssetId,
  isKing: overrideIsKing,
  rotate180 = false,
}) => {
  const piece = useQuery(
    api.pieces.get,
    pieceTypeId ? { id: pieceTypeId } : 'skip'
  );
  const asset = useQuery(
    api.assets.get,
    piece?.art_asset_id
      ? { id: piece.art_asset_id }
      : tempAssetId
        ? { id: tempAssetId }
        : 'skip'
  );

  // Check if this is a king piece - use override if provided, otherwise use database value
  const isKing =
    overrideIsKing !== undefined ? overrideIsKing : piece?.is_king || false;

  const squareFullClass =
    'w-full h-full object-contain aspect-square relative flex items-center justify-center';
  const backgroundCircle =
    color === 'white'
      ? '/assets/circle-w.png'
      : color === 'black'
        ? '/assets/circle-b.png'
        : null;

  // Determine image source and alt text
  const imageSrc =
    asset && (piece || tempAssetId)
      ? asset.thumb_128_url || asset.thumb_256_url || asset.url
      : '/assets/question.png';
  const imageAlt =
    asset && (piece || tempAssetId)
      ? `${color} ${piece?.name || 'piece'}`
      : 'No image';

  const rotationStyle = rotate180
    ? { transform: 'rotate(180deg)', transformOrigin: '50% 50%' }
    : undefined;

  const rootClassName = [squareFullClass, className].filter(Boolean).join(' ');

  return (
    <div className={rootClassName}>
      {/* Background circle - only for white and black pieces */}
      {backgroundCircle && (
        <img
          src={backgroundCircle}
          alt=""
          className="absolute inset-0 h-full w-full rounded-full object-contain"
          style={rotationStyle}
        />
      )}
      {/* Piece image - 90% of square wrapper for white/black, 100% for neutral */}
      <img
        src={imageSrc}
        alt={imageAlt}
        className={`${color === 'neutral' ? 'h-full w-full' : 'h-[90%] w-[90%]'} object-contain ${color === 'neutral' ? '' : 'rounded-full'} relative z-10`}
        style={rotationStyle}
      />
      {/* Crown overlay - only for king pieces */}
      {isKing && (
        <img
          src="/assets/crown.png"
          alt=""
          className="absolute top-1/2 left-1/2 z-20 aspect-square h-[140%] w-[140%] -translate-x-1/2 -translate-y-1/2 object-cover"
          style={rotationStyle}
        />
      )}
    </div>
  );
};

export default PieceImage;
