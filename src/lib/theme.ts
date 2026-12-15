import { Platform } from 'react-native';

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

// Soft lavender shadows. Only put them on views with an opaque background.
export const shadow = Platform.select({
  android: { shadowColor: '#5B3FD0', elevation: 3 },
  default: { shadowColor: '#5B3FD0', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
}) as { shadowColor: string; elevation?: number; shadowOpacity?: number; shadowRadius?: number; shadowOffset?: { width: number; height: number } };
export const shadowSm = Platform.select({
  android: { shadowColor: '#5B3FD0', elevation: 1 },
  default: { shadowColor: '#5B3FD0', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
}) as typeof shadow;
export const shadowStrong = Platform.select({
  android: { shadowColor: '#5B3FD0', elevation: 8 },
  default: { shadowColor: '#5B3FD0', shadowOpacity: 0.32, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
}) as typeof shadow;
