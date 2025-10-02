/**
 * Global Piece Cache Hook
 *
 * Provides a hook that uses the global piece cache to prevent
 * re-rendering and asset reloading during navigation.
 */

import { useEffect, useState } from 'react';
import { useQuery } from 'convex/react';

import { api } from '@/convex/_generated/api';
import { globalPieceCache } from '@/lib/globalPieceCache';
import { assetUrlCache } from '@/lib/assetUrlCache';

export function useGlobalPieceCache() {
  const [pieces, setPieces] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Query pieces from Convex
  const piecesQuery = useQuery(api.pieces.list);

  // Update global cache when pieces load
  useEffect(() => {
    if (piecesQuery) {
      globalPieceCache.setPieces(piecesQuery);

      // Pre-cache asset URLs for all pieces
      piecesQuery.forEach(piece => {
        if (piece.art_asset_id) {
          // Check if asset is already cached
          if (!assetUrlCache.has(piece.art_asset_id)) {
            // We'll need to fetch the asset, but for now just mark it as needed
            console.log(
              `Asset ${piece.art_asset_id} needs to be cached for piece ${piece.name}`
            );
          }
        }
      });
    }
  }, [piecesQuery]);

  // Load from global cache on mount
  useEffect(() => {
    const cachedPieces = globalPieceCache.getPieces();
    if (cachedPieces.length > 0) {
      setPieces(cachedPieces);
      setIsLoading(false);
    }

    // Listen for cache updates
    const unsubscribe = globalPieceCache.addListener(() => {
      const updatedPieces = globalPieceCache.getPieces();
      setPieces(updatedPieces);
      setIsLoading(false);
    });

    return unsubscribe;
  }, []);

  // If we have a query result but no cached data, use the query result
  useEffect(() => {
    if (piecesQuery && pieces.length === 0) {
      setPieces(piecesQuery);
      setIsLoading(false);
    }
  }, [piecesQuery, pieces.length]);

  return {
    pieces,
    isLoading: isLoading && pieces.length === 0,
    hasData: globalPieceCache.hasData(),
  };
}
