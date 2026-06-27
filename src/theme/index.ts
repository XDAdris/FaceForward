/**
 * A small, deliberately non-generic visual system. Warm off-white canvas,
 * deep ink text, a single confident teal accent, and semantic colors for
 * improving / worsening trends.
 */

export const colors = {
  bg: '#F5F1EA',
  surface: '#FFFFFF',
  surfaceAlt: '#FBF8F2',
  border: '#E7E0D4',

  ink: '#1F2421',
  inkSoft: '#5C625C',
  inkFaint: '#9AA09A',

  accent: '#1FA39B',
  accentSoft: '#D8EFEC',

  good: '#2E9E6B',
  goodSoft: '#DCF1E6',
  bad: '#D9694C',
  badSoft: '#F8E2DB',
  neutral: '#A9893E',
  neutralSoft: '#F2E9D2',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 22,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 34, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 17, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const },
  caption: { fontSize: 13, fontWeight: '500' as const },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.4 },
} as const;

export const shadow = {
  card: {
    shadowColor: '#2A2620',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
} as const;
