/**
 * Library State Hook
 *
 * Provides state management and caching for library components to prevent
 * re-rendering and maintain state across navigation.
 */

import { useCallback, useEffect, useState } from 'react';
import { useQuery } from 'convex/react';

import { api } from '@/convex/_generated/api';
import { libraryCache } from '@/lib/libraryCache';

interface LibraryState {
  searchTerm: string;
  selectedTags: string[];
  activeFilter: 'none' | 'search' | 'tags';
}

export function useLibraryState() {
  const [state, setState] = useState<LibraryState>({
    searchTerm: '',
    selectedTags: [],
    activeFilter: 'none',
  });

  // Restore state from cache on mount
  useEffect(() => {
    const cachedState = libraryCache.getLibraryState();
    if (cachedState) {
      setState({
        searchTerm: cachedState.searchTerm,
        selectedTags: cachedState.selectedTags,
        activeFilter: cachedState.activeFilter,
      });
    }
  }, []);

  // Update state and cache it
  const updateState = useCallback((newState: Partial<LibraryState>) => {
    setState(prev => {
      const updated = { ...prev, ...newState };
      libraryCache.cacheLibraryState(updated);
      return updated;
    });
  }, []);

  // Reset state
  const resetState = useCallback(() => {
    const defaultState: LibraryState = {
      searchTerm: '',
      selectedTags: [],
      activeFilter: 'none',
    };
    setState(defaultState);
    libraryCache.cacheLibraryState(defaultState);
  }, []);

  return {
    state,
    updateState,
    resetState,
  };
}

export function useCachedPieces() {
  const [cachedPieces, setCachedPieces] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasInitialized, setHasInitialized] = useState(false);

  // Query pieces from Convex
  const piecesQuery = useQuery(api.pieces.list);

  // Try to load from cache first on mount
  useEffect(() => {
    if (!hasInitialized) {
      const cached = libraryCache.getAllPieces();
      if (cached.length > 0) {
        setCachedPieces(cached);
        setIsLoading(false);
        setHasInitialized(true);
      }
    }
  }, [hasInitialized]);

  // Update cache when pieces load from API
  useEffect(() => {
    if (piecesQuery) {
      libraryCache.cachePieces(piecesQuery);
      setCachedPieces(piecesQuery);
      setIsLoading(false);
      setHasInitialized(true);
    }
  }, [piecesQuery]);

  return {
    pieces: cachedPieces,
    isLoading: isLoading && !hasInitialized,
    refetch: () => {
      setIsLoading(true);
      setHasInitialized(false);
      // The query will automatically refetch
    },
  };
}

export function useCachedAssets() {
  const [cachedAssets, setCachedAssets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Query assets from Convex
  const assetsQuery = useQuery(api.assets.list, {});

  // Update cache when assets load
  useEffect(() => {
    if (assetsQuery) {
      libraryCache.cacheAssets(assetsQuery);
      setCachedAssets(assetsQuery);
      setIsLoading(false);
    }
  }, [assetsQuery]);

  // Try to load from cache first
  useEffect(() => {
    const cached = libraryCache.getAllAssets();
    if (cached.length > 0) {
      setCachedAssets(cached);
      setIsLoading(false);
    }
  }, []);

  return {
    assets: cachedAssets,
    isLoading,
    refetch: () => {
      setIsLoading(true);
      // The query will automatically refetch
    },
  };
}
