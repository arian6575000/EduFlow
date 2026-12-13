import { Platform } from 'react-native';

// Premium light theme: soft lavender surfaces, one purple accent, pastel supporting colours.
export const C = {
  bg: '#F7F5FD',
  headerFrom: '#E6DDFB',
  headerTo: '#F7F5FD',
  card: '#FFFFFF', // cards must stay OPAQUE (Android shows a grey box under translucent elevated views)
  surface: '#FFFFFF',
  line: '#ECE8F6',
  ink: '#1F1B33',
  soft: '#55516B',
  faint: '#8C88A3',
  primary: '#6B4EE6',
  primaryDark: '#5A3FD0',
  primarySoft: '#EEE9FD',
  primary2: '#8E73F2',
  danger: '#E5484D',
  dangerSoft: '#FDECEC',
  success: '#1FA97A',
  successSoft: '#E3F6EE',
  warning: '#E8890C',
  warningSoft: '#FFF1DC',
  white: '#FFFFFF',
};

export const TONES = {
  lavender: { bg: '#EEE9FD', fg: '#6B4EE6' },
  mint: { bg: '#E3F6EE', fg: '#1C9A70' },
  peach: { bg: '#FFF0E2', fg: '#D9730D' },
  sky: { bg: '#E4F1FE', fg: '#2A7FD6' },
  rose: { bg: '#FDE9EE', fg: '#D6456B' },
} as const;
export type Tone = keyof typeof TONES;

export const STATUS_COLORS: Record<string, { fg: string; bg: string }> = {
  active: { fg: '#1C9A70', bg: '#E3F6EE' }, paid: { fg: '#1C9A70', bg: '#E3F6EE' }, present: { fg: '#1C9A70', bg: '#E3F6EE' },
  open: { fg: '#D9730D', bg: '#FFF0E2' }, late: { fg: '#D9730D', bg: '#FFF0E2' }, pending: { fg: '#D9730D', bg: '#FFF0E2' },
  inactive: { fg: '#8C88A3', bg: '#F0EEF7' }, completed: { fg: '#6B4EE6', bg: '#EEE9FD' }, promoted: { fg: '#6B4EE6', bg: '#EEE9FD' }, passed_out: { fg: '#6B4EE6', bg: '#EEE9FD' },
  absent: { fg: '#D6456B', bg: '#FDE9EE' }, overdue: { fg: '#D6456B', bg: '#FDE9EE' }, left: { fg: '#D6456B', bg: '#FDE9EE' }, dropped: { fg: '#D6456B', bg: '#FDE9EE' }, failed: { fg: '#D6456B', bg: '#FDE9EE' },
  leave: { fg: '#2A7FD6', bg: '#E4F1FE' }, waived: { fg: '#2A7FD6', bg: '#E4F1FE' }, transferred: { fg: '#2A7FD6', bg: '#E4F1FE' },
};

// Soft shadow. Only ever put it on views with an opaque background.
export const shadow = Platform.select({
  android: { shadowColor: '#3B2D8A', elevation: 1 },
  default: { shadowColor: '#3B2D8A', shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
}) as { shadowColor: string; elevation?: number; shadowOpacity?: number; shadowRadius?: number; shadowOffset?: { width: number; height: number } };
export const shadowSm = Platform.select({
  android: { shadowColor: '#3B2D8A', elevation: 0 },
  default: { shadowColor: '#3B2D8A', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
}) as typeof shadow;
