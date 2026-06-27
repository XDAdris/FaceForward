import React, { useLayoutEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { MetricBar } from '@/components/MetricBar';
import { ScoreRing } from '@/components/ScoreRing';
import { UpdateList } from '@/components/UpdateCard';
import { PhotoThumb } from '@/components/PhotoThumb';
import { useCheckIns } from '@/context/CheckInContext';
import { buildUpdates, computeDeltas } from '@/analysis/deltas';
import { orderedMetricMeta } from '@/analysis/metrics';
import { colors, radius, spacing, typography } from '@/theme';
import { CheckIn, ConcernLevel } from '@/types';
import { dayNumber, formatDate, formatTime } from '@/utils/format';
import { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Result'>;

const CONCERN_COLOR: Record<ConcernLevel, string> = {
  clear: colors.good,
  mild: colors.neutral,
  moderate: '#C9772E',
  significant: colors.bad,
};

export function ResultScreen({ route, navigation }: Props) {
  const { checkInId, justCaptured } = route.params;
  const { ordered, baseline, removeCheckIn } = useCheckIns();

  const index = ordered.findIndex((c) => c.id === checkInId);
  const checkIn = index >= 0 ? ordered[index] : null;
  const previous = index > 0 ? ordered[index - 1] : null;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: justCaptured ? 'Your update' : 'Check-in',
    });
  }, [navigation, justCaptured]);

  if (!checkIn) {
    return (
      <View style={styles.flex}>
        <Text style={styles.missing}>This check-in is no longer available.</Text>
      </View>
    );
  }

  const updates = previous ? buildUpdates(previous, checkIn) : [];
  const deltas = previous ? computeDeltas(previous, checkIn) : null;
  const scoreDelta = previous ? checkIn.overallScore - previous.overallScore : undefined;

  const onDelete = async () => {
    await removeCheckIn(checkIn.id);
    navigation.popToTop();
  };

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
      <Card style={styles.heroCard}>
        <View style={styles.heroTop}>
          <PhotoThumb uri={checkIn.photoUri} size={92} />
          <View style={styles.heroMeta}>
            <Text style={styles.day}>
              {checkIn.isBaseline
                ? 'Baseline'
                : `Day ${baseline ? dayNumber(checkIn.timestamp, baseline.timestamp) : '–'}`}
            </Text>
            <Text style={styles.date}>{formatDate(checkIn.timestamp)}</Text>
            <Text style={styles.time}>{formatTime(checkIn.timestamp)}</Text>
            <View style={styles.sourceTag}>
              <Text style={styles.sourceText}>
                {checkIn.source === 'ai' ? 'AI vision' : 'Demo AI'}
              </Text>
            </View>
          </View>
          <ScoreRing score={checkIn.overallScore} delta={scoreDelta} size={104} />
        </View>
        <Text style={styles.summary}>{checkIn.summary}</Text>
      </Card>

      {updates.length > 0 && (
        <Card>
          <Text style={styles.sectionTitle}>What changed</Text>
          <UpdateList updates={updates} />
        </Card>
      )}

      <Card>
        <Text style={styles.sectionTitle}>Skin markers</Text>
        {orderedMetricMeta.map((meta) => {
          const d = deltas?.find((x) => x.key === meta.key);
          return (
            <MetricBar
              key={meta.key}
              meta={meta}
              value={checkIn.metrics[meta.key]}
              change={d?.change}
              direction={d?.direction}
            />
          );
        })}
      </Card>

      {checkIn.regions.length > 0 && <RegionCard checkIn={checkIn} />}

      {checkIn.observations.length > 0 && (
        <Card>
          <Text style={styles.sectionTitle}>Notes</Text>
          {checkIn.observations.map((o, i) => (
            <View key={i} style={styles.noteRow}>
              <Text style={styles.noteBullet}>•</Text>
              <Text style={styles.noteText}>{o}</Text>
            </View>
          ))}
        </Card>
      )}

      <Button
        label={justCaptured ? 'Done' : 'Back'}
        onPress={() => (justCaptured ? navigation.popToTop() : navigation.goBack())}
        style={{ marginTop: spacing.sm }}
      />
      <Button label="Delete this check-in" variant="ghost" onPress={onDelete} />
    </ScrollView>
  );
}

function RegionCard({ checkIn }: { checkIn: CheckIn }) {
  return (
    <Card>
      <Text style={styles.sectionTitle}>By region</Text>
      <View style={styles.regionList}>
        {checkIn.regions.map((r, i) => (
          <View key={i} style={styles.regionRow}>
            <View style={[styles.regionDot, { backgroundColor: CONCERN_COLOR[r.concern] }]} />
            <View style={styles.regionTextWrap}>
              <Text style={styles.regionName}>{capitalize(r.region)}</Text>
              <Text style={styles.regionNote}>{r.note}</Text>
            </View>
            <Text style={[styles.concern, { color: CONCERN_COLOR[r.concern] }]}>{r.concern}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  missing: { ...typography.body, color: colors.inkSoft, padding: spacing.xl },
  heroCard: {},
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heroMeta: { flex: 1 },
  day: { ...typography.title, color: colors.ink },
  date: { ...typography.caption, color: colors.inkSoft, marginTop: 2 },
  time: { ...typography.micro, color: colors.inkFaint, marginTop: 1 },
  sourceTag: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  sourceText: { ...typography.micro, color: colors.accent },
  summary: { ...typography.body, color: colors.inkSoft, marginTop: spacing.md, lineHeight: 22 },
  sectionTitle: { ...typography.heading, color: colors.ink, marginBottom: spacing.md },
  regionList: { gap: spacing.md },
  regionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  regionDot: { width: 10, height: 10, borderRadius: 5 },
  regionTextWrap: { flex: 1 },
  regionName: { ...typography.bodyStrong, color: colors.ink },
  regionNote: { ...typography.caption, color: colors.inkSoft, marginTop: 1 },
  concern: { ...typography.micro, textTransform: 'capitalize' },
  noteRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  noteBullet: { ...typography.body, color: colors.accent },
  noteText: { ...typography.body, color: colors.inkSoft, flex: 1, lineHeight: 21 },
});
