import { CheckIn, MetricDelta, MetricKey, METRIC_KEYS, TrendDirection, UpdateLine } from '@/types';
import { METRIC_META } from './metrics';

/**
 * Threshold (in severity points) below which a change is "noise" and we call
 * the metric stable rather than improving/worsening.
 */
const STABLE_THRESHOLD = 3;

function directionFor(change: number): TrendDirection {
  // change = current - previous; lower severity is better.
  if (change <= -STABLE_THRESHOLD) return 'improving';
  if (change >= STABLE_THRESHOLD) return 'worsening';
  return 'stable';
}

export function metricDelta(
  key: MetricKey,
  previous: number,
  current: number,
): MetricDelta {
  const change = current - previous;
  const percent = previous > 0 ? (change / previous) * 100 : 0;
  return { key, previous, current, change, percent, direction: directionFor(change) };
}

/** All per-metric deltas between two check-ins. */
export function computeDeltas(prev: CheckIn, curr: CheckIn): MetricDelta[] {
  return METRIC_KEYS.map((key) => metricDelta(key, prev.metrics[key], curr.metrics[key]));
}

/**
 * Turn raw deltas into the short, friendly update lines that headline the
 * result screen — e.g. "Acne down 19%", "Redness improving".
 */
export function metricUpdateLines(deltas: MetricDelta[]): UpdateLine[] {
  return deltas
    .filter((d) => d.direction !== 'stable')
    .sort((a, b) => Math.abs(b.percent) - Math.abs(a.percent))
    .map((d) => {
      const meta = METRIC_META[d.key];
      const pct = Math.abs(Math.round(d.percent));
      // Improvement = severity went down.
      if (d.direction === 'improving') {
        const verb = pct >= 8 ? `down ${pct}%` : 'improving';
        return {
          text: capitalize(`${meta.label} ${verb}`),
          direction: 'improving' as const,
          key: d.key,
        };
      }
      const verb = pct >= 8 ? `up ${pct}%` : 'flaring up';
      return {
        text: capitalize(`${meta.label} ${verb}`),
        direction: 'worsening' as const,
        key: d.key,
      };
    });
}

/**
 * The full set of updates shown after a check-in: AI comparison notes
 * ("new breakout on chin", "left cheek healing faster") first, then the
 * metric-derived lines. Falls back gracefully when there's no AI commentary.
 */
export function buildUpdates(prev: CheckIn, curr: CheckIn): UpdateLine[] {
  const deltas = computeDeltas(prev, curr);
  const metricLines = metricUpdateLines(deltas);

  const aiLines: UpdateLine[] = curr.comparisonNotes.map((note) => ({
    text: note,
    direction: classifyNote(note),
  }));

  const combined = [...aiLines, ...metricLines];
  if (combined.length === 0) {
    combined.push({ text: 'Holding steady — no major changes since last time.', direction: 'stable' });
  }
  return combined;
}

/** Best-effort sentiment for a free-text AI note, for coloring the chip. */
function classifyNote(note: string): TrendDirection {
  const t = note.toLowerCase();
  const positive = ['heal', 'improv', 'clear', 'fad', 'reduc', 'calm', 'better', 'less', 'down', 'smooth'];
  const negative = ['breakout', 'new ', 'flare', 'worse', 'increas', 'more ', 'irritat', 'inflam', 'spot appear'];
  if (positive.some((w) => t.includes(w))) return 'improving';
  if (negative.some((w) => t.includes(w))) return 'worsening';
  return 'stable';
}

/** One-line headline summarizing the day's net movement. */
export function headlineForDeltas(deltas: MetricDelta[]): { text: string; direction: TrendDirection } {
  const improving = deltas.filter((d) => d.direction === 'improving').length;
  const worsening = deltas.filter((d) => d.direction === 'worsening').length;
  if (improving === 0 && worsening === 0) {
    return { text: 'Your skin is holding steady today.', direction: 'stable' };
  }
  if (improving >= worsening) {
    return { text: `${improving} of 5 markers improved since last check-in.`, direction: 'improving' };
  }
  return { text: `${worsening} of 5 markers need attention today.`, direction: 'worsening' };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
