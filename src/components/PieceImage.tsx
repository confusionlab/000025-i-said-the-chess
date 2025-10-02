'use client';

import { useQuery } from 'convex/react';
import React, { useEffect, useMemo, useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { assetUrlCache } from '@/lib/assetUrlCache';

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
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const piece = useQuery(
    api.pieces.get,
    pieceTypeId ? { id: pieceTypeId } : 'skip'
  );

  // Check cache first before making API call
  const assetId = piece?.art_asset_id || tempAssetId;
  const cachedAsset = useMemo(() => {
    if (!assetId) return null;
    return assetUrlCache.get(assetId);
  }, [assetId]);

  // Only query if not cached
  const assetQuery = useQuery(
    api.assets.get,
    cachedAsset || !assetId ? 'skip' : { id: assetId }
  );

  // Use cached asset or query result
  const asset = cachedAsset || assetQuery;

  // Cache the asset when it loads from API
  useEffect(() => {
    if (assetQuery && assetId && !cachedAsset) {
      assetUrlCache.set(
        assetId,
        assetQuery.url,
        (assetQuery as any).thumb_128_url,
        (assetQuery as any).thumb_256_url
      );
    }
  }, [assetQuery, assetId, cachedAsset]);

  // Reset loading state when asset changes
  useEffect(() => {
    setImageLoaded(false);
    setImageError(false);

    // If we have a cached asset, mark it as loaded immediately
    if (cachedAsset) {
      setImageLoaded(true);
    }
  }, [assetId, cachedAsset]);

  // Mark as loaded immediately if we have cached data
  useEffect(() => {
    if (cachedAsset && !imageLoaded) {
      setImageLoaded(true);
    }
  }, [cachedAsset, imageLoaded]);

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
  const imageSrc = useMemo(() => {
    // If we have a cached asset, use it immediately
    if (cachedAsset) {
      return (
        (cachedAsset as any).thumb_128_url ||
        (cachedAsset as any).thumb_256_url ||
        cachedAsset.url
      );
    }

    // If we have an asset from query, use it
    if (asset && (piece || tempAssetId)) {
      return (
        (asset as any).thumb_128_url ||
        (asset as any).thumb_256_url ||
        asset.url
      );
    }

    // Only show fallback if we truly don't have any asset data
    return '/assets/question.png';
  }, [cachedAsset, asset, piece, tempAssetId]);

  // Determine if we should show the image (prevent fallback flash)
  const shouldShowImage = useMemo(() => {
    // Always show if we have cached data
    if (cachedAsset) return true;

    // Show if we have asset data and it's not the fallback
    if (asset && imageSrc !== '/assets/question.png') return true;

    // Show if we have a piece but no asset (will show fallback)
    if (piece || tempAssetId) return true;

    return false;
  }, [cachedAsset, asset, imageSrc, piece, tempAssetId]);

  // Preload cached images to prevent fallback flash
  useEffect(() => {
    if (cachedAsset && imageSrc !== '/assets/question.png') {
      const img = new Image();
      img.onload = () => setImageLoaded(true);
      img.src = imageSrc;
    }
  }, [cachedAsset, imageSrc]);

  // Mark as loaded immediately when component becomes visible with cached data
  useEffect(() => {
    if (cachedAsset && !imageLoaded) {
      // Small delay to ensure the component is visible
      const timer = setTimeout(() => {
        setImageLoaded(true);
      }, 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [cachedAsset, imageLoaded]);

  const imageAlt =
    asset && (piece || tempAssetId)
      ? `${color} ${piece?.name || 'piece'}`
      : 'No image';

  // Handle image load events
  const handleImageLoad = () => {
    setImageLoaded(true);
    setImageError(false);
  };

  const handleImageError = () => {
    setImageError(true);
    setImageLoaded(false);
  };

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
      {shouldShowImage && (
        <img
          src={imageSrc}
          alt={imageAlt}
          className={`${color === 'neutral' ? 'h-full w-full' : 'h-[90%] w-[90%]'} object-contain ${color === 'neutral' ? '' : 'rounded-full'} relative z-10 transition-opacity duration-200 ${
            imageLoaded || cachedAsset ? 'opacity-100' : 'opacity-0'
          }`}
          style={rotationStyle}
          onLoad={handleImageLoad}
          onError={handleImageError}
        />
      )}
      {/* Loading placeholder - only show when image is not loaded and not cached */}
      {!imageLoaded &&
        !cachedAsset &&
        !imageError &&
        imageSrc === '/assets/question.png' &&
        shouldShowImage && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600"></div>
          </div>
        )}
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
