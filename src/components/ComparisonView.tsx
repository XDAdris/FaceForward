import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { computeDeltas } from '@/analysis/deltas';
import { METRIC_META } from '@/analysis/metrics';
import { colors, radius, spacing, typography } from '@/theme';
import { CheckIn } from '@/types';
import { dayNumber, formatDate } from '@/utils/format';
import { PhotoThumb } from './PhotoThumb';

interface ComparisonViewProps {
  before: CheckIn;
  after: CheckIn;
  baselineTs: number;
  photoSize: number;
}

/** Side-by-side before/after photos with a per-metric improvement readout. */
export function ComparisonView({ before, after, baselineTs, photoSize }: ComparisonViewProps) {
  const deltas = computeDeltas(before, after);
  const scoreChange = after.overallScore - before.overallScore;

  return (
    <View>
      <View style={styles.photos}>
        <View style={styles.photoCol}>
          <PhotoThumb uri={before.photoUri} size={photoSize} rounded={radius.md} />
          <Text style={styles.dayLabel}>Day {dayNumber(before.timestamp, baselineTs)}</Text>
          <Text style={styles.dateLabel}>{formatDate(before.timestamp)}</Text>
          <Text style={styles.scoreLabel}>Score {before.overallScore}</Text>
        </View>

        <View style={styles.arrowCol}>
          <Text style={styles.arrow}>→</Text>
        </View>

        <View style={styles.photoCol}>
          <PhotoThumb uri={after.photoUri} size={photoSize} rounded={radius.md} />
          <Text style={styles.dayLabel}>Day {dayNumber(after.timestamp, baselineTs)}</Text>
          <Text style={styles.dateLabel}>{formatDate(after.timestamp)}</Text>
          <Text style={styles.scoreLabel}>Score {after.overallScore}</Text>
        </View>
      </View>

      <View
        style={[
          styles.scoreBanner,
          { backgroundColor: scoreChange >= 0 ? colors.goodSoft : colors.badSoft },
        ]}
      >
        <Text
          style={[
            styles.scoreBannerText,
            { color: scoreChange >= 0 ? colors.good : colors.bad },
          ]}
        >
          {scoreChange >= 0 ? '▲' : '▼'} Overall score{' '}
          {scoreChange >= 0 ? 'up' : 'down'} {Math.abs(scoreChange)} points
        </Text>
      </View>

      <View style={styles.deltaList}>
        {deltas.map((d) => {
          const meta = METRIC_META[d.key];
          const improving = d.direction === 'improving';
          const stable = d.direction === 'stable';
          const color = stable ? colors.inkSoft : improving ? colors.good : colors.bad;
          const pct = Math.round(Math.abs(d.percent));
          const text = stable
            ? 'No change'
            : `${improving ? 'down' : 'up'} ${pct}%`;
          return (
            <View key={d.key} style={styles.deltaRow}>
              <View style={[styles.dot, { backgroundColor: meta.color }]} />
              <Text style={styles.deltaLabel}>{meta.label}</Text>
              <Text style={styles.deltaValues}>
                {d.previous} → {d.current}
              </Text>
              <Text style={[styles.deltaChange, { color }]}>{text}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  photos: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  photoCol: { alignItems: 'center', flex: 1 },
  arrowCol: { width: 28, alignItems: 'center', justifyContent: 'center', paddingTop: 40 },
  arrow: { fontSize: 20, color: colors.inkFaint },
  dayLabel: { ...typography.bodyStrong, color: colors.ink, marginTop: spacing.sm },
  dateLabel: { ...typography.micro, color: colors.inkFaint, marginTop: 1 },
  scoreLabel: { ...typography.caption, color: colors.accent, marginTop: 2 },
  scoreBanner: {
    marginTop: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  scoreBannerText: { ...typography.bodyStrong },
  deltaList: { marginTop: spacing.lg, gap: 10 },
  deltaRow: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, marginRight: spacing.sm },
  deltaLabel: { ...typography.body, color: colors.ink, width: 92 },
  deltaValues: { ...typography.caption, color: colors.inkSoft, flex: 1 },
  deltaChange: { ...typography.bodyStrong },
});
