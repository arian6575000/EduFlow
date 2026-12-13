import { all, logActivity, now, num, one, run, str, tx } from './core';
import { summarize } from '../services/attendance';
import { monthRange } from '../lib/dates';
import type { SalaryRow, StaffRow } from './types';

export const StaffRepo = {
  async list(opts: { activeOnly?: boolean; role?: string } = {}): Promise<StaffRow[]> {
    const where: string[] = []; const p: any[] = [];
    if (opts.activeOnly) where.push("status = 'active'");
    if (opts.role) { where.push('role = ?'); p.push(opts.role); }
    return all<StaffRow>(`SELECT * FROM staff ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY status, name COLLATE NOCASE`, p);
  },
  async get(id: number) { return one<StaffRow>('SELECT * FROM staff WHERE id = ?', [id]); },
  async save(s: Partial<StaffRow> & { name: string }): Promise<number> {
    const name = s.name.trim(); if (!name) throw new Error('Name is required');
    if (num(s.salary) < 0) throw new Error('Salary cannot be negative');
    const v = [name, str(s.role) || 'teacher', str(s.phone), str(s.cnic), str(s.address), str(s.join_date), num(s.salary), str(s.responsibilities), str(s.photo), str(s.status) || 'active'];
    if (s.id) { await run('UPDATE staff SET name=?, role=?, phone=?, cnic=?, address=?, join_date=?, salary=?, responsibilities=?, photo=?, status=? WHERE id=?', [...v, s.id]); return s.id; }
    const id = (await run('INSERT INTO staff (name, role, phone, cnic, address, join_date, salary, responsibilities, photo, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [...v, now()])).lastInsertRowId;
    await logActivity('staff', `${name} added to staff`, `staff:${id}`);
    return id;
  },
  async remove(id: number) {
    const paid = await one<{ n: number }>('SELECT COUNT(*) n FROM salary_records WHERE staff_id = ?', [id]);
    if (paid && paid.n > 0) throw new Error('This person has salary records. Mark them inactive instead of deleting.');
    await run('DELETE FROM staff WHERE id = ?', [id]);
  },

  async attendance(date: string) {
    return all<{ staff_id: number; name: string; status: string | null }>("SELECT s.id AS staff_id, s.name, a.status FROM staff s LEFT JOIN staff_attendance a ON a.staff_id = s.id AND a.date = ? WHERE s.status = 'active' ORDER BY s.name COLLATE NOCASE", [date]);
  },
  async saveAttendance(date: string, entries: { staff_id: number; status: string | null }[]) {
    await tx(async () => {
      for (const e of entries) {
        if (!e.status) await run('DELETE FROM staff_attendance WHERE staff_id = ? AND date = ?', [e.staff_id, date]);
        else await run('INSERT INTO staff_attendance (staff_id, date, status) VALUES (?,?,?) ON CONFLICT(staff_id, date) DO UPDATE SET status = excluded.status', [e.staff_id, date, e.status]);
      }
    });
  },
  async monthlySummary(staffId: number, ym: string) {
    const [from, to] = monthRange(ym);
    const rows = await all<{ status: string }>('SELECT status FROM staff_attendance WHERE staff_id = ? AND date >= ? AND date <= ?', [staffId, from, to]);
    return summarize(rows.map((r) => r.status), { lateAsPresent: true, leaveExcluded: false });
  },

  // ---- salary ----
  async salaryRecord(staffId: number, ym: string): Promise<SalaryRow | null> { return one<SalaryRow>('SELECT * FROM salary_records WHERE staff_id = ? AND month = ?', [staffId, ym]); },
  async salaryHistory(staffId: number): Promise<SalaryRow[]> { return all<SalaryRow>('SELECT * FROM salary_records WHERE staff_id = ? ORDER BY month DESC', [staffId]); },
  async saveSalary(r: { staff_id: number; month: string; base: number; allowance: number; deduction: number; paid_date: string; method: string; note: string }): Promise<number> {
    if (r.base < 0 || r.allowance < 0 || r.deduction < 0) throw new Error('Amounts cannot be negative');
    const net = Math.round((r.base + r.allowance - r.deduction) * 100) / 100;
    if (net < 0) throw new Error('Deduction is more than the salary');
    const prev = await StaffRepo.salaryRecord(r.staff_id, r.month);
    await run('INSERT INTO salary_records (staff_id, month, base, allowance, deduction, net, paid_date, method, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(staff_id, month) DO UPDATE SET base=excluded.base, allowance=excluded.allowance, deduction=excluded.deduction, net=excluded.net, paid_date=excluded.paid_date, method=excluded.method, note=excluded.note',
      [r.staff_id, r.month, r.base, r.allowance, r.deduction, net, r.paid_date, r.method, r.note, now()]);
    if (r.paid_date && !prev?.paid_date) { const st = await StaffRepo.get(r.staff_id); await logActivity('salary', `Salary paid to ${st?.name ?? 'staff'} (${r.month})`, `staff:${r.staff_id}`); }
    return (await StaffRepo.salaryRecord(r.staff_id, r.month))!.id;
  },
  async deleteSalary(id: number) { await run('DELETE FROM salary_records WHERE id = ?', [id]); },
  /** Salary sheet for a month: every active staff member with their record (if any). */
  async salarySheet(ym: string) {
    return all<StaffRow & { rec_id: number | null; allowance: number | null; deduction: number | null; net: number | null; paid_date: string | null; rec_base: number | null }>(
      `SELECT s.*, r.id AS rec_id, r.allowance, r.deduction, r.net, r.paid_date, r.base AS rec_base FROM staff s LEFT JOIN salary_records r ON r.staff_id = s.id AND r.month = ? WHERE s.status = 'active' ORDER BY s.name COLLATE NOCASE`, [ym]);
  },
};
