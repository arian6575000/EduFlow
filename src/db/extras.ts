import { all, logActivity, now, one, run, str, tx } from './core';
import { StudentsRepo } from './students';
import type { AnnouncementRow, CertificateRow, EventRow, HomeworkRow } from './types';

export const ExtrasRepo = {
  // ---- homework ----
  async homework(unitId?: number): Promise<(HomeworkRow & { unit_label: string; subject_name: string | null; done: number; total: number })[]> {
    return all(`SELECT h.*, CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END AS unit_label, s.name AS subject_name,
        (SELECT COUNT(*) FROM homework_status hs WHERE hs.homework_id = h.id AND hs.done = 1) AS done,
        (SELECT COUNT(*) FROM enrollments e WHERE e.unit_id = h.unit_id AND e.status = 'active') AS total
      FROM homework h JOIN units u ON u.id = h.unit_id LEFT JOIN units p ON p.id = u.parent_id LEFT JOIN subjects s ON s.id = h.subject_id
      ${unitId ? 'WHERE h.unit_id = ?' : ''} ORDER BY h.due_date DESC, h.id DESC`, unitId ? [unitId] : []);
  },
  async saveHomework(h: { id?: number; unit_id: number; subject_id: number | null; title: string; description: string; assigned_date: string; due_date: string }): Promise<number> {
    if (!h.title.trim()) throw new Error('Title is required');
    if (!h.unit_id) throw new Error('Choose a class / batch');
    if (h.due_date && h.due_date < h.assigned_date) throw new Error('Due date is before the assigned date');
    if (h.id) { await run('UPDATE homework SET unit_id=?, subject_id=?, title=?, description=?, assigned_date=?, due_date=? WHERE id=?', [h.unit_id, h.subject_id, h.title.trim(), h.description, h.assigned_date, h.due_date, h.id]); return h.id; }
    const id = (await run('INSERT INTO homework (unit_id, subject_id, title, description, assigned_date, due_date, created_at) VALUES (?,?,?,?,?,?,?)', [h.unit_id, h.subject_id, h.title.trim(), h.description, h.assigned_date, h.due_date, now()])).lastInsertRowId;
    await logActivity('homework', `Homework: ${h.title.trim()}`, `homework:${id}`);
    return id;
  },
  async deleteHomework(id: number) { await run('DELETE FROM homework WHERE id = ?', [id]); },
  async homeworkStatus(id: number) {
    const h = await one<{ unit_id: number }>('SELECT unit_id FROM homework WHERE id = ?', [id]); if (!h) return [];
    return all<{ student_id: number; name: string; roll_no: string; done: number }>(`SELECT s.id AS student_id, s.name, e.roll_no, COALESCE(hs.done,0) AS done FROM enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'active'
      LEFT JOIN homework_status hs ON hs.homework_id = ? AND hs.student_id = s.id WHERE e.unit_id = ? AND e.status = 'active' ORDER BY CAST(NULLIF(e.roll_no,'') AS INTEGER), s.name COLLATE NOCASE`, [id, h.unit_id]);
  },
  async setHomeworkDone(id: number, studentId: number, done: boolean) {
    await run('INSERT INTO homework_status (homework_id, student_id, done) VALUES (?,?,?) ON CONFLICT(homework_id, student_id) DO UPDATE SET done = excluded.done', [id, studentId, done ? 1 : 0]);
  },

  // ---- announcements ----
  async announcements(): Promise<AnnouncementRow[]> { return all<AnnouncementRow>('SELECT * FROM announcements ORDER BY pinned DESC, date DESC, id DESC'); },
  async saveAnnouncement(a: { id?: number; title: string; body: string; audience: string; date: string; pinned: boolean }): Promise<number> {
    if (!a.title.trim()) throw new Error('Title is required');
    if (a.id) { await run('UPDATE announcements SET title=?, body=?, audience=?, date=?, pinned=? WHERE id=?', [a.title.trim(), a.body, a.audience, a.date, a.pinned ? 1 : 0, a.id]); return a.id; }
    const id = (await run('INSERT INTO announcements (title, body, audience, date, pinned, created_at) VALUES (?,?,?,?,?,?)', [a.title.trim(), a.body, a.audience, a.date, a.pinned ? 1 : 0, now()])).lastInsertRowId;
    await logActivity('announcement', `Announcement: ${a.title.trim()}`, `announcement:${id}`);
    return id;
  },
  async deleteAnnouncement(id: number) { await run('DELETE FROM announcements WHERE id = ?', [id]); },

  // ---- events ----
  async events(from?: string): Promise<EventRow[]> { return all<EventRow>(`SELECT * FROM events ${from ? 'WHERE COALESCE(NULLIF(end_date,\'\'), date) >= ?' : ''} ORDER BY date, time`, from ? [from] : []); },
  async saveEvent(e: { id?: number; title: string; kind: string; date: string; end_date: string; time: string; location: string; note: string }): Promise<number> {
    if (!e.title.trim()) throw new Error('Title is required');
    if (!e.date) throw new Error('Date is required');
    if (e.end_date && e.end_date < e.date) throw new Error('End date is before the start date');
    if (e.id) { await run('UPDATE events SET title=?, kind=?, date=?, end_date=?, time=?, location=?, note=? WHERE id=?', [e.title.trim(), e.kind, e.date, e.end_date, e.time, e.location, e.note, e.id]); return e.id; }
    const id = (await run('INSERT INTO events (title, kind, date, end_date, time, location, note, created_at) VALUES (?,?,?,?,?,?,?,?)', [e.title.trim(), e.kind, e.date, e.end_date, e.time, e.location, e.note, now()])).lastInsertRowId;
    await logActivity('event', `Event: ${e.title.trim()}`, `event:${id}`);
    return id;
  },
  async deleteEvent(id: number) { await run('DELETE FROM events WHERE id = ?', [id]); },

  // ---- certificates ----
  async certificates(): Promise<(CertificateRow & { student_name: string; reg_no: string })[]> {
    return all('SELECT c.*, s.name AS student_name, s.reg_no FROM certificates c JOIN students s ON s.id = c.student_id ORDER BY c.issue_date DESC, c.id DESC');
  },
  async nextCertSerial(year: string): Promise<string> {
    const rows = await all<{ serial: string }>('SELECT serial FROM certificates WHERE serial LIKE ?', [`CERT-${year}-%`]);
    let max = 0; for (const r of rows) { const m = /(\d+)$/.exec(r.serial); if (m) max = Math.max(max, parseInt(m[1], 10)); }
    return `CERT-${year}-${String(max + 1).padStart(4, '0')}`;
  },
  async issueCertificate(c: { student_id: number; kind: string; title: string; issue_date: string; note: string }): Promise<number> {
    if (!c.kind.trim()) throw new Error('Choose a certificate type');
    let id = 0;
    await tx(async () => {
      const serial = await ExtrasRepo.nextCertSerial(c.issue_date.slice(0, 4));
      id = (await run('INSERT INTO certificates (serial, student_id, kind, title, issue_date, note, created_at) VALUES (?,?,?,?,?,?,?)', [serial, c.student_id, c.kind, str(c.title), c.issue_date, str(c.note), now()])).lastInsertRowId;
      const st = await StudentsRepo.get(c.student_id);
      await logActivity('certificate', `${c.kind} issued to ${st?.name ?? 'student'}`, `certificate:${id}`);
    });
    return id;
  },
  async deleteCertificate(id: number) { await run('DELETE FROM certificates WHERE id = ?', [id]); },

  // ---- promotion ----
  /** Move students from one class / batch to another. Old enrollments become 'promoted' (history is kept). With no target they are marked completed (graduated). */
  async promote(p: { studentIds: number[]; fromUnit: number; toUnit: number | null; sessionId: number | null; date: string; markPassedOut?: boolean; chargeFirstPeriod?: boolean }): Promise<{ moved: number; skipped: string[] }> {
    const skipped: string[] = []; let moved = 0;
    await tx(async () => {
      for (const sid of p.studentIds) {
        const e = await one<{ id: number }>("SELECT id FROM enrollments WHERE student_id = ? AND unit_id = ? AND status = 'active'", [sid, p.fromUnit]);
        const st = await StudentsRepo.get(sid);
        if (!e || !st) continue;
        if (p.toUnit) {
          if (await one("SELECT id FROM enrollments WHERE student_id = ? AND unit_id = ? AND status = 'active'", [sid, p.toUnit])) { skipped.push(`${st.name}: already in the new class`); continue; }
          await StudentsRepo.endEnrollment(e.id, 'promoted', p.date);
          await StudentsRepo.enroll(sid, { unit_id: p.toUnit, session_id: p.sessionId, start_date: p.date, chargeFirstPeriod: p.chargeFirstPeriod === true, allowOverCapacity: true }, true);
        } else {
          await StudentsRepo.endEnrollment(e.id, 'completed', p.date);
          if (p.markPassedOut) await run("UPDATE students SET status = 'passed_out', updated_at = ? WHERE id = ?", [now(), sid]);
        }
        moved++;
      }
      await logActivity('promotion', `${moved} student(s) ${p.toUnit ? 'promoted' : 'graduated'}`, `unit:${p.fromUnit}`);
    });
    return { moved, skipped };
  },
};
