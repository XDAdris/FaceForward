import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Card } from '@/components/Card';
import { TrendChart } from '@/components/TrendChart';
import { useCheckIns } from '@/context/CheckInContext';
import { METRIC_META, scoreColor } from '@/analysis/metrics';
import {
  allMetricTrends,
  scoreTrend,
  suggestComparisons,
  weeklySummary,
} from '@/analysis/trends';
import { colors, radius, spacing, typography } from '@/theme';
import { TrendDirection } from '@/types';
import { RootStackParamList, TabParamList } from '@/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Trends'>,
  NativeStackScreenProps<RootStackParamList>
>;

function dirColor(d: TrendDirection): string {
  return d === 'improving' ? colors.good : d === 'worsening' ? colors.bad : colors.inkSoft;
}
function dirArrow(d: TrendDirection): string {
  return d === 'improving' ? '↓' : d === 'worsening' ? '↑' : '→';
}

export function ReportScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { ordered } = useCheckIns();

  const chartWidth = width - spacing.lg * 2 - spacing.lg * 2;

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}
    >
      <View style={styles.header}>
        <Text style={styles.kicker}>TRENDS</Text>
        <Text style={styles.title}>Weekly report</Text>
      </View>

      {ordered.length < 2 ? (
        <Card style={styles.empty}>
          <Text style={styles.emptyGlyph}>📈</Text>
          <Text style={styles.emptyTitle}>A little more data</Text>
          <Text style={styles.emptyBody}>
            Trends and side-by-side comparisons unlock after your second check-in. Take a photo
            each day and watch the lines take shape.
          </Text>
        </Card>
      ) : (
        <TrendsBody navigation={navigation} chartWidth={chartWidth} ordered={ordered} />
      )}
    </ScrollView>
  );
}

function TrendsBody({
  navigation,
  chartWidth,
  ordered,
}: {
  navigation: Props['navigation'];
  chartWidth: number;
  ordered: ReturnType<typeof useCheckIns>['ordered'];
}) {
  const week = weeklySummary(ordered);
  const sTrend = scoreTrend(ordered);
  const trends = allMetricTrends(ordered);
  const comparisons = suggestComparisons(ordered);

  return (
    <>
      {/* Score trend */}
      <Card>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Overall skin health</Text>
            <Text style={styles.sectionSub}>Higher is better</Text>
          </View>
          <Text style={[styles.trendTag, { color: dirColor(sTrend.direction) }]}>
            {dirArrow(sTrend.direction)} {sTrend.first} → {sTrend.last}
          </Text>
        </View>
        <TrendChart
          points={sTrend.points}
          color={scoreColor(sTrend.last)}
          width={chartWidth}
          height={120}
        />
      </Card>

      {/* Weekly snapshot */}
      <Card>
        <Text style={styles.sectionTitle}>This week</Text>
        {week.thisWeekCount === 0 ? (
          <Text style={styles.sectionSub}>No check-ins in the last 7 days.</Text>
        ) : (
          <View style={styles.weekGrid}>
            <View style={styles.weekStat}>
              <Text style={[styles.weekNum, { color: scoreColor(week.scoreThisWeek) }]}>
                {week.scoreThisWeek}
              </Text>
              <Text style={styles.weekLabel}>avg score</Text>
              {week.hasPriorWeek && (
                <Text style={styles.weekDelta}>
                  {fmtDelta(week.scoreThisWeek - week.scoreLastWeek)} vs last week
                </Text>
              )}
            </View>
            <View style={styles.weekStat}>
              <Text style={styles.weekNum}>{week.thisWeekCount}</Text>
              <Text style={styles.weekLabel}>check-ins</Text>
            </View>
          </View>
        )}
      </Card>

      {/* Per-metric trends */}
      <Card>
        <Text style={styles.sectionTitle}>Condition trends</Text>
        <Text style={styles.sectionSub}>Lower lines mean clearer skin</Text>
        <View style={{ marginTop: spacing.md, gap: spacing.lg }}>
          {trends.map((t) => {
            const meta = METRIC_META[t.key];
            return (
              <View key={t.key}>
                <View style={styles.metricTrendHeader}>
                  <View style={styles.metricNameRow}>
                    <View style={[styles.dot, { backgroundColor: meta.color }]} />
                    <Text style={styles.metricName}>{meta.label}</Text>
                  </View>
                  <Text style={[styles.trendTag, { color: dirColor(t.direction) }]}>
                    {dirArrow(t.direction)} {t.first} → {t.last}
                  </Text>
                </View>
                <TrendChart points={t.points} color={meta.color} width={chartWidth} height={84} />
              </View>
            );
          })}
        </View>
      </Card>

      {/* Comparisons */}
      {comparisons.length > 0 && (
        <Card>
          <Text style={styles.sectionTitle}>Side-by-side comparisons</Text>
          <Text style={styles.sectionSub}>See the difference at a glance</Text>
          <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
            {comparisons.map((pair) => (
              <Pressable
                key={pair.id}
                onPress={() => navigation.navigate('Compare', { pairId: pair.id })}
                style={styles.compareRow}
              >
                <View>
                  <Text style={styles.compareLabel}>{pair.label}</Text>
                  <Text style={styles.compareSub}>
                    Score {pair.before.overallScore} → {pair.after.overallScore}
                  </Text>
                </View>
                <Text style={styles.compareArrow}>→</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      )}
    </>
  );
}

function fmtDelta(n: number): string {
  if (n === 0) return 'no change';
  return `${n > 0 ? '+' : ''}${n}`;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  header: {},
  kicker: { ...typography.micro, color: colors.accent, letterSpacing: 1.5 },
  title: { ...typography.display, color: colors.ink, marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyGlyph: { fontSize: 40, marginBottom: spacing.sm },
  emptyTitle: { ...typography.title, color: colors.ink },
  emptyBody: { ...typography.body, color: colors.inkSoft, textAlign: 'center', marginTop: spacing.sm, lineHeight: 22 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  sectionTitle: { ...typography.heading, color: colors.ink },
  sectionSub: { ...typography.caption, color: colors.inkSoft, marginTop: 2 },
  trendTag: { ...typography.bodyStrong },
  weekGrid: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md },
  weekStat: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  weekNum: { fontSize: 30, fontWeight: '800', color: colors.ink },
  weekLabel: { ...typography.caption, color: colors.inkSoft, marginTop: 2 },
  weekDelta: { ...typography.micro, color: colors.inkFaint, marginTop: 4 },
  metricTrendHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  metricNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 9, height: 9, borderRadius: 5 },
  metricName: { ...typography.bodyStrong, color: colors.ink },
  compareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  compareLabel: { ...typography.bodyStrong, color: colors.ink },
  compareSub: { ...typography.caption, color: colors.inkSoft, marginTop: 2 },
  compareArrow: { fontSize: 18, color: colors.accent },
});
