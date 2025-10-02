/**
 * Library Cache Service
 *
 * Provides comprehensive caching for library data including pieces, assets,
 * and UI state to prevent re-rendering and improve navigation performance.
 *
 * Features:
 * - Piece data caching with metadata
 * - Asset URL pre-caching
 * - UI state persistence
 * - Memory-efficient storage
 * - Automatic cleanup
 */

import { Id } from '@/convex/_generated/dataModel';

interface CachedPiece {
  _id: Id<'piece_types'>;
  name: string;
  is_king: boolean;
  is_object_piece: boolean;
  movement: any;
  effects?: Array<{
    id: string;
    name: string;
    trigger: {
      event: string;
      condition?: any;
    };
    commands: Array<{
      command: string;
      params?: any;
    }>;
    priority?: number;
  }>;
  can_promote?: boolean;
  promotion_options?: Id<'piece_types'>[];
  tags?: string[];
  metadata?: Record<string, unknown>;
  art_asset_id?: Id<'assets'>;
  cachedAt: number;
}

interface CachedAsset {
  _id: Id<'assets'>;
  url: string;
  thumb_128_url?: string;
  thumb_256_url?: string;
  mime?: string;
  width?: number;
  height?: number;
  cachedAt: number;
}

interface LibraryState {
  pieces: CachedPiece[];
  assets: CachedAsset[];
  lastUpdated: number;
  searchTerm: string;
  selectedTags: string[];
  activeFilter: 'none' | 'search' | 'tags';
}

class LibraryCache {
  private piecesCache = new Map<Id<'piece_types'>, CachedPiece>();
  private assetsCache = new Map<Id<'assets'>, CachedAsset>();
  private libraryState: LibraryState | null = null;
  private readonly CACHE_DURATION = 30 * 60 * 1000; // 30 minutes
  private readonly CLEANUP_INTERVAL = 10 * 60 * 1000; // 10 minutes
  private cleanupTimer?: NodeJS.Timeout;

  constructor() {
    this.startCleanup();
  }

  /**
   * Cache piece data
   */
  cachePiece(piece: any): void {
    const cachedPiece: CachedPiece = {
      ...piece,
      cachedAt: Date.now(),
    };
    this.piecesCache.set(piece._id, cachedPiece);
  }

  /**
   * Cache multiple pieces
   */
  cachePieces(pieces: any[]): void {
    pieces.forEach(piece => this.cachePiece(piece));
  }

  /**
   * Get cached piece
   */
  getPiece(pieceId: Id<'piece_types'>): CachedPiece | null {
    const cached = this.piecesCache.get(pieceId);
    if (cached && this.isNotExpired(cached.cachedAt)) {
      return cached;
    }

    if (cached) {
      this.piecesCache.delete(pieceId);
    }

    return null;
  }

  /**
   * Get all cached pieces
   */
  getAllPieces(): CachedPiece[] {
    const validPieces: CachedPiece[] = [];

    for (const [id, piece] of this.piecesCache) {
      if (this.isNotExpired(piece.cachedAt)) {
        validPieces.push(piece);
      } else {
        this.piecesCache.delete(id);
      }
    }

    return validPieces;
  }

  /**
   * Cache asset data
   */
  cacheAsset(asset: any): void {
    const cachedAsset: CachedAsset = {
      ...asset,
      cachedAt: Date.now(),
    };
    this.assetsCache.set(asset._id, cachedAsset);
  }

  /**
   * Cache multiple assets
   */
  cacheAssets(assets: any[]): void {
    assets.forEach(asset => this.cacheAsset(asset));
  }

  /**
   * Get cached asset
   */
  getAsset(assetId: Id<'assets'>): CachedAsset | null {
    const cached = this.assetsCache.get(assetId);
    if (cached && this.isNotExpired(cached.cachedAt)) {
      return cached;
    }

    if (cached) {
      this.assetsCache.delete(assetId);
    }

    return null;
  }

  /**
   * Get all cached assets
   */
  getAllAssets(): CachedAsset[] {
    const validAssets: CachedAsset[] = [];

    for (const [id, asset] of this.assetsCache) {
      if (this.isNotExpired(asset.cachedAt)) {
        validAssets.push(asset);
      } else {
        this.assetsCache.delete(id);
      }
    }

    return validAssets;
  }

  /**
   * Cache library UI state
   */
  cacheLibraryState(state: Partial<LibraryState>): void {
    this.libraryState = {
      pieces: this.getAllPieces(),
      assets: this.getAllAssets(),
      lastUpdated: Date.now(),
      searchTerm: state.searchTerm || '',
      selectedTags: state.selectedTags || [],
      activeFilter: state.activeFilter || 'none',
    };
  }

  /**
   * Get cached library state
   */
  getLibraryState(): LibraryState | null {
    if (this.libraryState && this.isNotExpired(this.libraryState.lastUpdated)) {
      return this.libraryState;
    }

    this.libraryState = null;
    return null;
  }

  /**
   * Check if data is not expired
   */
  private isNotExpired(cachedAt: number): boolean {
    return Date.now() - cachedAt < this.CACHE_DURATION;
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    pieces: { total: number; valid: number };
    assets: { total: number; valid: number };
    hasLibraryState: boolean;
  } {
    let validPieces = 0;
    let validAssets = 0;

    for (const [, piece] of this.piecesCache) {
      if (this.isNotExpired(piece.cachedAt)) validPieces++;
    }

    for (const [, asset] of this.assetsCache) {
      if (this.isNotExpired(asset.cachedAt)) validAssets++;
    }

    return {
      pieces: { total: this.piecesCache.size, valid: validPieces },
      assets: { total: this.assetsCache.size, valid: validAssets },
      hasLibraryState:
        this.libraryState !== null &&
        this.isNotExpired(this.libraryState.lastUpdated),
    };
  }

  /**
   * Clear all caches
   */
  clear(): void {
    this.piecesCache.clear();
    this.assetsCache.clear();
    this.libraryState = null;
  }

  /**
   * Start periodic cleanup
   */
  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.CLEANUP_INTERVAL);
  }

  /**
   * Clean up expired entries
   */
  private cleanup(): void {
    let cleanedPieces = 0;
    let cleanedAssets = 0;

    // Clean up expired pieces
    for (const [id, piece] of this.piecesCache) {
      if (!this.isNotExpired(piece.cachedAt)) {
        this.piecesCache.delete(id);
        cleanedPieces++;
      }
    }

    // Clean up expired assets
    for (const [id, asset] of this.assetsCache) {
      if (!this.isNotExpired(asset.cachedAt)) {
        this.assetsCache.delete(id);
        cleanedAssets++;
      }
    }

    // Clean up expired library state
    if (
      this.libraryState &&
      !this.isNotExpired(this.libraryState.lastUpdated)
    ) {
      this.libraryState = null;
    }

    if (cleanedPieces > 0 || cleanedAssets > 0) {
      console.log(
        `LibraryCache: Cleaned up ${cleanedPieces} pieces, ${cleanedAssets} assets`
      );
    }
  }

  /**
   * Destroy cache and cleanup resources
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = undefined;
    }
    this.clear();
  }
}

// Global cache instance
export const libraryCache = new LibraryCache();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    libraryCache.destroy();
  });
}

// Development helper
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).libraryCache = libraryCache;
}
