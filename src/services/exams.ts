// Pure result calculation. Marks entry rules: obtained must be within 0..max; absent counts as 0 and fails the subject.
import { gradeFor } from '../config/engine';
import type { InstituteConfig } from '../config/types';

export interface SubjectDef { id: number; name: string; max_marks: number; pass_marks: number }
export interface MarkCell { obtained: number | null; absent: boolean }
export interface SubjectResult { subjectId: number; name: string; max: number; pass: number; obtained: number | null; absent: boolean; passed: boolean | null }
export interface StudentResult {
  studentId: number; subjects: SubjectResult[]; total: number; maxTotal: number; percent: number; grade: string; gpa: number; remark: string;
  passed: boolean; failedSubjects: string[]; complete: boolean; position: number | null;
}

export function validateMark(raw: string, max: number): { ok: true; value: number | null } | { ok: false; error: string } {
  const s = raw.trim();
  if (s === '') return { ok: true, value: null };
  const n = Number(s);
  if (!Number.isFinite(n)) return { ok: false, error: 'Enter a number' };
  if (n < 0) return { ok: false, error: 'Marks cannot be negative' };
  if (n > max) return { ok: false, error: `Maximum is ${max}` };
  return { ok: true, value: Math.round(n * 100) / 100 };
}

export function computeResults(subjects: SubjectDef[], studentIds: number[], marks: Map<string, MarkCell>, grading: InstituteConfig['grading']): StudentResult[] {
  const key = (s: number, sub: number) => `${s}:${sub}`;
  const rows: StudentResult[] = studentIds.map((sid) => {
    let total = 0, maxTotal = 0, complete = true; const failed: string[] = [];
    const subs: SubjectResult[] = subjects.map((s) => {
      const cell = marks.get(key(sid, s.id));
      const absent = !!cell?.absent;
      const entered = absent || (cell && cell.obtained !== null && cell.obtained !== undefined);
      if (!entered) complete = false;
      const obtained = absent ? 0 : cell?.obtained ?? null;
      let passed: boolean | null = null;
      if (entered) { passed = !absent && (obtained as number) >= s.pass_marks; if (!passed) failed.push(s.name); }
      if (entered) { total += obtained as number; maxTotal += s.max_marks; }
      return { subjectId: s.id, name: s.name, max: s.max_marks, pass: s.pass_marks, obtained: entered ? obtained : null, absent, passed };
    });
    const percent = maxTotal > 0 ? Math.round((total / maxTotal) * 10000) / 100 : 0;
    const passed = complete && percent >= grading.passPercent && (!grading.failOnSubject || failed.length === 0);
    // a failed student gets the lowest band even if the overall percentage alone would give a higher one
    const lowest = [...grading.scale].sort((a, b) => a.min - b.min)[0];
    const g = complete && !passed ? lowest : gradeFor(percent, grading.scale);
    return { studentId: sid, subjects: subs, total, maxTotal, percent, grade: maxTotal > 0 ? g.grade : '—', gpa: maxTotal > 0 ? g.gpa : 0, remark: maxTotal > 0 ? g.remark : '', passed, failedSubjects: failed, complete, position: null };
  });
  // standard competition ranking (1,2,2,4) among complete results, highest percent first
  const ranked = rows.filter((r) => r.complete && r.maxTotal > 0).sort((a, b) => b.percent - a.percent);
  let pos = 0, prev = -1, idx = 0;
  for (const r of ranked) { idx++; if (r.percent !== prev) { pos = idx; prev = r.percent; } r.position = pos; }
  return rows;
}
