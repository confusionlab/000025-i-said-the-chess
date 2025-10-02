/**
 * Global Piece Cache
 *
 * Provides a singleton cache that persists across component unmounts
 * to prevent re-rendering and asset reloading during navigation.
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

class GlobalPieceCache {
  private pieces: CachedPiece[] = [];
  private lastUpdated: number = 0;
  private readonly CACHE_DURATION = 30 * 60 * 1000; // 30 minutes
  private listeners: Set<() => void> = new Set();

  /**
   * Check if cache is valid
   */
  private isValid(): boolean {
    return (
      this.pieces.length > 0 &&
      Date.now() - this.lastUpdated < this.CACHE_DURATION
    );
  }

  /**
   * Get cached pieces
   */
  getPieces(): CachedPiece[] {
    return this.isValid() ? this.pieces : [];
  }

  /**
   * Set pieces in cache
   */
  setPieces(pieces: any[]): void {
    this.pieces = pieces.map(piece => ({
      ...piece,
      cachedAt: Date.now(),
    }));
    this.lastUpdated = Date.now();
    this.notifyListeners();
  }

  /**
   * Check if cache has data
   */
  hasData(): boolean {
    return this.isValid();
  }

  /**
   * Add listener for cache updates
   */
  addListener(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Notify all listeners
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener());
  }

  /**
   * Clear cache
   */
  clear(): void {
    this.pieces = [];
    this.lastUpdated = 0;
    this.notifyListeners();
  }

  /**
   * Get cache stats
   */
  getStats(): { count: number; lastUpdated: number; isValid: boolean } {
    return {
      count: this.pieces.length,
      lastUpdated: this.lastUpdated,
      isValid: this.isValid(),
    };
  }
}

// Global singleton instance
export const globalPieceCache = new GlobalPieceCache();

// Development helper
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).globalPieceCache = globalPieceCache;
}
