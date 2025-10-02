/**
 * Image Preloading Hook
 *
 * Provides utilities for preloading images to improve perceived performance
 * and reduce loading times during navigation.
 *
 * Features:
 * - Batch image preloading
 * - Progress tracking
 * - Error handling
 * - Memory-efficient loading
 */

import { useCallback, useEffect, useRef, useState } from 'react';

interface PreloadOptions {
  priority?: 'high' | 'normal' | 'low';
  timeout?: number;
  retries?: number;
}

interface PreloadResult {
  success: boolean;
  url: string;
  error?: string;
  loadTime: number;
}

interface PreloadProgress {
  loaded: number;
  total: number;
  percentage: number;
  completed: boolean;
  errors: string[];
}

export function useImagePreloader() {
  const [isPreloading, setIsPreloading] = useState(false);
  const [progress, setProgress] = useState<PreloadProgress>({
    loaded: 0,
    total: 0,
    percentage: 0,
    completed: false,
    errors: [],
  });

  const preloadAbortController = useRef<AbortController | null>(null);

  /**
   * Preload a single image
   */
  const preloadImage = useCallback(
    (src: string, options: PreloadOptions = {}): Promise<PreloadResult> => {
      const { priority = 'normal', timeout = 10000, retries = 2 } = options;

      return new Promise(resolve => {
        const startTime = Date.now();
        let attempts = 0;

        const attemptLoad = () => {
          attempts++;
          const img = new Image();

          // Set loading priority
          if (priority === 'high' && 'fetchPriority' in img) {
            (img as any).fetchPriority = 'high';
          }

          const timeoutId = setTimeout(() => {
            img.src = '';
            resolve({
              success: false,
              url: src,
              error: `Timeout after ${timeout}ms`,
              loadTime: Date.now() - startTime,
            });
          }, timeout);

          img.onload = () => {
            clearTimeout(timeoutId);
            resolve({
              success: true,
              url: src,
              loadTime: Date.now() - startTime,
            });
          };

          img.onerror = () => {
            clearTimeout(timeoutId);

            if (attempts < retries) {
              // Retry with exponential backoff
              setTimeout(attemptLoad, Math.pow(2, attempts) * 1000);
            } else {
              resolve({
                success: false,
                url: src,
                error: `Failed after ${attempts} attempts`,
                loadTime: Date.now() - startTime,
              });
            }
          };

          img.src = src;
        };

        attemptLoad();
      });
    },
    []
  );

  /**
   * Preload multiple images with progress tracking
   */
  const preloadImages = useCallback(
    async (
      urls: string[],
      options: PreloadOptions = {}
    ): Promise<PreloadResult[]> => {
      if (urls.length === 0) {
        return [];
      }

      setIsPreloading(true);
      setProgress({
        loaded: 0,
        total: urls.length,
        percentage: 0,
        completed: false,
        errors: [],
      });

      // Create abort controller for cancellation
      preloadAbortController.current = new AbortController();

      try {
        const results: PreloadResult[] = [];
        const errors: string[] = [];

        // Process images in batches to avoid overwhelming the browser
        const batchSize = 5;
        for (let i = 0; i < urls.length; i += batchSize) {
          if (preloadAbortController.current?.signal.aborted) {
            break;
          }

          const batch = urls.slice(i, i + batchSize);
          const batchPromises = batch.map(url => preloadImage(url, options));

          const batchResults = await Promise.allSettled(batchPromises);

          batchResults.forEach((result, index) => {
            if (result.status === 'fulfilled') {
              results.push(result.value);
              if (!result.value.success && result.value.error) {
                errors.push(result.value.error);
              }
            } else {
              results.push({
                success: false,
                url: batch[index],
                error: result.reason?.message || 'Unknown error',
                loadTime: 0,
              });
              errors.push(result.reason?.message || 'Unknown error');
            }
          });

          // Update progress
          const loaded = Math.min(i + batchSize, urls.length);
          setProgress({
            loaded,
            total: urls.length,
            percentage: Math.round((loaded / urls.length) * 100),
            completed: loaded === urls.length,
            errors: [...errors],
          });
        }

        setProgress(prev => ({ ...prev, completed: true }));
        return results;
      } finally {
        setIsPreloading(false);
        preloadAbortController.current = null;
      }
    },
    [preloadImage]
  );

  /**
   * Cancel ongoing preloading
   */
  const cancelPreloading = useCallback(() => {
    if (preloadAbortController.current) {
      preloadAbortController.current.abort();
      setIsPreloading(false);
    }
  }, []);

  /**
   * Preload critical assets for the chess game
   */
  const preloadGameAssets = useCallback(async () => {
    const criticalAssets = [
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

    return preloadImages(criticalAssets, { priority: 'high' });
  }, [preloadImages]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelPreloading();
    };
  }, [cancelPreloading]);

  return {
    preloadImage,
    preloadImages,
    preloadGameAssets,
    cancelPreloading,
    isPreloading,
    progress,
  };
}
