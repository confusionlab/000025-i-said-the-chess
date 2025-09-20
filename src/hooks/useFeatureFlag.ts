import { useQuery } from 'convex/react';

import { isFeatureEnabled, type EnvFeatureFlags } from '@/lib/featureFlags';

import { api } from '../../convex/_generated/api';

/**
 * Hook to check if a feature flag is enabled
 * First checks environment variables, then falls back to Convex database
 */
export const useFeatureFlag = (flagKey: string): boolean => {
  // Always call useQuery to maintain hook order
  const dbFlag = useQuery(api.featureFlags.isEnabled, { key: flagKey });

  // Check if it's an environment-based flag first
  const envKey = flagKey.toUpperCase() as keyof EnvFeatureFlags;
  if (envKey in isFeatureEnabled) {
    return isFeatureEnabled(envKey);
  }

  // Fall back to Convex database flag
  return dbFlag ?? false;
};

/**
 * Hook to get all feature flags for debugging
 */
export const useAllFeatureFlags = () => {
  const dbFlags = useQuery(api.featureFlags.list, {});
  return {
    env: isFeatureEnabled,
    db: dbFlags ?? [],
  };
};

/**
 * Hook to check multiple feature flags at once
 * Note: This hook always calls useQuery for consistency
 */
export const useFeatureFlags = (
  flagKeys: string[]
): Record<string, boolean> => {
  const results: Record<string, boolean> = {};

  // Always call useQuery for all keys to maintain hook order
  const dbFlags = useQuery(api.featureFlags.list, {});

  for (const key of flagKeys) {
    const envKey = key.toUpperCase() as keyof EnvFeatureFlags;
    if (envKey in isFeatureEnabled) {
      results[key] = isFeatureEnabled(envKey);
    } else {
      // Check database flags
      const dbFlag = dbFlags?.find(flag => flag.key === key);
      results[key] = dbFlag?.enabled ?? false;
    }
  }

  return results;
};
