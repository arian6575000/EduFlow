import { all, bool, now, num, one, run, str, tx } from './core';
import type { SubjectRow, TimetableView, UnitRow, UnitView } from './types';

const UNIT_SQL = `
  SELECT u.*, p.name AS parent_name,
    CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END AS label,
    (SELECT COUNT(*) FROM enrollments e WHERE e.unit_id = u.id AND e.status = 'active') AS student_count,
    t.name AS teacher_name
  FROM units u LEFT JOIN units p ON p.id = u.parent_id LEFT JOIN staff t ON t.id = u.teacher_id`;

export const AcademicsRepo = {
  /** All units (parents and children) for management screens. */
  async listUnits(opts: { activeOnly?: boolean } = {}): Promise<UnitView[]> {
    return all<UnitView>(`${UNIT_SQL} ${opts.activeOnly ? 'WHERE u.active = 1' : ''} ORDER BY COALESCE(p.name, u.name) COLLATE NOCASE, u.kind DESC, u.name COLLATE NOCASE`);
  },
  /** Units a student can be enrolled into: every child, plus parents that have no children. */
  async enrollableUnits(opts: { includeInactive?: boolean } = {}): Promise<UnitView[]> {
    return all<UnitView>(`${UNIT_SQL} WHERE ${opts.includeInactive ? '1=1' : 'u.active = 1'} AND (u.kind = 'child' OR NOT EXISTS (SELECT 1 FROM units c WHERE c.parent_id = u.id)) ORDER BY COALESCE(p.name, u.name) COLLATE NOCASE, u.name COLLATE NOCASE`);
  },
  async parents(): Promise<UnitView[]> { return all<UnitView>(`${UNIT_SQL} WHERE u.kind = 'parent' ORDER BY u.name COLLATE NOCASE`); },
  async getUnit(id: number): Promise<UnitView | null> { return one<UnitView>(`${UNIT_SQL} WHERE u.id = ?`, [id]); },
  async saveUnit(u: Partial<UnitRow> & { name: string; kind: 'parent' | 'child' }): Promise<number> {
    const name = u.name.trim();
    if (!name) throw new Error('Name is required');
    if (u.kind === 'child' && !u.parent_id) throw new Error('Choose the parent first');
    const dup = await one<{ id: number }>('SELECT id FROM units WHERE name = ? COLLATE NOCASE AND kind = ? AND COALESCE(parent_id,0) = ? AND id != ?', [name, u.kind, u.parent_id || 0, u.id || 0]);
    if (dup) throw new Error('This name already exists');
    const vals = [name, u.kind, u.kind === 'child' ? u.parent_id ?? null : null, u.teacher_id ?? null, u.fee_plan_id ?? null, Math.max(0, Math.floor(num(u.capacity))), str(u.timing), str(u.room), bool(u.active ?? 1)];
    if (u.id) { await run('UPDATE units SET name=?, kind=?, parent_id=?, teacher_id=?, fee_plan_id=?, capacity=?, timing=?, room=?, active=? WHERE id=?', [...vals, u.id]); return u.id; }
    return (await run('INSERT INTO units (name, kind, parent_id, teacher_id, fee_plan_id, capacity, timing, room, active, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)', [...vals, now()])).lastInsertRowId;
  },
  async deleteUnit(id: number) {
    const used = await one<{ n: number }>('SELECT (SELECT COUNT(*) FROM enrollments WHERE unit_id = ? OR unit_id IN (SELECT id FROM units WHERE parent_id = ?)) AS n', [id, id]);
    if (used && used.n > 0) throw new Error('Students are enrolled here. Mark it inactive instead of deleting.');
    await run('DELETE FROM units WHERE id = ?', [id]);
  },
  /** Ids of a unit and (for a parent) all of its children. */
  async unitIdsWithChildren(id: number): Promise<number[]> {
    return (await all<{ id: number }>('SELECT id FROM units WHERE id = ? OR parent_id = ?', [id, id])).map((r) => r.id);
  },
  /** Plan used for an enrollment: explicit > unit > parent. */
  async planForUnit(unitId: number): Promise<number | null> {
    const r = await one<{ fee_plan_id: number | null; pfee: number | null }>('SELECT u.fee_plan_id, p.fee_plan_id AS pfee FROM units u LEFT JOIN units p ON p.id = u.parent_id WHERE u.id = ?', [unitId]);
    return r ? r.fee_plan_id ?? r.pfee ?? null : null;
  },

  // ---- subjects ----
  async listSubjects(): Promise<SubjectRow[]> { return all<SubjectRow>('SELECT * FROM subjects ORDER BY name COLLATE NOCASE'); },
  async saveSubject(s: { id?: number; name: string; code?: string; active?: boolean }): Promise<number> {
    const name = s.name.trim(); if (!name) throw new Error('Subject name is required');
    const dup = await one('SELECT id FROM subjects WHERE name = ? COLLATE NOCASE AND id != ?', [name, s.id || 0]);
    if (dup) throw new Error('This subject already exists');
    if (s.id) { await run('UPDATE subjects SET name=?, code=?, active=? WHERE id=?', [name, str(s.code), bool(s.active ?? true), s.id]); return s.id; }
    return (await run('INSERT INTO subjects (name, code, active, created_at) VALUES (?,?,?,?)', [name, str(s.code), 1, now()])).lastInsertRowId;
  },
  async deleteSubject(id: number) {
    const used = await one<{ n: number }>('SELECT COUNT(*) n FROM exam_subjects WHERE subject_id = ?', [id]);
    if (used && used.n > 0) throw new Error('This subject is used in exams. Mark it inactive instead.');
    await run('DELETE FROM subjects WHERE id = ?', [id]);
  },
  async unitSubjects(unitId: number): Promise<{ subject_id: number; name: string; teacher_id: number | null; teacher_name: string | null }[]> {
    return all('SELECT us.subject_id, s.name, us.teacher_id, t.name AS teacher_name FROM unit_subjects us JOIN subjects s ON s.id = us.subject_id LEFT JOIN staff t ON t.id = us.teacher_id WHERE us.unit_id = ? ORDER BY s.name COLLATE NOCASE', [unitId]);
  },
  async setUnitSubjects(unitId: number, rows: { subject_id: number; teacher_id: number | null }[]) {
    await tx(async () => {
      await run('DELETE FROM unit_subjects WHERE unit_id = ?', [unitId]);
      for (const r of rows) await run('INSERT OR REPLACE INTO unit_subjects (unit_id, subject_id, teacher_id) VALUES (?,?,?)', [unitId, r.subject_id, r.teacher_id]);
    });
  },

  // ---- timetable ----
  async timetable(filter: { unitId?: number; weekday?: number } = {}): Promise<TimetableView[]> {
    const where: string[] = []; const p: any[] = [];
    if (filter.unitId) { where.push('t.unit_id = ?'); p.push(filter.unitId); }
    if (filter.weekday !== undefined) { where.push('t.weekday = ?'); p.push(filter.weekday); }
    return all<TimetableView>(`SELECT t.*, CASE WHEN pu.name IS NOT NULL THEN pu.name || ' - ' || u.name ELSE u.name END AS unit_label, s.name AS subject_name, st.name AS staff_name
      FROM timetable t JOIN units u ON u.id = t.unit_id LEFT JOIN units pu ON pu.id = u.parent_id LEFT JOIN subjects s ON s.id = t.subject_id LEFT JOIN staff st ON st.id = t.staff_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY t.weekday, t.start_time`, p);
  },
  async saveSlot(s: { id?: number; unit_id: number; subject_id: number | null; staff_id: number | null; weekday: number; start_time: string; end_time: string; room: string }) {
    if (!/^\d{1,2}:\d{2}$/.test(s.start_time)) throw new Error('Enter the start time like 09:00');
    if (s.end_time && !/^\d{1,2}:\d{2}$/.test(s.end_time)) throw new Error('Enter the end time like 10:00');
    if (s.end_time && s.end_time <= s.start_time) throw new Error('End time must be after the start time');
    // a teacher or a class cannot have two overlapping slots
    const clash = await all<any>('SELECT id, unit_id, staff_id, start_time, end_time FROM timetable WHERE weekday = ? AND id != ? AND (unit_id = ? OR (? IS NOT NULL AND staff_id = ?))', [s.weekday, s.id || 0, s.unit_id, s.staff_id, s.staff_id]);
    const end = s.end_time || s.start_time;
    for (const c of clash) {
      const cEnd = c.end_time || c.start_time;
      if (s.start_time < cEnd && c.start_time < end) throw new Error(c.unit_id === s.unit_id ? 'This class already has a slot at that time' : 'This teacher is busy at that time');
    }
    if (s.id) { await run('UPDATE timetable SET unit_id=?, subject_id=?, staff_id=?, weekday=?, start_time=?, end_time=?, room=? WHERE id=?', [s.unit_id, s.subject_id, s.staff_id, s.weekday, s.start_time, s.end_time, s.room, s.id]); return s.id; }
    return (await run('INSERT INTO timetable (unit_id, subject_id, staff_id, weekday, start_time, end_time, room) VALUES (?,?,?,?,?,?,?)', [s.unit_id, s.subject_id, s.staff_id, s.weekday, s.start_time, s.end_time, s.room])).lastInsertRowId;
  },
  async deleteSlot(id: number) { await run('DELETE FROM timetable WHERE id = ?', [id]); },
};
