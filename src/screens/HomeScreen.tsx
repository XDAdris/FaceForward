import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { MetricBar } from '@/components/MetricBar';
import { ScoreRing } from '@/components/ScoreRing';
import { UpdateList } from '@/components/UpdateCard';
import { PhotoThumb } from '@/components/PhotoThumb';
import { useCheckIns } from '@/context/CheckInContext';
import { orderedMetricMeta } from '@/analysis/metrics';
import { buildUpdates } from '@/analysis/deltas';
import { colors, spacing, typography } from '@/theme';
import { config } from '@/config';
import { relativeDay } from '@/utils/format';
import { RootStackParamList, TabParamList } from '@/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Today'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { latest, baseline, ordered, hasCheckedInToday, loading } = useCheckIns();

  if (loading) return <View style={styles.flex} />;

  const previous = ordered.length >= 2 ? ordered[ordered.length - 2] : null;
  const updates = latest && previous ? buildUpdates(previous, latest) : [];
  const scoreDelta = latest && previous ? latest.overallScore - previous.overallScore : undefined;

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>FACEFORWARD</Text>
          <Text style={styles.title}>{latest ? greeting() : 'Welcome'}</Text>
        </View>
        {config.analyzeUrl === null && (
          <View style={styles.demoBadge}>
            <Text style={styles.demoText}>DEMO AI</Text>
          </View>
        )}
      </View>

      {!latest ? (
        <EmptyState onStart={() => navigation.navigate('Capture')} />
      ) : (
        <>
          <Card style={styles.heroCard}>
            <ScoreRing score={latest.overallScore} delta={scoreDelta} size={158} />
            <Text style={styles.heroSummary}>{latest.summary}</Text>
            <Text style={styles.heroMeta}>
              Last check-in {relativeDay(latest.timestamp)}
              {baseline ? ` · ${ordered.length} total` : ''}
            </Text>
          </Card>

          <Card style={styles.ctaCard}>
            <View style={styles.ctaRow}>
              <PhotoThumb uri={latest.photoUri} size={56} />
              <View style={styles.ctaText}>
                <Text style={styles.ctaTitle}>
                  {hasCheckedInToday ? "Today's check-in is done" : 'Ready for today?'}
                </Text>
                <Text style={styles.ctaSub}>
                  {hasCheckedInToday
                    ? 'Come back tomorrow to keep the streak going.'
                    : 'Take a quick photo to see what changed.'}
                </Text>
              </View>
            </View>
            <Button
              label={hasCheckedInToday ? 'New check-in' : 'Take daily photo'}
              variant={hasCheckedInToday ? 'secondary' : 'primary'}
              onPress={() => navigation.navigate('Capture')}
              style={{ marginTop: spacing.md }}
            />
          </Card>

          {updates.length > 0 && (
            <Card>
              <Text style={styles.sectionTitle}>Since last time</Text>
              <UpdateList updates={updates.slice(0, 4)} />
            </Card>
          )}

          <Card>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Today's markers</Text>
              <Text style={styles.link} onPress={() => navigation.navigate('Result', { checkInId: latest.id })}>
                Details →
              </Text>
            </View>
            {orderedMetricMeta.map((meta) => (
              <MetricBar key={meta.key} meta={meta} value={latest.metrics[meta.key]} />
            ))}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

function EmptyState({ onStart }: { onStart: () => void }) {
  return (
    <Card style={styles.empty}>
      <Text style={styles.emptyGlyph}>🪞</Text>
      <Text style={styles.emptyTitle}>Set your baseline</Text>
      <Text style={styles.emptyBody}>
        Take your first face photo. FaceForward's AI reads your skin — acne, redness, dark
        spots, oiliness and texture — and saves it as the reference point every future day is
        compared against.
      </Text>
      <Button label="Take baseline photo" onPress={onStart} style={{ marginTop: spacing.lg, alignSelf: 'stretch' }} />
    </Card>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  kicker: { ...typography.micro, color: colors.accent, letterSpacing: 1.5 },
  title: { ...typography.display, color: colors.ink, marginTop: 2 },
  demoBadge: {
    backgroundColor: colors.neutralSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 6,
  },
  demoText: { ...typography.micro, color: colors.neutral },
  heroCard: { alignItems: 'center' },
  heroSummary: { ...typography.body, color: colors.inkSoft, textAlign: 'center', marginTop: spacing.md },
  heroMeta: { ...typography.caption, color: colors.inkFaint, marginTop: spacing.sm },
  ctaCard: {},
  ctaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  ctaText: { flex: 1 },
  ctaTitle: { ...typography.heading, color: colors.ink },
  ctaSub: { ...typography.caption, color: colors.inkSoft, marginTop: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { ...typography.heading, color: colors.ink, marginBottom: spacing.md },
  link: { ...typography.caption, color: colors.accent, marginBottom: spacing.md },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyGlyph: { fontSize: 44, marginBottom: spacing.sm },
  emptyTitle: { ...typography.title, color: colors.ink },
  emptyBody: { ...typography.body, color: colors.inkSoft, textAlign: 'center', marginTop: spacing.sm, lineHeight: 22 },
});
