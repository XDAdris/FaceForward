import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MetricMeta, severityLabel } from '@/analysis/metrics';
import { colors, radius, typography } from '@/theme';
import { TrendDirection } from '@/types';

interface MetricBarProps {
  meta: MetricMeta;
  /** 0–100 severity (higher = worse). */
  value: number;
  /** Optional change vs. previous (severity points; negative = improved). */
  change?: number;
  direction?: TrendDirection;
}

/** Horizontal severity bar for a single skin metric, with optional trend tag. */
export function MetricBar({ meta, value, change, direction }: MetricBarProps) {
  const pct = Math.max(0, Math.min(100, value));

  let tag: { text: string; color: string; bg: string } | null = null;
  if (change !== undefined && direction && direction !== 'stable') {
    const improving = direction === 'improving';
    tag = {
      // Severity down = improvement → show as a downward number.
      text: `${change > 0 ? '+' : ''}${Math.round(change)}`,
      color: improving ? colors.good : colors.bad,
      bg: improving ? colors.goodSoft : colors.badSoft,
    };
  }

  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <Text style={styles.label}>{meta.label}</Text>
        <View style={styles.right}>
          <Text style={styles.severity}>{severityLabel(value)}</Text>
          {tag && (
            <View style={[styles.tag, { backgroundColor: tag.bg }]}>
              <Text style={[styles.tagText, { color: tag.color }]}>{tag.text}</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.track}>
        <View
          style={[styles.fill, { width: `${pct}%`, backgroundColor: meta.color }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginBottom: 14 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: { ...typography.bodyStrong, color: colors.ink },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  severity: { ...typography.caption, color: colors.inkSoft },
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  tagText: { ...typography.micro },
  track: {
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  fill: { height: '100%', borderRadius: radius.pill },
});
