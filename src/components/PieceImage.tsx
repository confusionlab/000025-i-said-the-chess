'use client';

import { useQuery } from 'convex/react';
import React from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface PieceImageProps {
  pieceTypeId: Id<'piece_types'>;
  color: 'white' | 'black';
  className?: string;
  fallbackSymbol?: string;
}

const PieceImage: React.FC<PieceImageProps> = ({
  pieceTypeId,
  color,
  className = '',
  fallbackSymbol,
}) => {
  const piece = useQuery(api.pieces.get, { id: pieceTypeId });
  const asset = useQuery(
    api.assets.get,
    piece?.art_asset_id ? { id: piece.art_asset_id } : 'skip'
  );

  // Always use full size and ensure square aspect ratio
  const containerClass = 'w-full h-full text-4xl aspect-square';

  // Fallback symbols for different piece types
  const getFallbackSymbol = (pieceName: string, color: 'white' | 'black') => {
    const symbols: Record<string, { white: string; black: string }> = {
      King: { white: '♔', black: '♚' },
      Queen: { white: '♕', black: '♛' },
      Rook: { white: '♖', black: '♜' },
      Bishop: { white: '♗', black: '♝' },
      Knight: { white: '♘', black: '♞' },
      Pawn: { white: '♙', black: '♟' },
    };

    return (
      symbols[pieceName]?.[color] ||
      fallbackSymbol ||
      (color === 'white' ? '♔' : '♚')
    );
  };

  // If we have an asset, render the image
  if (asset && piece) {
    const imageUrl = asset.thumb_128_url || asset.thumb_256_url || asset.url;
    const backgroundCircle =
      color === 'white' ? '/assets/circle-w.png' : '/assets/circle-b.png';

    return (
      <div
        className={`${containerClass} ${className} relative flex items-center justify-center`}
      >
        {/* Square wrapper for circle and asset */}
        <div className="w-full h-full relative flex items-center justify-center">
          {/* Background circle - 100% of square wrapper */}
          <img
            src={backgroundCircle}
            alt=""
            className="w-full h-full object-contain absolute inset-0 rounded-full"
          />
          {/* Piece image - 90% of square wrapper */}
          <img
            src={imageUrl}
            alt={`${color} ${piece.name}`}
            className="w-[90%] h-[90%] object-contain rounded-full relative z-10"
            onError={e => {
              // Fallback to symbol if image fails to load
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const fallback = target.nextElementSibling as HTMLElement;
              if (fallback) fallback.style.display = 'flex';
            }}
          />
          <div
            className="w-[90%] h-[90%] hidden items-center justify-center absolute inset-0 z-20"
            style={{ display: 'none' }}
          >
            <span className="text-4xl">
              {getFallbackSymbol(piece.name, color)}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Fallback to symbol
  if (piece) {
    const backgroundCircle =
      color === 'white' ? '/assets/circle-w.jpg' : '/assets/circle-b.jpg';

    return (
      <div
        className={`${containerClass} ${className} relative flex items-center justify-center`}
      >
        {/* Square wrapper for circle and symbol */}
        <div className="w-full h-full relative flex items-center justify-center">
          {/* Background circle - 100% of square wrapper */}
          <img
            src={backgroundCircle}
            alt=""
            className="w-full h-full object-contain absolute inset-0 rounded-full"
          />
          {/* Symbol - 90% of square wrapper */}
          <span
            className="relative z-10 w-[90%] h-[90%] flex items-center justify-center"
            style={{ fontSize: '80%' }}
          >
            {getFallbackSymbol(piece.name, color)}
          </span>
        </div>
      </div>
    );
  }

  // Loading state
  const backgroundCircle =
    color === 'white' ? '/assets/circle-w.jpg' : '/assets/circle-b.jpg';

  return (
    <div
      className={`${containerClass} ${className} relative flex items-center justify-center`}
    >
      {/* Square wrapper for circle and loading symbol */}
      <div className="w-full h-full relative flex items-center justify-center">
        {/* Background circle - 100% of square wrapper */}
        <img
          src={backgroundCircle}
          alt=""
          className="w-full h-full object-contain absolute inset-0 rounded-full"
        />
        {/* Loading symbol - 90% of square wrapper */}
        <span
          className="text-gray-400 relative z-10 w-[90%] h-[90%] flex items-center justify-center"
          style={{ fontSize: '80%' }}
        >
          ?
        </span>
      </div>
    </div>
  );
};

export default PieceImage;
