import type { AttendanceRules } from '../config/types';

export type AttStatus = 'P' | 'A' | 'L' | 'LV';
export const ATT_LABEL: Record<AttStatus, string> = { P: 'Present', A: 'Absent', L: 'Late', LV: 'Leave' };
export const ATT_ORDER: AttStatus[] = ['P', 'A', 'L', 'LV'];

export interface AttSummary { present: number; absent: number; late: number; leave: number; total: number; percent: number | null }

/** Counts and percentage following the institute's rules (late counts as present, leave can be excluded). */
export function summarize(statuses: string[], rules: Pick<AttendanceRules, 'lateAsPresent' | 'leaveExcluded'>): AttSummary {
  let present = 0, absent = 0, late = 0, leave = 0;
  for (const s of statuses) { if (s === 'P') present++; else if (s === 'A') absent++; else if (s === 'L') late++; else if (s === 'LV') leave++; }
  const total = present + absent + late + leave;
  const denom = total - (rules.leaveExcluded ? leave : 0);
  const num = present + (rules.lateAsPresent ? late : 0);
  return { present, absent, late, leave, total, percent: denom > 0 ? Math.round((num / denom) * 1000) / 10 : null };
}
export const isLow = (percent: number | null, min: number) => min > 0 && percent !== null && percent < min;
