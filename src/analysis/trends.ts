import { CheckIn, MetricKey, METRIC_KEYS, TrendDirection } from '@/types';
import { metricDelta } from './deltas';

const DAY_MS = 24 * 60 * 60 * 1000;

/** A point on a metric's trend line. */
export interface TrendPoint {
  timestamp: number;
  value: number;
}

/** A metric's series plus its net movement over the window. */
export interface MetricTrend {
  key: MetricKey;
  points: TrendPoint[];
  first: number;
  last: number;
  change: number; // last - first (severity)
  percent: number;
  direction: TrendDirection;
}

/** Overall health score series. */
export interface ScoreTrend {
  points: TrendPoint[];
  first: number;
  last: number;
  change: number;
  direction: TrendDirection;
}

/** Build a per-metric trend across the given (chronological) check-ins. */
export function metricTrend(checkIns: CheckIn[], key: MetricKey): MetricTrend {
  const points = checkIns.map((c) => ({ timestamp: c.timestamp, value: c.metrics[key] }));
  const first = points[0]?.value ?? 0;
  const last = points[points.length - 1]?.value ?? 0;
  const d = metricDelta(key, first, last);
  return { key, points, first, last, change: d.change, percent: d.percent, direction: d.direction };
}

export function allMetricTrends(checkIns: CheckIn[]): MetricTrend[] {
  return METRIC_KEYS.map((k) => metricTrend(checkIns, k));
}

export function scoreTrend(checkIns: CheckIn[]): ScoreTrend {
  const points = checkIns.map((c) => ({ timestamp: c.timestamp, value: c.overallScore }));
  const first = points[0]?.value ?? 0;
  const last = points[points.length - 1]?.value ?? 0;
  const change = last - first;
  // For score, higher is better, so the direction is the opposite sign of severity.
  const direction: TrendDirection =
    change >= 3 ? 'improving' : change <= -3 ? 'worsening' : 'stable';
  return { points, first, last, change, direction };
}

/** Check-ins sorted oldest → newest. */
export function chronological(checkIns: CheckIn[]): CheckIn[] {
  return [...checkIns].sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * A labeled pair of check-ins for the side-by-side comparison feature,
 * e.g. "Week 1 vs Week 4" or "Month 1 vs Month 3".
 */
export interface ComparisonPair {
  id: string;
  label: string;
  before: CheckIn;
  after: CheckIn;
}

/** Find the check-in closest to `targetTs`, within `toleranceDays`. */
function nearest(checkIns: CheckIn[], targetTs: number, toleranceDays: number): CheckIn | null {
  let best: CheckIn | null = null;
  let bestDist = Infinity;
  for (const c of checkIns) {
    const dist = Math.abs(c.timestamp - targetTs);
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  if (best && bestDist <= toleranceDays * DAY_MS) return best;
  return null;
}

/**
 * Suggest meaningful before/after pairs from the history. We always offer
 * "first vs latest"; then add week- and month-based pairs when the timeline
 * is long enough and we have photos near those marks.
 */
export function suggestComparisons(checkIns: CheckIn[]): ComparisonPair[] {
  const sorted = chronological(checkIns);
  if (sorted.length < 2) return [];

  const baseline = sorted[0];
  const latest = sorted[sorted.length - 1];
  const spanDays = (latest.timestamp - baseline.timestamp) / DAY_MS;

  const pairs: ComparisonPair[] = [];
  const seen = new Set<string>();

  const add = (label: string, before: CheckIn | null, after: CheckIn | null) => {
    if (!before || !after || before.id === after.id) return;
    const key = `${before.id}->${after.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    pairs.push({ id: `${label}-${key}`, label, before, after });
  };

  // Week 1 vs Week 4 (≈ day 0 vs day 21), when the timeline reaches ~4 weeks.
  if (spanDays >= 21) {
    const wk1 = nearest(sorted, baseline.timestamp, 3);
    const wk4 = nearest(sorted, baseline.timestamp + 21 * DAY_MS, 5);
    add('Week 1 vs Week 4', wk1, wk4);
  }

  // Month 1 vs Month 3 (≈ day 0 vs day 60), when the timeline reaches ~3 months.
  if (spanDays >= 60) {
    const m1 = nearest(sorted, baseline.timestamp, 5);
    const m3 = nearest(sorted, baseline.timestamp + 60 * DAY_MS, 10);
    add('Month 1 vs Month 3', m1, m3);
  }

  // Always offer the full-journey comparison.
  add('Baseline vs Latest', baseline, latest);

  return pairs;
}

/**
 * Build a 7-day weekly summary: average score and per-metric averages for the
 * most recent week vs the prior week.
 */
export interface WeeklySummary {
  hasPriorWeek: boolean;
  thisWeekCount: number;
  scoreThisWeek: number;
  scoreLastWeek: number;
  metricAverages: Record<MetricKey, { thisWeek: number; lastWeek: number }>;
}

export function weeklySummary(checkIns: CheckIn[], now: number = Date.now()): WeeklySummary {
  const thisWeekStart = now - 7 * DAY_MS;
  const lastWeekStart = now - 14 * DAY_MS;

  const thisWeek = checkIns.filter((c) => c.timestamp >= thisWeekStart);
  const lastWeek = checkIns.filter(
    (c) => c.timestamp >= lastWeekStart && c.timestamp < thisWeekStart,
  );

  const avg = (items: CheckIn[], pick: (c: CheckIn) => number) =>
    items.length ? items.reduce((s, c) => s + pick(c), 0) / items.length : 0;

  const metricAverages = {} as Record<MetricKey, { thisWeek: number; lastWeek: number }>;
  for (const key of METRIC_KEYS) {
    metricAverages[key] = {
      thisWeek: Math.round(avg(thisWeek, (c) => c.metrics[key])),
      lastWeek: Math.round(avg(lastWeek, (c) => c.metrics[key])),
    };
  }

  return {
    hasPriorWeek: lastWeek.length > 0,
    thisWeekCount: thisWeek.length,
    scoreThisWeek: Math.round(avg(thisWeek, (c) => c.overallScore)),
    scoreLastWeek: Math.round(avg(lastWeek, (c) => c.overallScore)),
    metricAverages,
  };
}
