import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Line } from 'react-native-svg';

import { colors, radius, typography } from '@/theme';
import { TrendPoint } from '@/analysis/trends';

interface TrendChartProps {
  points: TrendPoint[];
  color: string;
  width: number;
  height?: number;
  /** Fixed value domain. Defaults to [0, 100] (severity scale). */
  domain?: [number, number];
  /** When true, a downward line is good (severity). Affects nothing visually
   * but documents intent at call sites. */
  label?: string;
}

/**
 * Minimal SVG line chart for a metric or score series. No external chart lib —
 * just a polyline with dots and a baseline grid, so it stays light and themed.
 */
export function TrendChart({
  points,
  color,
  width,
  height = 110,
  domain = [0, 100],
  label,
}: TrendChartProps) {
  const padX = 6;
  const padY = 10;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const [min, max] = domain;
  const span = Math.max(1, max - min);

  if (points.length === 0) {
    return <View style={{ width, height }} />;
  }

  const x = (i: number) =>
    points.length === 1 ? padX + innerW / 2 : padX + (i / (points.length - 1)) * innerW;
  const y = (v: number) => padY + innerH - ((v - min) / span) * innerH;

  const d = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`)
    .join(' ');

  const midY = padY + innerH / 2;

  return (
    <View style={{ width }}>
      <Svg width={width} height={height}>
        {/* Mid grid line at the domain midpoint. */}
        <Line x1={padX} y1={midY} x2={width - padX} y2={midY} stroke={colors.border} strokeWidth={1} strokeDasharray="3 5" />
        {points.length > 1 && <Path d={d} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        {points.map((p, i) => (
          <Circle key={i} cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 4 : 2.5} fill={color} />
        ))}
      </Svg>
      {label && (
        <View style={styles.footer}>
          <Text style={styles.axisLabel}>{label}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: 4,
    paddingHorizontal: radius.sm,
  },
  axisLabel: { ...typography.micro, color: colors.inkFaint },
});
