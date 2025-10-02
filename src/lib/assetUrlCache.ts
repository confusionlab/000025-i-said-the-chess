/**
 * Asset URL Cache Service
 *
 * Provides client-side caching for Convex asset URLs to prevent
 * repeated API calls and improve performance during navigation.
 *
 * Features:
 * - In-memory URL caching with expiration
 * - Automatic cache invalidation
 * - Persistent storage across page navigations
 * - Memory-efficient cleanup
 */

interface CachedAsset {
  url: string;
  thumb128Url?: string;
  thumb256Url?: string;
  expires: number;
}

class AssetUrlCache {
  private cache = new Map<string, CachedAsset>();
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
  private readonly CLEANUP_INTERVAL = 60 * 60 * 1000; // 1 hour
  private cleanupTimer?: NodeJS.Timeout;

  constructor() {
    // Start periodic cleanup
    this.startCleanup();
  }

  /**
   * Get cached asset URL
   */
  get(assetId: string): CachedAsset | null {
    const cached = this.cache.get(assetId);
    if (cached && Date.now() < cached.expires) {
      return cached;
    }

    // Remove expired entry
    if (cached) {
      this.cache.delete(assetId);
    }

    return null;
  }

  /**
   * Cache asset URLs
   */
  set(
    assetId: string,
    url: string,
    thumb128Url?: string,
    thumb256Url?: string
  ): void {
    this.cache.set(assetId, {
      url,
      thumb128Url,
      thumb256Url,
      expires: Date.now() + this.CACHE_DURATION,
    });
  }

  /**
   * Check if asset is cached and not expired
   */
  has(assetId: string): boolean {
    const cached = this.cache.get(assetId);
    return cached ? Date.now() < cached.expires : false;
  }

  /**
   * Remove specific asset from cache
   */
  delete(assetId: string): boolean {
    return this.cache.delete(assetId);
  }

  /**
   * Clear all cached assets
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; expired: number } {
    const now = Date.now();
    let expired = 0;

    for (const [, asset] of this.cache) {
      if (now >= asset.expires) {
        expired++;
      }
    }

    return {
      size: this.cache.size,
      expired,
    };
  }

  /**
   * Start periodic cleanup of expired entries
   */
  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.CLEANUP_INTERVAL);
  }

  /**
   * Clean up expired cache entries
   */
  private cleanup(): void {
    const now = Date.now();
    const toDelete: string[] = [];

    for (const [assetId, asset] of this.cache) {
      if (now >= asset.expires) {
        toDelete.push(assetId);
      }
    }

    toDelete.forEach(assetId => this.cache.delete(assetId));

    if (toDelete.length > 0) {
      console.log(
        `AssetUrlCache: Cleaned up ${toDelete.length} expired entries`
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
export const assetUrlCache = new AssetUrlCache();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    assetUrlCache.destroy();
  });
}

// Development helper - only in browser environment
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).assetUrlCache = assetUrlCache;
}
