import { all, logActivity, now, one, parseJson, run, str, tx } from './core';
import { AcademicsRepo } from './academics';
import { FeesRepo } from './fees';
import type { EnrollmentView, StudentListItem, StudentRow } from './types';

export interface StudentInput {
  name: string; gender?: string; dob?: string; phone?: string; guardian_name?: string; guardian_relation?: string; guardian_phone?: string; address?: string;
  photo?: string; admission_date?: string; extra?: Record<string, any>; notes?: string; reg_no?: string; status?: string;
}
export interface EnrollInput { unit_id: number; session_id?: number | null; roll_no?: string; start_date: string; fee_plan_id?: number | null; chargeFirstPeriod?: boolean; allowOverCapacity?: boolean; note?: string }

const LIST_SQL = `
  SELECT s.*,
    (SELECT group_concat(CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END, ', ')
       FROM enrollments e JOIN units u ON u.id = e.unit_id LEFT JOIN units p ON p.id = u.parent_id WHERE e.student_id = s.id AND e.status = 'active') AS unit_labels,
    COALESCE((SELECT SUM(c.net - c.paid) FROM fee_charges c WHERE c.student_id = s.id AND c.status = 'open'), 0) AS balance
  FROM students s`;

export const StudentsRepo = {
  async nextRegNo(prefix: string): Promise<string> {
    const rows = await all<{ reg_no: string }>('SELECT reg_no FROM students WHERE reg_no LIKE ?', [`${prefix}-%`]);
    let max = 0;
    for (const r of rows) { const m = /(\d+)$/.exec(r.reg_no); if (m) max = Math.max(max, parseInt(m[1], 10)); }
    return `${prefix}-${String(max + 1).padStart(4, '0')}`;
  },

  async list(f: { q?: string; status?: string; unitId?: number; limit?: number } = {}): Promise<StudentListItem[]> {
    const where: string[] = []; const p: any[] = [];
    if (f.status && f.status !== 'all') { where.push('s.status = ?'); p.push(f.status); }
    if (f.q && f.q.trim()) {
      const q = `%${f.q.trim().toLowerCase()}%`;
      where.push('(LOWER(s.name) LIKE ? OR LOWER(s.reg_no) LIKE ? OR s.phone LIKE ? OR s.guardian_phone LIKE ? OR LOWER(s.guardian_name) LIKE ?)');
      p.push(q, q, q, q, q);
    }
    if (f.unitId) { where.push("EXISTS (SELECT 1 FROM enrollments e JOIN units u ON u.id = e.unit_id WHERE e.student_id = s.id AND e.status = 'active' AND (u.id = ? OR u.parent_id = ?))"); p.push(f.unitId, f.unitId); }
    return all<StudentListItem>(`${LIST_SQL} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY s.name COLLATE NOCASE ${f.limit ? 'LIMIT ' + Math.floor(f.limit) : ''}`, p);
  },
  async get(id: number): Promise<StudentRow | null> { return one<StudentRow>('SELECT * FROM students WHERE id = ?', [id]); },
  extra(s: Pick<StudentRow, 'extra'>): Record<string, any> { return parseJson<Record<string, any>>(s.extra, {}); },

  async create(input: StudentInput, regPrefix: string, enroll?: EnrollInput): Promise<number> {
    const name = input.name.trim();
    if (!name) throw new Error('Name is required');
    let id = 0;
    await tx(async () => {
      const reg = (input.reg_no || '').trim() || (await StudentsRepo.nextRegNo(regPrefix));
      if (await one('SELECT id FROM students WHERE reg_no = ? COLLATE NOCASE', [reg])) throw new Error(`Registration number ${reg} already exists`);
      const t = now();
      const r = await run(
        `INSERT INTO students (reg_no, name, gender, dob, phone, guardian_name, guardian_relation, guardian_phone, address, photo, status, admission_date, extra, notes, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [reg, name, str(input.gender), str(input.dob), str(input.phone), str(input.guardian_name), str(input.guardian_relation), str(input.guardian_phone), str(input.address), str(input.photo), 'active', input.admission_date || new Date().toISOString().slice(0, 10), JSON.stringify(input.extra || {}), str(input.notes), t, t]);
      id = r.lastInsertRowId;
      if (enroll) await StudentsRepo.enroll(id, enroll, true);
      await logActivity('admission', `${name} admitted (${reg})`, `student:${id}`);
    });
    return id;
  },
  async update(id: number, input: StudentInput): Promise<void> {
    const name = input.name.trim(); if (!name) throw new Error('Name is required');
    const cur = await StudentsRepo.get(id); if (!cur) throw new Error('Student not found');
    const reg = (input.reg_no ?? cur.reg_no).trim() || cur.reg_no;
    if (reg !== cur.reg_no && (await one('SELECT id FROM students WHERE reg_no = ? COLLATE NOCASE AND id != ?', [reg, id]))) throw new Error(`Registration number ${reg} already exists`);
    await run(`UPDATE students SET reg_no=?, name=?, gender=?, dob=?, phone=?, guardian_name=?, guardian_relation=?, guardian_phone=?, address=?, photo=?, admission_date=?, extra=?, notes=?, updated_at=? WHERE id=?`,
      [reg, name, str(input.gender), str(input.dob), str(input.phone), str(input.guardian_name), str(input.guardian_relation), str(input.guardian_phone), str(input.address), str(input.photo ?? cur.photo), input.admission_date || cur.admission_date, JSON.stringify(input.extra || {}), str(input.notes ?? cur.notes), now(), id]);
  },
  async setStatus(id: number, status: 'active' | 'inactive' | 'passed_out' | 'left') {
    await tx(async () => {
      await run('UPDATE students SET status = ?, updated_at = ? WHERE id = ?', [status, now(), id]);
      if (status !== 'active') await run("UPDATE enrollments SET status = ?, end_date = ? WHERE student_id = ? AND status = 'active'", [status === 'passed_out' ? 'completed' : 'dropped', new Date().toISOString().slice(0, 10), id]);
    });
  },
  async remove(id: number) {
    const p = await one<{ n: number }>('SELECT COUNT(*) n FROM payments WHERE student_id = ?', [id]);
    if (p && p.n > 0) throw new Error('This student has fee receipts. Mark the student inactive instead of deleting.');
    await run('DELETE FROM students WHERE id = ?', [id]);
  },

  async enrollments(studentId: number): Promise<EnrollmentView[]> {
    return all<EnrollmentView>(`SELECT e.*, CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END AS unit_label, s.name AS session_name
      FROM enrollments e JOIN units u ON u.id = e.unit_id LEFT JOIN units p ON p.id = u.parent_id LEFT JOIN sessions s ON s.id = e.session_id
      WHERE e.student_id = ? ORDER BY e.start_date DESC, e.id DESC`, [studentId]);
  },

  /** Enroll into a class / batch / course. Creates the plan's one-time charges (and the first recurring period when asked). Safe to call inside a transaction. */
  async enroll(studentId: number, e: EnrollInput, inTx = false): Promise<number> {
    const body = async (): Promise<number> => {
      const unit = await AcademicsRepo.getUnit(e.unit_id);
      if (!unit) throw new Error('Choose a class / batch');
      if (!unit.active) throw new Error('This class / batch is inactive');
      if (await one('SELECT id FROM enrollments WHERE student_id = ? AND unit_id = ? AND status = ?', [studentId, e.unit_id, 'active'])) throw new Error('Already enrolled here');
      if (unit.capacity > 0 && unit.student_count >= unit.capacity && !e.allowOverCapacity) throw new Error(`${unit.label} is full (${unit.capacity} seats)`);
      const planId = e.fee_plan_id ?? (await AcademicsRepo.planForUnit(e.unit_id));
      const sessionId = e.session_id ?? null;
      const r = await run('INSERT INTO enrollments (student_id, unit_id, session_id, roll_no, start_date, end_date, status, fee_plan_id, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [studentId, e.unit_id, sessionId, str(e.roll_no), e.start_date, '', 'active', planId, str(e.note), now()]);
      if (planId) await FeesRepo.createAdmissionCharges(studentId, r.lastInsertRowId, planId, e.start_date, e.chargeFirstPeriod !== false);
      await logActivity('enrollment', `Enrolled in ${unit.label}`, `student:${studentId}`);
      return r.lastInsertRowId;
    };
    if (inTx) return body();
    let id = 0; await tx(async () => { id = await body(); }); return id;
  },
  async endEnrollment(id: number, status: 'completed' | 'dropped' | 'transferred' | 'promoted', endDate: string) {
    await run('UPDATE enrollments SET status = ?, end_date = ? WHERE id = ?', [status, endDate, id]);
  },
  async updateEnrollment(id: number, patch: { roll_no?: string; fee_plan_id?: number | null }) {
    if (patch.roll_no !== undefined) await run('UPDATE enrollments SET roll_no = ? WHERE id = ?', [patch.roll_no, id]);
    if (patch.fee_plan_id !== undefined) await run('UPDATE enrollments SET fee_plan_id = ? WHERE id = ?', [patch.fee_plan_id, id]);
  },

  /** Active students of a class / batch (a parent includes its children). */
  async inUnit(unitId: number, opts: { includeChildren?: boolean } = {}): Promise<(StudentRow & { enrollment_id: number; roll_no: string; unit_id: number })[]> {
    const ids = opts.includeChildren ? await AcademicsRepo.unitIdsWithChildren(unitId) : [unitId];
    return all(`SELECT DISTINCT s.*, e.id AS enrollment_id, e.roll_no, e.unit_id FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.unit_id IN (${ids.map(() => '?').join(',')}) AND e.status = 'active' AND s.status = 'active' ORDER BY CAST(NULLIF(e.roll_no,'') AS INTEGER), s.name COLLATE NOCASE`, ids);
  },
  async counts(): Promise<{ active: number; inactive: number; total: number }> {
    const r = await one<{ active: number; total: number }>("SELECT SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active, COUNT(*) AS total FROM students");
    const a = r?.active || 0; const t = r?.total || 0; return { active: a, inactive: t - a, total: t };
  },
  async birthdaysToday(md: string): Promise<{ id: number; name: string }[]> { return all("SELECT id, name FROM students WHERE status='active' AND dob != '' AND substr(dob,6,5) = ?", [md]); },
  async allPhotoFiles(): Promise<string[]> {
    const a = await all<{ photo: string }>("SELECT photo FROM students WHERE photo != ''");
    const b = await all<{ photo: string }>("SELECT photo FROM staff WHERE photo != ''");
    return [...a, ...b].map((r) => r.photo);
  },
};
