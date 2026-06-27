import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Card } from '@/components/Card';
import { ComparisonView } from '@/components/ComparisonView';
import { useCheckIns } from '@/context/CheckInContext';
import { suggestComparisons } from '@/analysis/trends';
import { colors, radius, spacing, typography } from '@/theme';
import { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Compare'>;

export function CompareScreen({ route }: Props) {
  const { width } = useWindowDimensions();
  const { ordered, baseline } = useCheckIns();
  const pairs = useMemo(() => suggestComparisons(ordered), [ordered]);

  const initial = route.params?.pairId
    ? pairs.findIndex((p) => p.id === route.params?.pairId)
    : 0;
  const [selected, setSelected] = useState(initial >= 0 ? initial : 0);

  if (pairs.length === 0 || !baseline) {
    return (
      <View style={styles.flex}>
        <Card style={styles.empty}>
          <Text style={styles.emptyText}>
            You need at least two check-ins to compare. Keep taking daily photos!
          </Text>
        </Card>
      </View>
    );
  }

  const pair = pairs[Math.min(selected, pairs.length - 1)];
  // Photo column width: roughly two columns inside a padded card.
  const photoSize = Math.min(150, (width - spacing.lg * 2 - spacing.lg * 2 - 28) / 2);

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
      {pairs.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {pairs.map((p, i) => {
            const active = i === selected;
            return (
              <Pressable
                key={p.id}
                onPress={() => setSelected(i)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Card>
        <Text style={styles.title}>{pair.label}</Text>
        <ComparisonView
          before={pair.before}
          after={pair.after}
          baselineTs={baseline.timestamp}
          photoSize={photoSize}
        />
      </Card>

      {pair.after.comparisonNotes.length > 0 && (
        <Card>
          <Text style={styles.notesTitle}>AI notes</Text>
          {pair.after.comparisonNotes.map((n, i) => (
            <View key={i} style={styles.noteRow}>
              <Text style={styles.noteBullet}>•</Text>
              <Text style={styles.noteText}>{n}</Text>
            </View>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  empty: { marginTop: spacing.lg },
  emptyText: { ...typography.body, color: colors.inkSoft, textAlign: 'center', lineHeight: 22 },
  chips: { gap: spacing.sm, paddingRight: spacing.lg },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { ...typography.caption, color: colors.inkSoft },
  chipTextActive: { color: '#fff' },
  title: { ...typography.heading, color: colors.ink, marginBottom: spacing.lg, textAlign: 'center' },
  notesTitle: { ...typography.heading, color: colors.ink, marginBottom: spacing.sm },
  noteRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  noteBullet: { ...typography.body, color: colors.accent },
  noteText: { ...typography.body, color: colors.inkSoft, flex: 1, lineHeight: 21 },
});
