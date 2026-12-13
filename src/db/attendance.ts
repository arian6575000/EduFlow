import { all, logActivity, one, run, tx } from './core';
import { summarize, AttSummary } from '../services/attendance';
import { monthRange } from '../lib/dates';
import type { AttendanceRules } from '../config/types';

export interface RegisterRow { student_id: number; name: string; reg_no: string; roll_no: string; status: string | null; note: string }

export const AttendanceRepo = {
  /** Class register for a day: every active student of the unit with the saved status (or null = not marked yet). */
  async register(unitId: number, date: string): Promise<RegisterRow[]> {
    return all<RegisterRow>(`SELECT s.id AS student_id, s.name, s.reg_no, e.roll_no, a.status, COALESCE(a.note,'') AS note
      FROM enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'active'
      LEFT JOIN attendance a ON a.unit_id = e.unit_id AND a.student_id = s.id AND a.date = ?
      WHERE e.unit_id = ? AND e.status = 'active' ORDER BY CAST(NULLIF(e.roll_no,'') AS INTEGER), s.name COLLATE NOCASE`, [date, unitId]);
  },
  async saveRegister(unitId: number, date: string, entries: { student_id: number; status: string | null; note?: string }[], label = ''): Promise<void> {
    for (const e of entries) if (e.status && !['P', 'A', 'L', 'LV'].includes(e.status)) throw new Error('Invalid attendance status');
    await tx(async () => {
      for (const e of entries) {
        if (!e.status) await run('DELETE FROM attendance WHERE unit_id = ? AND student_id = ? AND date = ?', [unitId, e.student_id, date]);
        else await run('INSERT INTO attendance (unit_id, student_id, date, status, note) VALUES (?,?,?,?,?) ON CONFLICT(unit_id, student_id, date) DO UPDATE SET status = excluded.status, note = excluded.note', [unitId, e.student_id, date, e.status, e.note || '']);
      }
      await logActivity('attendance', `Attendance saved${label ? ' for ' + label : ''} (${date})`, `unit:${unitId}`);
    });
  },
  async studentRange(studentId: number, from: string, to: string) {
    return all<{ date: string; status: string; unit_id: number }>('SELECT date, status, unit_id FROM attendance WHERE student_id = ? AND date >= ? AND date <= ? ORDER BY date DESC', [studentId, from, to]);
  },
  async studentSummary(studentId: number, from: string, to: string, rules: AttendanceRules): Promise<AttSummary> {
    const rows = await AttendanceRepo.studentRange(studentId, from, to);
    return summarize(rows.map((r) => r.status), rules);
  },
  /** Per student summary for a month in one unit. */
  async monthly(unitId: number, ym: string, rules: AttendanceRules) {
    const [from, to] = monthRange(ym);
    const students = await all<{ id: number; name: string; reg_no: string; roll_no: string }>(`SELECT s.id, s.name, s.reg_no, e.roll_no FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.unit_id = ? AND e.status = 'active' ORDER BY CAST(NULLIF(e.roll_no,'') AS INTEGER), s.name COLLATE NOCASE`, [unitId]);
    const rows = await all<{ student_id: number; status: string }>('SELECT student_id, status FROM attendance WHERE unit_id = ? AND date >= ? AND date <= ?', [unitId, from, to]);
    const by = new Map<number, string[]>(); rows.forEach((r) => { if (!by.has(r.student_id)) by.set(r.student_id, []); by.get(r.student_id)!.push(r.status); });
    return students.map((s) => ({ ...s, ...summarize(by.get(s.id) || [], rules) }));
  },
  async dayStats(date: string): Promise<{ present: number; absent: number; late: number; leave: number; marked: number }> {
    const r = await one<any>("SELECT SUM(status='P') AS present, SUM(status='A') AS absent, SUM(status='L') AS late, SUM(status='LV') AS leave, COUNT(*) AS marked FROM attendance WHERE date = ?", [date]);
    return { present: r?.present || 0, absent: r?.absent || 0, late: r?.late || 0, leave: r?.leave || 0, marked: r?.marked || 0 };
  },
  /** Units whose register has been saved for the day (for "x of y marked"). */
  async markedUnits(date: string): Promise<number[]> { return (await all<{ unit_id: number }>('SELECT DISTINCT unit_id FROM attendance WHERE date = ?', [date])).map((r) => r.unit_id); },
  async absentees(date: string) {
    return all<{ student_id: number; name: string; unit_id: number; guardian_phone: string }>("SELECT s.id AS student_id, s.name, a.unit_id, s.guardian_phone FROM attendance a JOIN students s ON s.id = a.student_id WHERE a.date = ? AND a.status = 'A' ORDER BY s.name COLLATE NOCASE", [date]);
  },
};
