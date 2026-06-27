import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '@/components/Button';
import { useCheckIns } from '@/context/CheckInContext';
import { colors, radius, spacing, typography } from '@/theme';
import { config } from '@/config';
import { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Capture'>;

const ANALYZING_STEPS = [
  'Reading skin tone & texture…',
  'Detecting acne and redness…',
  'Mapping spots by region…',
  'Comparing with your last photo…',
];

export function CaptureScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { addCheckIn, checkIns } = useCheckIns();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [analyzing, setAnalyzing] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);
  const isBaseline = checkIns.length === 0;

  // Permission still loading.
  if (!permission) {
    return <View style={styles.flex} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.flex, styles.permission, { paddingTop: insets.top + spacing.xl }]}>
        <Text style={styles.permGlyph}>📷</Text>
        <Text style={styles.permTitle}>Camera access</Text>
        <Text style={styles.permBody}>
          FaceForward needs the camera to take your daily check-in photo. Photos stay on your
          device.
        </Text>
        <Button label="Allow camera" onPress={requestPermission} style={{ alignSelf: 'stretch', marginTop: spacing.lg }} />
        <Button label="Not now" variant="ghost" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const onCapture = async () => {
    if (analyzing) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.7, skipProcessing: true });
      if (!photo?.uri) throw new Error('No photo captured');

      setAnalyzing(true);
      setError(null);
      const ticker = setInterval(() => setStep((s) => (s + 1) % ANALYZING_STEPS.length), 1100);

      try {
        const checkIn = await addCheckIn(photo.uri);
        clearInterval(ticker);
        navigation.replace('Result', { checkInId: checkIn.id, justCaptured: true });
      } catch (e) {
        clearInterval(ticker);
        setAnalyzing(false);
        setError('Could not save this check-in. Please try again.');
      }
    } catch (e) {
      setAnalyzing(false);
      setError('Could not take the photo. Please try again.');
    }
  };

  return (
    <View style={styles.flex}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} />

      {/* Framing guide */}
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.guideOval} />
      </View>

      {/* Top bar */}
      <View style={[styles.topBar, { top: insets.top + spacing.sm }]}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()} style={styles.topBtn}>
          <Text style={styles.topBtnText}>✕</Text>
        </Pressable>
        <View style={styles.tip}>
          <Text style={styles.tipText}>
            {isBaseline ? 'Baseline photo' : 'Daily check-in'} · face the light, neutral
            expression
          </Text>
        </View>
        <Pressable
          hitSlop={12}
          onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
          style={styles.topBtn}
        >
          <Text style={styles.topBtnText}>⟲</Text>
        </Pressable>
      </View>

      {/* Bottom controls */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.xl }]}>
        {error && <Text style={styles.error}>{error}</Text>}
        <Pressable onPress={onCapture} disabled={analyzing} style={styles.shutterOuter}>
          <View style={styles.shutterInner} />
        </Pressable>
        <Text style={styles.consistencyHint}>
          Tip: same spot, same light each day → more accurate trends
        </Text>
      </View>

      {analyzing && (
        <View style={styles.analyzing}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.analyzingTitle}>
            {config.analyzeUrl ? 'Analyzing your skin' : 'Analyzing (demo AI)'}
          </Text>
          <Text style={styles.analyzingStep}>{ANALYZING_STEPS[step]}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#000' },
  permission: { alignItems: 'center', padding: spacing.xl, backgroundColor: colors.bg },
  permGlyph: { fontSize: 48, marginBottom: spacing.md },
  permTitle: { ...typography.title, color: colors.ink },
  permBody: { ...typography.body, color: colors.inkSoft, textAlign: 'center', marginTop: spacing.sm, lineHeight: 22 },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  guideOval: {
    width: '68%',
    aspectRatio: 0.78,
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    borderStyle: 'dashed',
  },
  topBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  topBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  tip: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  tipText: { color: '#fff', ...typography.micro, textAlign: 'center' },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingTop: spacing.lg,
  },
  error: {
    color: '#fff',
    backgroundColor: colors.bad,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    marginBottom: spacing.md,
    ...typography.caption,
  },
  shutterOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
  consistencyHint: { color: 'rgba(255,255,255,0.85)', ...typography.micro, marginTop: spacing.md, textAlign: 'center' },
  analyzing: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,12,11,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  analyzingTitle: { color: '#fff', ...typography.title, marginTop: spacing.md },
  analyzingStep: { color: 'rgba(255,255,255,0.8)', ...typography.body },
});
