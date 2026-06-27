import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';
import { TrendDirection, UpdateLine } from '@/types';

const ICON: Record<TrendDirection, string> = {
  improving: '↓',
  worsening: '↑',
  stable: '→',
};

function palette(direction: TrendDirection) {
  switch (direction) {
    case 'improving':
      return { fg: colors.good, bg: colors.goodSoft };
    case 'worsening':
      return { fg: colors.bad, bg: colors.badSoft };
    default:
      return { fg: colors.neutral, bg: colors.neutralSoft };
  }
}

/** A single update chip, e.g. "Acne down 19%" or "New breakout on chin". */
export function UpdatePill({ update }: { update: UpdateLine }) {
  const p = palette(update.direction);
  return (
    <View style={[styles.pill, { backgroundColor: p.bg }]}>
      <Text style={[styles.icon, { color: p.fg }]}>{ICON[update.direction]}</Text>
      <Text style={[styles.text, { color: p.fg }]}>{update.text}</Text>
    </View>
  );
}

/** Stacked list of the day's updates. */
export function UpdateList({ updates }: { updates: UpdateLine[] }) {
  return (
    <View style={styles.list}>
      {updates.map((u, i) => (
        <UpdatePill key={`${u.text}-${i}`} update={u} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    gap: spacing.sm,
  },
  icon: { fontSize: 16, fontWeight: '800', width: 16, textAlign: 'center' },
  text: { ...typography.bodyStrong, flex: 1 },
});
