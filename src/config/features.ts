/**
 * Feature flags. Never true in production.
 * devTools is only on when running the dev server against the mock backend.
 */
export const FEATURES = {
  devTools:
    import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true',
} as const;

export type FeatureKey = keyof typeof FEATURES;

export function isFeatureEnabled(key: FeatureKey): boolean {
  return FEATURES[key];
}