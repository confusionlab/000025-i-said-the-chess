'use client';

import { useImagePreloader } from '@/hooks/useImagePreloader';
import { useAssetPreloader } from '@/hooks/useAssetPreloader';

/**
 * Asset Preloader Component
 *
 * Preloads critical game assets on app startup to improve performance
 * and reduce loading times during navigation.
 */
export default function AssetPreloader() {
  const { isPreloading, progress } = useImagePreloader();

  // Use the asset preloader hook which handles all the logic
  useAssetPreloader();

  // Show loading indicator in development
  if (process.env.NODE_ENV === 'development' && isPreloading) {
    return (
      <div className="fixed top-4 right-4 z-50 rounded bg-black/80 px-3 py-2 text-sm text-white">
        Preloading assets: {progress.percentage}%
        {progress.errors.length > 0 && (
          <div className="mt-1 text-xs text-red-300">
            {progress.errors.length} errors
          </div>
        )}
      </div>
    );
  }

  return null;
}
