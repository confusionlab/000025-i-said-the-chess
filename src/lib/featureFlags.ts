/**
 * Feature flags configuration
 * Supports both environment variables and Convex database flags
 */

export interface FeatureFlag {
  key: string;
  enabled: boolean;
  description?: string;
  environment?: 'development' | 'staging' | 'production';
  createdAt?: Date;
  updatedAt?: Date;
}

// Environment-based feature flags
const getEnvFlag = (key: string, defaultValue = false): boolean => {
  const value = process.env[`NEXT_PUBLIC_FEATURE_${key.toUpperCase()}`];
  if (value === undefined) return defaultValue;
  return value === 'true' || value === '1';
};

// Default feature flags from environment
export const envFeatureFlags = {
  // Development features
  enableDebugMode: getEnvFlag(
    'DEBUG_MODE',
    process.env.NODE_ENV === 'development'
  ),
  enableDevTools: getEnvFlag(
    'DEV_TOOLS',
    process.env.NODE_ENV === 'development'
  ),

  // Game features
  enableCustomPieces: getEnvFlag('CUSTOM_PIECES', true),
  enableCustomBoards: getEnvFlag('CUSTOM_BOARDS', true),
  enableEffects: getEnvFlag('EFFECTS', true),
  enablePromotion: getEnvFlag('PROMOTION', true),

  // UI features
  enableAnimations: getEnvFlag('ANIMATIONS', true),
  enableSound: getEnvFlag('SOUND', false),
  enableHapticFeedback: getEnvFlag('HAPTIC_FEEDBACK', false),

  // Experimental features
  enableOfflineMode: getEnvFlag('OFFLINE_MODE', false),
  enableMultiplayer: getEnvFlag('MULTIPLAYER', false),
  enableAI: getEnvFlag('AI', false),

  // Performance features
  enableCaching: getEnvFlag('CACHING', true),
  enableLazyLoading: getEnvFlag('LAZY_LOADING', true),
} as const;

// Type for environment feature flags
export type EnvFeatureFlags = typeof envFeatureFlags;

// Feature flag utility functions
export const isFeatureEnabled = (flag: keyof EnvFeatureFlags): boolean => {
  return envFeatureFlags[flag];
};

export const getFeatureFlag = (flag: keyof EnvFeatureFlags): boolean => {
  return envFeatureFlags[flag];
};

// Runtime feature flag checker (for Convex flags)
export const checkFeatureFlag = async (
  flagKey: string,
  fallback = false
): Promise<boolean> => {
  // This will be implemented when Convex is set up
  // For now, return the environment flag or fallback
  const envKey = flagKey.toUpperCase() as keyof EnvFeatureFlags;
  if (envKey in envFeatureFlags) {
    return envFeatureFlags[envKey];
  }
  return fallback;
};

// Feature flag hook for React components
export const useFeatureFlag = (flag: keyof EnvFeatureFlags): boolean => {
  return envFeatureFlags[flag];
};

// Development helper to list all flags
export const getAllFeatureFlags = (): Record<string, boolean> => {
  return { ...envFeatureFlags };
};
