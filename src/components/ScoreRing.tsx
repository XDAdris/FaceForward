import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { scoreColor, scoreLabel } from '@/analysis/metrics';
import { colors, typography } from '@/theme';

interface ScoreRingProps {
  /** 0–100 overall skin health (higher = better). */
  score: number;
  size?: number;
  /** Optional delta vs. a previous score, shown beneath the number. */
  delta?: number;
  caption?: string;
}

/** Circular progress ring showing the overall skin-health score. */
export function ScoreRing({ score, size = 150, delta, caption }: ScoreRingProps) {
  const stroke = Math.max(8, size * 0.075);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score)) / 100;
  const color = scoreColor(score);

  const deltaText =
    delta === undefined || Math.round(delta) === 0
      ? null
      : `${delta > 0 ? '+' : ''}${Math.round(delta)} pts`;
  const deltaColor = (delta ?? 0) >= 0 ? colors.good : colors.bad;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.border}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.score, { color }]}>{Math.round(score)}</Text>
        <Text style={styles.caption}>{caption ?? scoreLabel(score)}</Text>
        {deltaText && <Text style={[styles.delta, { color: deltaColor }]}>{deltaText}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', alignItems: 'center' },
  score: { fontSize: 40, fontWeight: '800', letterSpacing: -1 },
  caption: { ...typography.caption, color: colors.inkSoft, marginTop: 2 },
  delta: { ...typography.micro, marginTop: 4 },
});
