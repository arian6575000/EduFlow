import { all, logActivity, now, one, run, tx } from './core';
import { AcademicsRepo } from './academics';
import { computeResults, MarkCell, StudentResult, SubjectDef } from '../services/exams';
import type { InstituteConfig } from '../config/types';
import type { ExamSubjectView, ExamView } from './types';

export const ExamsRepo = {
  async list(): Promise<ExamView[]> {
    return all<ExamView>(`SELECT x.*, CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END AS unit_label,
      (SELECT COUNT(*) FROM exam_subjects es WHERE es.exam_id = x.id) AS subject_count
      FROM exams x JOIN units u ON u.id = x.unit_id LEFT JOIN units p ON p.id = u.parent_id ORDER BY x.start_date DESC, x.id DESC`);
  },
  async get(id: number): Promise<ExamView | null> {
    return one<ExamView>(`SELECT x.*, CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END AS unit_label,
      (SELECT COUNT(*) FROM exam_subjects es WHERE es.exam_id = x.id) AS subject_count
      FROM exams x JOIN units u ON u.id = x.unit_id LEFT JOIN units p ON p.id = u.parent_id WHERE x.id = ?`, [id]);
  },
  async save(x: { id?: number; name: string; kind: 'exam' | 'test'; session_id: number | null; unit_id: number; start_date: string; end_date: string }): Promise<number> {
    if (!x.name.trim()) throw new Error('Name is required');
    if (!x.unit_id) throw new Error('Choose a class / batch');
    if (x.end_date && x.end_date < x.start_date) throw new Error('End date is before the start date');
    if (x.id) { await run('UPDATE exams SET name=?, kind=?, session_id=?, unit_id=?, start_date=?, end_date=? WHERE id=?', [x.name.trim(), x.kind, x.session_id, x.unit_id, x.start_date, x.end_date, x.id]); return x.id; }
    const id = (await run('INSERT INTO exams (name, kind, session_id, unit_id, start_date, end_date, created_at) VALUES (?,?,?,?,?,?,?)', [x.name.trim(), x.kind, x.session_id, x.unit_id, x.start_date, x.end_date, now()])).lastInsertRowId;
    await logActivity('exam', `${x.name.trim()} created`, `exam:${id}`);
    return id;
  },
  async remove(id: number) { await run('DELETE FROM exams WHERE id = ?', [id]); },

  async subjects(examId: number): Promise<ExamSubjectView[]> {
    return all<ExamSubjectView>('SELECT es.*, s.name FROM exam_subjects es JOIN subjects s ON s.id = es.subject_id WHERE es.exam_id = ? ORDER BY es.exam_date, s.name COLLATE NOCASE', [examId]);
  },
  async setSubjects(examId: number, rows: { subject_id: number; max_marks: number; pass_marks: number; exam_date: string }[]) {
    for (const r of rows) {
      if (!(r.max_marks > 0)) throw new Error('Maximum marks must be greater than zero');
      if (r.pass_marks < 0 || r.pass_marks > r.max_marks) throw new Error('Pass marks must be between 0 and the maximum marks');
    }
    await tx(async () => {
      const keep = rows.map((r) => r.subject_id);
      const existing = await all<{ subject_id: number }>('SELECT subject_id FROM exam_subjects WHERE exam_id = ?', [examId]);
      for (const e of existing) if (!keep.includes(e.subject_id)) await run('DELETE FROM exam_subjects WHERE exam_id = ? AND subject_id = ?', [examId, e.subject_id]);
      for (const r of rows) await run('INSERT INTO exam_subjects (exam_id, subject_id, max_marks, pass_marks, exam_date) VALUES (?,?,?,?,?) ON CONFLICT(exam_id, subject_id) DO UPDATE SET max_marks = excluded.max_marks, pass_marks = excluded.pass_marks, exam_date = excluded.exam_date', [examId, r.subject_id, r.max_marks, r.pass_marks, r.exam_date]);
    });
  },
  /** Students who sit the exam: active enrollments in the exam's class / batch (and its children). */
  async students(examId: number) {
    const x = await one<{ unit_id: number }>('SELECT unit_id FROM exams WHERE id = ?', [examId]); if (!x) return [];
    const ids = await AcademicsRepo.unitIdsWithChildren(x.unit_id);
    return all<{ id: number; name: string; reg_no: string; roll_no: string }>(`SELECT DISTINCT s.id, s.name, s.reg_no, e.roll_no FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.unit_id IN (${ids.map(() => '?').join(',')}) AND e.status IN ('active','completed','promoted') AND s.status != 'left' ORDER BY CAST(NULLIF(e.roll_no,'') AS INTEGER), s.name COLLATE NOCASE`, ids);
  },
  async marksFor(examSubjectId: number): Promise<Map<number, MarkCell>> {
    const rows = await all<{ student_id: number; obtained: number | null; absent: number }>('SELECT student_id, obtained, absent FROM marks WHERE exam_subject_id = ?', [examSubjectId]);
    return new Map(rows.map((r) => [r.student_id, { obtained: r.obtained, absent: !!r.absent }]));
  },
  /** Save a column of marks. An empty entry (no marks, not absent) removes the row. Values are range-checked against the subject's maximum. */
  async saveMarks(examSubjectId: number, entries: { student_id: number; obtained: number | null; absent: boolean }[]) {
    const es = await one<{ max_marks: number }>('SELECT max_marks FROM exam_subjects WHERE id = ?', [examSubjectId]);
    if (!es) throw new Error('Subject not found');
    for (const e of entries) if (e.obtained !== null && (e.obtained < 0 || e.obtained > es.max_marks)) throw new Error(`Marks must be between 0 and ${es.max_marks}`);
    await tx(async () => {
      for (const e of entries) {
        if (!e.absent && e.obtained === null) await run('DELETE FROM marks WHERE exam_subject_id = ? AND student_id = ?', [examSubjectId, e.student_id]);
        else await run('INSERT INTO marks (exam_subject_id, student_id, obtained, absent) VALUES (?,?,?,?) ON CONFLICT(exam_subject_id, student_id) DO UPDATE SET obtained = excluded.obtained, absent = excluded.absent', [examSubjectId, e.student_id, e.absent ? null : e.obtained, e.absent ? 1 : 0]);
      }
    });
  },
  async results(examId: number, grading: InstituteConfig['grading']): Promise<{ subjects: ExamSubjectView[]; students: { id: number; name: string; reg_no: string; roll_no: string }[]; results: StudentResult[] }> {
    const subjects = await ExamsRepo.subjects(examId);
    const students = await ExamsRepo.students(examId);
    const rows = await all<{ student_id: number; subject_id: number; obtained: number | null; absent: number }>('SELECT m.student_id, es.subject_id, m.obtained, m.absent FROM marks m JOIN exam_subjects es ON es.id = m.exam_subject_id WHERE es.exam_id = ?', [examId]);
    const map = new Map<string, MarkCell>(rows.map((r) => [`${r.student_id}:${r.subject_id}`, { obtained: r.obtained, absent: !!r.absent }]));
    const defs: SubjectDef[] = subjects.map((s) => ({ id: s.subject_id, name: s.name, max_marks: s.max_marks, pass_marks: s.pass_marks }));
    return { subjects, students, results: computeResults(defs, students.map((s) => s.id), map, grading) };
  },
  /** All exams a student has marks in, with the computed result of each. */
  async forStudent(studentId: number, grading: InstituteConfig['grading']) {
    const exams = await all<ExamView>(`SELECT DISTINCT x.*, '' AS unit_label, 0 AS subject_count FROM exams x JOIN exam_subjects es ON es.exam_id = x.id JOIN marks m ON m.exam_subject_id = es.id WHERE m.student_id = ? ORDER BY x.start_date DESC`, [studentId]);
    const out = [];
    for (const x of exams) { const r = await ExamsRepo.results(x.id, grading); const mine = r.results.find((q) => q.studentId === studentId); if (mine) out.push({ exam: x, result: mine, classSize: r.students.length }); }
    return out;
  },
  async upcoming(today: string, limit = 5) { return all<ExamView>(`SELECT x.*, CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END AS unit_label, 0 AS subject_count FROM exams x JOIN units u ON u.id = x.unit_id LEFT JOIN units p ON p.id = u.parent_id WHERE x.start_date >= ? ORDER BY x.start_date LIMIT ?`, [today, limit]); },
};
