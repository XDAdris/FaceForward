/**
 * Core domain types for FaceForward.
 *
 * Metric convention: every value in `SkinMetrics` is a 0–100 *severity* score
 * where **higher = worse** (more acne, more redness, rougher texture, etc.).
 * `overallScore` is the inverse — a 0–100 *skin health* score where
 * **higher = better**. Keeping the two directions explicit avoids sign bugs
 * when we compute trends and improvements.
 */

export type MetricKey = 'acne' | 'redness' | 'darkSpots' | 'oiliness' | 'texture';

export const METRIC_KEYS: MetricKey[] = [
  'acne',
  'redness',
  'darkSpots',
  'oiliness',
  'texture',
];

/** 0–100 severity per condition (higher = worse). */
export type SkinMetrics = Record<MetricKey, number>;

export type ConcernLevel = 'clear' | 'mild' | 'moderate' | 'significant';

/** A localized note about a region of the face (e.g. chin, left cheek). */
export interface RegionObservation {
  region: string;
  note: string;
  concern: ConcernLevel;
}

/**
 * The raw result of analyzing a single photo. Returned by the AI backend
 * (or the mock analyzer) and stored, denormalized, on each `CheckIn`.
 */
export interface AnalysisResult {
  metrics: SkinMetrics;
  /** 0–100 overall skin health (higher = better). */
  overallScore: number;
  summary: string;
  observations: string[];
  regions: RegionObservation[];
  /** Comparative notes vs. the previous photo, when one was provided. */
  comparisonNotes: string[];
  /** Which analyzer produced this result. */
  source: 'ai' | 'mock';
}

/** A single day's skin check-in: the photo plus its analysis. */
export interface CheckIn {
  id: string;
  timestamp: number; // ms since epoch
  photoUri: string; // local file:// uri
  metrics: SkinMetrics;
  overallScore: number;
  summary: string;
  observations: string[];
  regions: RegionObservation[];
  comparisonNotes: string[];
  source: 'ai' | 'mock';
  /** True for the very first check-in, which establishes the baseline. */
  isBaseline: boolean;
}

/** Direction of change for a metric between two check-ins. */
export type TrendDirection = 'improving' | 'worsening' | 'stable';

/** Per-metric delta between two check-ins. */
export interface MetricDelta {
  key: MetricKey;
  previous: number;
  current: number;
  /** current - previous (severity points). Negative = improvement. */
  change: number;
  /** Percent change relative to previous severity. */
  percent: number;
  direction: TrendDirection;
}

/** A short, human-readable update line, e.g. "Acne down 19%". */
export interface UpdateLine {
  text: string;
  direction: TrendDirection;
  /** Optional metric this update relates to, for coloring/icons. */
  key?: MetricKey;
}
