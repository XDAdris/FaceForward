import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Card } from '@/components/Card';
import { PhotoThumb } from '@/components/PhotoThumb';
import { useCheckIns } from '@/context/CheckInContext';
import { metricUpdateLines, computeDeltas } from '@/analysis/deltas';
import { scoreColor } from '@/analysis/metrics';
import { colors, radius, spacing, typography } from '@/theme';
import { CheckIn } from '@/types';
import { dayNumber, relativeDay } from '@/utils/format';
import { RootStackParamList, TabParamList } from '@/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'History'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function HistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { checkIns, ordered, baseline } = useCheckIns();

  // Map id -> the chronologically previous check-in, to show day-over-day change.
  const prevById = new Map<string, CheckIn>();
  for (let i = 1; i < ordered.length; i++) {
    prevById.set(ordered[i].id, ordered[i - 1]);
  }

  return (
    <FlatList
      style={styles.flex}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}
      data={checkIns}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.kicker}>HISTORY</Text>
          <Text style={styles.title}>Your timeline</Text>
          <Text style={styles.subtitle}>
            {checkIns.length} check-in{checkIns.length === 1 ? '' : 's'} recorded
          </Text>
        </View>
      }
      ListEmptyComponent={
        <Card style={styles.empty}>
          <Text style={styles.emptyText}>
            No check-ins yet. Take your baseline photo from the Today tab to start your timeline.
          </Text>
        </Card>
      }
      renderItem={({ item }) => {
        const prev = prevById.get(item.id) ?? null;
        const topChange = prev ? metricUpdateLines(computeDeltas(prev, item))[0] : undefined;
        return (
          <Pressable onPress={() => navigation.navigate('Result', { checkInId: item.id })}>
            <Card style={styles.row}>
              <PhotoThumb uri={item.photoUri} size={64} />
              <View style={styles.rowBody}>
                <View style={styles.rowTop}>
                  <Text style={styles.rowDay}>
                    {item.isBaseline
                      ? 'Baseline'
                      : `Day ${baseline ? dayNumber(item.timestamp, baseline.timestamp) : '–'}`}
                  </Text>
                  <Text style={styles.rowDate}>{relativeDay(item.timestamp)}</Text>
                </View>
                {topChange ? (
                  <Text
                    style={[
                      styles.rowChange,
                      {
                        color:
                          topChange.direction === 'improving'
                            ? colors.good
                            : topChange.direction === 'worsening'
                              ? colors.bad
                              : colors.inkSoft,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {topChange.text}
                  </Text>
                ) : (
                  <Text style={styles.rowChange} numberOfLines={1}>
                    {item.isBaseline ? 'Reference photo' : 'No notable change'}
                  </Text>
                )}
              </View>
              <View style={styles.scorePill}>
                <Text style={[styles.scoreNum, { color: scoreColor(item.overallScore) }]}>
                  {item.overallScore}
                </Text>
                <Text style={styles.scoreCaption}>score</Text>
              </View>
            </Card>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  header: { marginBottom: spacing.xs },
  kicker: { ...typography.micro, color: colors.accent, letterSpacing: 1.5 },
  title: { ...typography.display, color: colors.ink, marginTop: 2 },
  subtitle: { ...typography.caption, color: colors.inkSoft, marginTop: 2 },
  empty: { marginTop: spacing.lg },
  emptyText: { ...typography.body, color: colors.inkSoft, lineHeight: 22, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowBody: { flex: 1 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  rowDay: { ...typography.heading, color: colors.ink },
  rowDate: { ...typography.micro, color: colors.inkFaint },
  rowChange: { ...typography.caption, marginTop: 3, color: colors.inkSoft },
  scorePill: {
    alignItems: 'center',
    minWidth: 48,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scoreNum: { fontSize: 20, fontWeight: '800' },
  scoreCaption: { ...typography.micro, color: colors.inkFaint },
});
