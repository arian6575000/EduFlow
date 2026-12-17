// Pure design tokens (no React Native imports) so they can be unit-tested.
// EduFlow design tokens. Mirrors the approved "Home A" prototype: lavender mesh background, white rounded cards, one purple accent.
export const C = {
  bg: '#F4F1FF',
  headerFrom: '#E6DDFB',
  headerTo: '#F4F1FF',
  card: '#FFFFFF', // cards stay OPAQUE (Android draws a grey box under translucent elevated views)
  surface: '#FFFFFF',
  line: '#ECE8F6',
  ink: '#1B1538',
  soft: '#4F4A6E',
  faint: '#5C5779', // secondary text: 7:1 on white
  muted: '#8E89AA', // decorative only
  primary: '#6B4EE6',
  primaryDark: '#5A3FD0',
  deep: '#2B1D6B',
  primary2: '#8E73F2',
  primarySoft: '#EEE9FD',
  danger: '#D6334A',
  dangerSoft: '#FFE3EC',
  success: '#1FA97A',
  successSoft: '#DDF7EA',
  warning: '#C96A06',
  warningSoft: '#FFEBD6',
  white: '#FFFFFF',
};

export const GRAD = {
  primary: ['#9B82F7', '#6B4EE6'] as const,
  deep: ['#2B1D6B', '#5B3FD0', '#8E73F2'] as const,
  avatar: ['#8E73F2', '#F29BD0'] as const,
};

export const TONES = {
  lavender: { bg: '#EEE9FD', fg: '#5A3FD0' },
  mint: { bg: '#DDF7EA', fg: '#0F6B4D' },
  peach: { bg: '#FFEBD6', fg: '#B85C06' },
  sky: { bg: '#E4F1FF', fg: '#1B5FB0' },
  rose: { bg: '#FFE3EC', fg: '#B8325A' },
} as const;
export type Tone = keyof typeof TONES;

export const STATUS_COLORS: Record<string, { fg: string; bg: string }> = {
  active: { fg: '#0F6B4D', bg: '#DDF7EA' }, paid: { fg: '#0F6B4D', bg: '#DDF7EA' }, present: { fg: '#0F6B4D', bg: '#DDF7EA' },
  open: { fg: '#B85C06', bg: '#FFEBD6' }, late: { fg: '#B85C06', bg: '#FFEBD6' }, pending: { fg: '#B85C06', bg: '#FFEBD6' },
  inactive: { fg: '#5C5779', bg: '#EFEDF6' }, completed: { fg: '#5A3FD0', bg: '#EEE9FD' }, promoted: { fg: '#5A3FD0', bg: '#EEE9FD' }, passed_out: { fg: '#5A3FD0', bg: '#EEE9FD' },
  absent: { fg: '#B8325A', bg: '#FFE3EC' }, overdue: { fg: '#B8325A', bg: '#FFE3EC' }, left: { fg: '#B8325A', bg: '#FFE3EC' }, dropped: { fg: '#B8325A', bg: '#FFE3EC' }, failed: { fg: '#B8325A', bg: '#FFE3EC' },
  leave: { fg: '#1B5FB0', bg: '#E4F1FF' }, waived: { fg: '#1B5FB0', bg: '#E4F1FF' }, transferred: { fg: '#1B5FB0', bg: '#E4F1FF' },
};

export const RADIUS = { card: 26, tile: 28, input: 16, pill: 999, sheet: 32 };

// ---------------------------------------------------------------------------------------------------------------------
// Layout + type tokens (same scale as the MS StoneLine design system) and semantic colour names.
// `C` above stays for older screens; new code should read `useTheme().c` (ctx/ThemeContext) which maps onto the same palette.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, huge: 40 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;
export const MAX_CONTENT = 720; // content column cap on tablets / landscape
export const MIN_TOUCH = 44; // accessibility minimum touch target
export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32 } as const;
export const TAB_SPACE = 104; // bottom padding so content clears the floating tab bar

export const fontFamily = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' } as const;
export const type = {
  display: { fontSize: 32, lineHeight: 38, family: 'bold', tracking: -0.8 },
  title: { fontSize: 22, lineHeight: 28, family: 'bold', tracking: -0.4 },
  heading: { fontSize: 17, lineHeight: 24, family: 'semibold', tracking: -0.2 },
  body: { fontSize: 15, lineHeight: 22, family: 'regular', tracking: 0 },
  bodyStrong: { fontSize: 15, lineHeight: 22, family: 'semibold', tracking: 0 },
  label: { fontSize: 13, lineHeight: 18, family: 'medium', tracking: 0.1 },
  caption: { fontSize: 12, lineHeight: 16, family: 'regular', tracking: 0.2 },
  overline: { fontSize: 11, lineHeight: 14, family: 'semibold', tracking: 0.9 },
} as const;
export type TypeKey = keyof typeof type;

export const elevation = {
  none: {},
  low: { shadowColor: '#2B1D6B', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  mid: { shadowColor: '#2B1D6B', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  high: { shadowColor: '#2B1D6B', shadowOpacity: 0.22, shadowRadius: 26, shadowOffset: { width: 0, height: 12 }, elevation: 10 },
} as const;

/** Semantic colour names (StoneLine naming) mapped onto the EduFlow lavender palette. */
export const semantic = {
  bg: C.bg, surface: '#FFFFFF', surfaceAlt: '#EEEAF8', surfaceRaised: '#FFFFFF', border: '#E7E2F5', borderStrong: '#CBC4E3', overlay: 'rgba(27,21,56,0.45)',
  text: C.ink, textMuted: C.soft, textFaint: C.faint,
  primary: C.primary, onPrimary: '#FFFFFF', primarySoft: C.primarySoft, onPrimarySoft: '#4A32B0',
  secondary: '#B02A7A', secondarySoft: '#FCE6F3', accent: '#1B5FB0', accentSoft: '#E4F1FF',
  success: '#0F7A55', successSoft: '#DDF7EA', onSuccessSoft: '#0F6B4D',
  warning: '#B85C06', warningSoft: '#FFEBD6', onWarningSoft: '#8A4108',
  danger: '#C0324A', dangerSoft: '#FFE3EC', onDangerSoft: '#9E2340',
  gradientA: '#2B1D6B', gradientB: '#6B4EE6', skeleton: '#E9E4F7', skeletonHi: '#F5F2FD',
};
export type Colors = typeof semantic;

function lin(v: number) { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }
export function luminance(hex: string): number {
  const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
export function contrast(a: string, b: string): number { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
/** Text pairs that must meet WCAG AA (4.5:1). Checked by tests/theme.test.ts. */
export const CONTRAST_PAIRS: [keyof Colors, keyof Colors][] = [
  ['text', 'bg'], ['text', 'surface'], ['textMuted', 'bg'], ['textMuted', 'surface'], ['textFaint', 'surface'], ['textFaint', 'bg'],
  ['onPrimary', 'primary'], ['onPrimarySoft', 'primarySoft'], ['primary', 'surface'],
  ['onSuccessSoft', 'successSoft'], ['onWarningSoft', 'warningSoft'], ['onDangerSoft', 'dangerSoft'], ['success', 'surface'], ['warning', 'surface'], ['danger', 'surface'], ['secondary', 'secondarySoft'], ['accent', 'accentSoft'],
];
const AVATAR_HUES = ['#5A3FD0', '#B02A7A', '#1B5FB0', '#0F7A55', '#B85C06', '#C0324A', '#7C3AED', '#0E7490'];
export function avatarColor(seed: string): string { let h = 0; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0; return AVATAR_HUES[h % AVATAR_HUES.length]; }
