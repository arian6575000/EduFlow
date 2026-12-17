import { all, one } from './core';
import { AttendanceRepo } from './attendance';
import { FeesRepo } from './fees';
import { SettingsRepo } from './settings';
import { addDays, addMonthsYm, weekdayOf } from '../lib/dates';

export interface DashboardData {
  studentsActive: number; admissionsMonth: number; unitsActive: number; staffCount: number;
  att: { present: number; absent: number; late: number; leave: number; marked: number; unitsMarked: number; unitsTotal: number };
  fees: { collected: number; billed: number; duesTotal: number; duesStudents: number; overdue: number };
  expensesMonth: number;
  upcomingExams: { id: number; name: string; start_date: string; unit_label: string }[];
  upcomingEvents: { id: number; title: string; date: string; kind: string }[];
  todaysClasses: { id: number; start_time: string; end_time: string; unit_label: string; subject_name: string | null; staff_name: string | null; room: string }[];
  topDues: { student_id: number; name: string; due: number; overdue: number }[];
  recent: { id: number; ts: number; kind: string; text: string }[];
  /** attendance percent for each of the last 7 days (oldest first, 0 when nothing was marked) and for the 7 days before */
  weekAtt: number[]; weekPct: number | null; prevWeekPct: number | null;
  /** fees collected in each of the last 6 months (oldest first) */
  feeTrend: number[];
  studentPeek: { id: number; name: string }[];
}

/** Everything the dashboard needs, in a handful of cheap queries. Widgets that are switched off still get data (it is tiny) so toggling is instant. */
export async function loadDashboard(today: string): Promise<DashboardData> {
  const ym = today.slice(0, 7);
  const n = async (sql: string, p: any[] = []) => (await one<{ n: number }>(sql, p))?.n || 0;
  const studentsActive = await n("SELECT COUNT(*) n FROM students WHERE status = 'active'");
  const admissionsMonth = await n("SELECT COUNT(*) n FROM students WHERE admission_date >= ? AND admission_date <= ?", [ym + '-01', ym + '-31']);
  const unitsTotal = await n("SELECT COUNT(*) n FROM units u WHERE u.active = 1 AND (u.kind = 'child' OR NOT EXISTS (SELECT 1 FROM units c WHERE c.parent_id = u.id))");
  const staffCount = await n("SELECT COUNT(*) n FROM staff WHERE status = 'active'");
  const day = await AttendanceRepo.dayStats(today);
  const unitsMarked = (await AttendanceRepo.markedUnits(today)).length;
  const fees = await FeesRepo.totals(ym, today);
  const expensesMonth = (await one<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM expenses WHERE date >= ? AND date <= ?', [ym + '-01', ym + '-31']))?.s || 0;
  const upcomingExams = await all<any>("SELECT x.id, x.name, x.start_date, CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END AS unit_label FROM exams x JOIN units u ON u.id = x.unit_id LEFT JOIN units p ON p.id = u.parent_id WHERE x.start_date >= ? ORDER BY x.start_date LIMIT 4", [today]);
  const upcomingEvents = await all<any>("SELECT id, title, date, kind FROM events WHERE COALESCE(NULLIF(end_date,''), date) >= ? ORDER BY date LIMIT 4", [today]);
  const todaysClasses = await all<any>(`SELECT t.id, t.start_time, t.end_time, CASE WHEN pu.name IS NOT NULL THEN pu.name || ' - ' || u.name ELSE u.name END AS unit_label, s.name AS subject_name, st.name AS staff_name, t.room
      FROM timetable t JOIN units u ON u.id = t.unit_id AND u.active = 1 LEFT JOIN units pu ON pu.id = u.parent_id LEFT JOIN subjects s ON s.id = t.subject_id LEFT JOIN staff st ON st.id = t.staff_id WHERE t.weekday = ? ORDER BY t.start_time`, [weekdayOf(today)]);
  const topDues = (await FeesRepo.dues({ today })).slice(0, 5).map((d) => ({ student_id: d.student_id, name: d.name, due: d.due, overdue: d.overdue }));
  const recent = await SettingsRepo.recentActivity(6);
  const pctOf = (r: { p: number; n: number }[]) => { const n = r.reduce((a, x) => a + x.n, 0); return n ? Math.round((r.reduce((a, x) => a + x.p, 0) / n) * 100) : null; };
  const from7 = addDays(-6, today), fromPrev = addDays(-13, today), toPrev = addDays(-7, today);
  const days = await all<{ date: string; p: number; n: number }>("SELECT date, SUM(CASE WHEN status IN ('P','L') THEN 1 ELSE 0 END) AS p, COUNT(*) AS n FROM attendance WHERE date >= ? AND date <= ? GROUP BY date", [from7, today]);
  const weekAtt = Array.from({ length: 7 }, (_, i) => { const d = days.find((x) => x.date === addDays(i - 6, today)); return d && d.n ? Math.round((d.p / d.n) * 100) : 0; });
  const prev = await all<{ p: number; n: number }>("SELECT SUM(CASE WHEN status IN ('P','L') THEN 1 ELSE 0 END) AS p, COUNT(*) AS n FROM attendance WHERE date >= ? AND date <= ?", [fromPrev, toPrev]);
  const feeTrend: number[] = [];
  for (let i = 5; i >= 0; i--) { const m = addMonthsYm(ym, -i); feeTrend.push((await one<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE date >= ? AND date <= ?', [m + '-01', m + '-31']))?.s || 0); }
  const studentPeek = await all<{ id: number; name: string }>("SELECT id, name FROM students WHERE status = 'active' ORDER BY created_at DESC LIMIT 4");
  return { studentsActive, admissionsMonth, unitsActive: unitsTotal, staffCount, att: { ...day, unitsMarked, unitsTotal }, fees, expensesMonth, upcomingExams, upcomingEvents, todaysClasses, topDues, recent, weekAtt, weekPct: pctOf(days), prevWeekPct: pctOf(prev), feeTrend, studentPeek };
}
