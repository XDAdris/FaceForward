import { colors } from '@/theme';
import { MetricKey, METRIC_KEYS } from '@/types';

/** Display metadata for each tracked condition. */
export interface MetricMeta {
  key: MetricKey;
  label: string;
  /** Short noun used inside update sentences, e.g. "acne". */
  noun: string;
  /** Accent color used for bars/charts of this metric. */
  color: string;
  blurb: string;
}

export const METRIC_META: Record<MetricKey, MetricMeta> = {
  acne: {
    key: 'acne',
    label: 'Acne',
    noun: 'acne',
    color: '#D9694C',
    blurb: 'Active breakouts, whiteheads and inflamed spots.',
  },
  redness: {
    key: 'redness',
    label: 'Redness',
    noun: 'redness',
    color: '#E08A6B',
    blurb: 'Irritation, flushing and inflammation.',
  },
  darkSpots: {
    key: 'darkSpots',
    label: 'Dark spots',
    noun: 'dark spots',
    color: '#9C6B4A',
    blurb: 'Post-acne marks and uneven pigmentation.',
  },
  oiliness: {
    key: 'oiliness',
    label: 'Oiliness',
    noun: 'oiliness',
    color: '#C9A227',
    blurb: 'Shine and excess sebum, especially the T-zone.',
  },
  texture: {
    key: 'texture',
    label: 'Texture',
    noun: 'texture',
    color: '#6B8E9C',
    blurb: 'Smoothness, bumps and enlarged pores.',
  },
};

export const orderedMetricMeta: MetricMeta[] = METRIC_KEYS.map((k) => METRIC_META[k]);

/** Map a 0–100 severity to a qualitative band. */
export function severityBand(value: number): 'clear' | 'mild' | 'moderate' | 'high' {
  if (value < 20) return 'clear';
  if (value < 45) return 'mild';
  if (value < 70) return 'moderate';
  return 'high';
}

export function severityLabel(value: number): string {
  switch (severityBand(value)) {
    case 'clear':
      return 'Clear';
    case 'mild':
      return 'Mild';
    case 'moderate':
      return 'Moderate';
    case 'high':
      return 'High';
  }
}

/** Color for an overall health score (higher = better). */
export function scoreColor(score: number): string {
  if (score >= 75) return colors.good;
  if (score >= 50) return colors.neutral;
  return colors.bad;
}

export function scoreLabel(score: number): string {
  if (score >= 85) return 'Excellent';
  if (score >= 75) return 'Great';
  if (score >= 60) return 'Good';
  if (score >= 45) return 'Fair';
  return 'Needs care';
}

/**
 * Derive an overall 0–100 health score from severities. Weighted so that
 * acne and redness (the things people notice day-to-day) move it the most.
 * Used as a fallback when an analyzer doesn't supply its own overallScore.
 */
export function deriveOverallScore(metrics: Record<MetricKey, number>): number {
  const weights: Record<MetricKey, number> = {
    acne: 0.3,
    redness: 0.25,
    darkSpots: 0.15,
    oiliness: 0.1,
    texture: 0.2,
  };
  const weightedSeverity = METRIC_KEYS.reduce(
    (sum, k) => sum + metrics[k] * weights[k],
    0,
  );
  return Math.round(clamp(100 - weightedSeverity, 0, 100));
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
