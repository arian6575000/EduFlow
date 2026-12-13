import { all, getDb, logActivity, now, one, parseJson, run, tx } from './core';
import { buildConfig, normalizeConfig } from '../config/engine';
import type { InstituteConfig } from '../config/types';
import type { SessionRow } from './types';

export const SettingsRepo = {
  async getConfig(): Promise<InstituteConfig> {
    const row = await one<{ data: string }>('SELECT data FROM settings WHERE id = ?', ['config']);
    if (!row) { const c = buildConfig('custom'); await run('INSERT INTO settings (id, data) VALUES (?, ?)', ['config', JSON.stringify(c)]); return c; }
    return normalizeConfig(parseJson(row.data, {}));
  },
  async saveConfig(c: InstituteConfig): Promise<InstituteConfig> {
    await run('INSERT OR REPLACE INTO settings (id, data) VALUES (?, ?)', ['config', JSON.stringify(c)]);
    return c;
  },
  async markBackup() {
    const c = await SettingsRepo.getConfig(); c.lastBackupAt = now(); await SettingsRepo.saveConfig(c);
  },

  // ---- academic sessions ----
  async listSessions(): Promise<SessionRow[]> { return all<SessionRow>('SELECT * FROM sessions ORDER BY start_date DESC, id DESC'); },
  async currentSession(): Promise<SessionRow | null> {
    return (await one<SessionRow>('SELECT * FROM sessions WHERE is_current = 1 ORDER BY id DESC LIMIT 1')) || (await one<SessionRow>('SELECT * FROM sessions ORDER BY start_date DESC LIMIT 1'));
  },
  async saveSession(s: { id?: number; name: string; start_date: string; end_date: string; is_current: boolean }): Promise<number> {
    if (!s.name.trim()) throw new Error('Session name is required');
    if (s.end_date && s.end_date < s.start_date) throw new Error('End date is before the start date');
    let id = s.id ?? 0;
    await tx(async () => {
      if (s.is_current) await run('UPDATE sessions SET is_current = 0');
      if (id) await run('UPDATE sessions SET name=?, start_date=?, end_date=?, is_current=? WHERE id=?', [s.name.trim(), s.start_date, s.end_date, s.is_current ? 1 : 0, id]);
      else {
        const hasAny = (await one<{ n: number }>('SELECT COUNT(*) n FROM sessions'))!.n > 0;
        const r = await run('INSERT INTO sessions (name, start_date, end_date, is_current, created_at) VALUES (?,?,?,?,?)', [s.name.trim(), s.start_date, s.end_date, s.is_current || !hasAny ? 1 : 0, now()]);
        id = r.lastInsertRowId;
      }
    });
    return id;
  },
  async deleteSession(id: number) {
    const used = await one<{ n: number }>('SELECT COUNT(*) n FROM enrollments WHERE session_id = ?', [id]);
    if (used && used.n > 0) throw new Error('This session has enrollments and cannot be deleted.');
    await run('DELETE FROM sessions WHERE id = ?', [id]);
  },

  async recentActivity(limit = 8) { return all<{ id: number; ts: number; kind: string; text: string; ref: string }>('SELECT * FROM activity ORDER BY ts DESC, id DESC LIMIT ?', [limit]); },
  async eraseAll() {
    const d = getDb();
    await d.execAsync('PRAGMA foreign_keys = OFF;');
    try {
      await tx(async () => {
        for (const t of ['activity', 'certificates', 'events', 'announcements', 'homework_status', 'homework', 'expenses', 'incomes', 'timetable', 'salary_records', 'staff_attendance', 'marks', 'exam_subjects', 'exams', 'attendance', 'payment_allocs', 'payments', 'fee_charges', 'fee_discounts', 'enrollments', 'students', 'unit_subjects', 'subjects', 'units', 'fee_plan_items', 'fee_plans', 'staff', 'sessions', 'settings']) await d.execAsync(`DELETE FROM ${t}`);
      });
    } finally { await d.execAsync('PRAGMA foreign_keys = ON;'); }
  },
  logActivity,
};
