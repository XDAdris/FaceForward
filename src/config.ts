import Constants from 'expo-constants';

/**
 * Resolve the analysis backend URL.
 *
 * Priority:
 *   1. EXPO_PUBLIC_ANALYZE_URL env var (inlined at build time by Expo)
 *   2. expo.extra.analyzeUrl in app.json
 *   3. null → app uses the built-in mock analyzer
 */
function resolveAnalyzeUrl(): string | null {
  const fromEnv = process.env.EXPO_PUBLIC_ANALYZE_URL;
  if (fromEnv && fromEnv.trim().length > 0) return fromEnv.trim();

  const fromExtra = (Constants.expoConfig?.extra as { analyzeUrl?: string } | undefined)
    ?.analyzeUrl;
  if (fromExtra && fromExtra.trim().length > 0) return fromExtra.trim();

  return null;
}

export const config = {
  analyzeUrl: resolveAnalyzeUrl(),
  /** Network timeout for analysis requests (ms). */
  analyzeTimeoutMs: 60_000,
};

export const usingMockAnalyzer = config.analyzeUrl === null;
