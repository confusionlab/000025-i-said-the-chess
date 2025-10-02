/**
 * Asset Preloader Hook
 *
 * Provides utilities for preloading and caching assets to improve
 * performance and reduce loading times during navigation.
 */

import { useCallback, useEffect } from 'react';
import { useQuery } from 'convex/react';

import { api } from '@/convex/_generated/api';
import { assetUrlCache } from '@/lib/assetUrlCache';
import { useImagePreloader } from './useImagePreloader';

export function useAssetPreloader() {
  const { preloadImages } = useImagePreloader();

  // Get all pieces and assets for preloading
  const pieces = useQuery(api.pieces.list);
  const assets = useQuery(api.assets.list);

  /**
   * Preload all piece assets and cache their URLs
   */
  const preloadPieceAssets = useCallback(async () => {
    if (!pieces || !assets) return;

    // Get all piece asset URLs
    const pieceAssetUrls = pieces
      .map(piece => {
        if (piece.art_asset_id) {
          const asset = assets.find(a => a._id === piece.art_asset_id);
          if (asset) {
            // Cache the asset URL immediately
            assetUrlCache.set(
              piece.art_asset_id,
              asset.url,
              asset.thumb_128_url,
              asset.thumb_256_url
            );

            return asset.thumb_128_url || asset.thumb_256_url || asset.url;
          }
        }
        return null;
      })
      .filter(Boolean) as string[];

    // Preload the images
    if (pieceAssetUrls.length > 0) {
      try {
        await preloadImages(pieceAssetUrls, { priority: 'high' });
        console.log(`Preloaded ${pieceAssetUrls.length} piece assets`);
      } catch (error) {
        console.warn('Failed to preload piece assets:', error);
      }
    }
  }, [pieces, assets, preloadImages]);

  /**
   * Preload critical static assets
   */
  const preloadStaticAssets = useCallback(async () => {
    const staticAssets = [
      '/assets/circle-w.png',
      '/assets/circle-b.png',
      '/assets/crown.png',
      '/assets/question.png',
      '/assets/arrow-up.png',
      '/assets/back.png',
      '/assets/checkbox-check.png',
      '/assets/checkbox-unceck.png',
      '/assets/duplicate.png',
      '/assets/edit.png',
      '/assets/trash.png',
      '/assets/undo.png',
      '/assets/x.png',
    ];

    try {
      await preloadImages(staticAssets, { priority: 'high' });
      console.log(`Preloaded ${staticAssets.length} static assets`);
    } catch (error) {
      console.warn('Failed to preload static assets:', error);
    }
  }, [preloadImages]);

  /**
   * Preload all assets
   */
  const preloadAllAssets = useCallback(async () => {
    await Promise.all([preloadStaticAssets(), preloadPieceAssets()]);
  }, [preloadStaticAssets, preloadPieceAssets]);

  // Auto-preload when data is available
  useEffect(() => {
    if (pieces && assets) {
      preloadAllAssets();
    }
  }, [pieces, assets, preloadAllAssets]);

  return {
    preloadPieceAssets,
    preloadStaticAssets,
    preloadAllAssets,
  };
}
