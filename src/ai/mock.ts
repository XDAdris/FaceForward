import { AnalysisResult, ConcernLevel, METRIC_KEYS, SkinMetrics } from '@/types';
import { clamp, deriveOverallScore, METRIC_META } from '@/analysis/metrics';

/**
 * Deterministic local analyzer used when no backend is configured (or when the
 * backend is unreachable). It produces plausible, gently-trending numbers so
 * the entire app — baseline, daily updates, weekly trends, comparisons —
 * works end-to-end offline and in demos.
 *
 * It is NOT real computer vision: it derives a stable seed from the photo uri
 * and nudges each metric toward improvement over time, with a little noise.
 */

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Small deterministic PRNG (mulberry32). */
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function baselineMetrics(seed: number): SkinMetrics {
  const rnd = mulberry32(seed);
  return {
    acne: Math.round(35 + rnd() * 35),
    redness: Math.round(30 + rnd() * 30),
    darkSpots: Math.round(25 + rnd() * 30),
    oiliness: Math.round(40 + rnd() * 30),
    texture: Math.round(30 + rnd() * 30),
  };
}

const REGIONS = ['forehead', 'left cheek', 'right cheek', 'chin', 'nose', 'jawline'];

function pickConcern(value: number): ConcernLevel {
  if (value < 20) return 'clear';
  if (value < 45) return 'mild';
  if (value < 70) return 'moderate';
  return 'significant';
}

export function mockAnalyze(params: {
  imageKey: string;
  previousMetrics?: SkinMetrics;
  isBaseline: boolean;
}): AnalysisResult {
  const seed = hashString(params.imageKey);
  const rnd = mulberry32(seed ^ 0x9e3779b9);

  let metrics: SkinMetrics;
  if (params.isBaseline || !params.previousMetrics) {
    metrics = baselineMetrics(seed);
  } else {
    // Trend each metric gently downward (improving) with per-photo noise.
    const prev = params.previousMetrics;
    metrics = {} as SkinMetrics;
    for (const key of METRIC_KEYS) {
      const drift = -2.2 + (rnd() - 0.5) * 9; // mostly improving, sometimes a flare
      metrics[key] = clamp(Math.round(prev[key] + drift), 4, 96);
    }
  }

  const overallScore = deriveOverallScore(metrics);

  // Build region observations from the two or three highest-severity areas.
  const ranked = METRIC_KEYS.map((k) => ({ k, v: metrics[k] })).sort((a, b) => b.v - a.v);
  const regions = ranked.slice(0, 2).map((entry, i) => {
    const region = REGIONS[(seed + i) % REGIONS.length];
    const meta = METRIC_META[entry.k];
    return {
      region,
      note: `${meta.label} most noticeable here (${entry.v}/100).`,
      concern: pickConcern(entry.v),
    };
  });

  const summary = params.isBaseline
    ? 'Baseline captured. This is the reference every future check-in is compared against.'
    : `Overall skin health is ${overallScore}/100. ${ranked[0].v > 55 ? `Keep an eye on ${METRIC_META[ranked[0].k].noun}.` : 'Most markers are in a healthy range.'}`;

  const observations = [
    `${METRIC_META[ranked[0].k].label.toLowerCase() === 'acne' ? 'Active' : 'Primary'} concern: ${METRIC_META[ranked[0].k].noun}.`,
    `Clearest area: ${METRIC_META[ranked[ranked.length - 1].k].noun} looks well controlled.`,
  ];

  // Comparative notes (only when we have a prior baseline of metrics).
  const comparisonNotes: string[] = [];
  if (!params.isBaseline && params.previousMetrics) {
    const prev = params.previousMetrics;
    for (const { k } of ranked) {
      const delta = metrics[k] - prev[k];
      if (delta <= -5) {
        const region = REGIONS[(seed + k.length) % REGIONS.length];
        comparisonNotes.push(`${cap(region)} ${METRIC_META[k].noun} healing faster.`);
      } else if (delta >= 6) {
        const region = REGIONS[(seed + k.length + 3) % REGIONS.length];
        comparisonNotes.push(`New ${METRIC_META[k].noun} flare on ${region}.`);
      }
      if (comparisonNotes.length >= 2) break;
    }
  }

  return {
    metrics,
    overallScore,
    summary,
    observations,
    regions,
    comparisonNotes,
    source: 'mock',
  };
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
