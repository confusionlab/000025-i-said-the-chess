/**
 * Asset Preloader Hook
 *
 * Preloads assets for pieces to prevent fallback image flashing
 * during navigation.
 */

import { useEffect, useCallback } from 'react';
import { useQuery } from 'convex/react';

import { api } from '@/convex/_generated/api';
import { assetUrlCache } from '@/lib/assetUrlCache';
import { globalPieceCache } from '@/lib/globalPieceCache';

export function useAssetPreloader() {
  // Get all assets
  const assetsQuery = useQuery(api.assets.list, {});

  // Preload assets for cached pieces
  const preloadAssetsForPieces = useCallback(async () => {
    const pieces = globalPieceCache.getPieces();
    if (!pieces.length || !assetsQuery) return;

    // Create a map of asset IDs to assets for quick lookup
    const assetMap = new Map();
    assetsQuery.forEach(asset => {
      assetMap.set(asset._id, asset);
    });

    // Pre-cache asset URLs for all pieces
    pieces.forEach(piece => {
      if (piece.art_asset_id && !assetUrlCache.has(piece.art_asset_id)) {
        const asset = assetMap.get(piece.art_asset_id);
        if (asset) {
          // Cache the asset URL
          assetUrlCache.set(
            piece.art_asset_id,
            asset.url,
            asset.thumb_128_url,
            asset.thumb_256_url
          );

          // Preload the image
          const imageSrc =
            asset.thumb_128_url || asset.thumb_256_url || asset.url;
          if (imageSrc) {
            const img = new Image();
            img.src = imageSrc;
          }
        }
      }
    });
  }, [assetsQuery]);

  // Run preloading when assets are available
  useEffect(() => {
    if (assetsQuery) {
      preloadAssetsForPieces();
    }
  }, [assetsQuery, preloadAssetsForPieces]);

  return {
    preloadAssetsForPieces,
  };
}
