// Backup / restore. Generic over the table list so new tables are covered automatically.
// Restore = validate everything first, then replace all data inside ONE transaction and run a foreign-key check;
// any problem rolls back and the existing data stays untouched.
import { all, getDb, tx } from './core';
import { SCHEMA_VERSION, TABLES } from './schema';

export const BACKUP_APP = 'eduflow';
export const BACKUP_FORMAT = 1;

export interface PhotoIO {
  toDataUrl(name: string): Promise<string | null>;
  fromDataUrl(dataUrl: string): Promise<string>;
  remove?(names: string[]): void;
}
export interface BackupPayload { app: string; format: number; schema: number; exported_at: string; tables: Record<string, any[]>; photos: Record<string, string> }

export async function exportAll(photos: PhotoIO): Promise<BackupPayload> {
  const tables: Record<string, any[]> = {};
  for (const t of TABLES) tables[t] = await all(`SELECT * FROM ${t}`);
  const names = new Set<string>();
  for (const r of tables.students) if (r.photo) names.add(r.photo);
  for (const r of tables.staff) if (r.photo) names.add(r.photo);
  const pics: Record<string, string> = {};
  for (const n of names) { const d = await photos.toDataUrl(n); if (d) pics[n] = d; }
  return { app: BACKUP_APP, format: BACKUP_FORMAT, schema: SCHEMA_VERSION, exported_at: new Date().toISOString(), tables, photos: pics };
}

export type Validation = { ok: true; counts: Record<string, number>; exportedAt: string } | { ok: false; error: string };
export function validateBackup(p: any): Validation {
  if (!p || typeof p !== 'object') return { ok: false, error: 'This is not a backup file.' };
  if (p.app !== BACKUP_APP) return { ok: false, error: 'This backup was not made by this app.' };
  if (p.format !== BACKUP_FORMAT) return { ok: false, error: 'Unsupported backup format.' };
  if (typeof p.schema !== 'number' || p.schema > SCHEMA_VERSION) return { ok: false, error: 'This backup was made by a newer version of the app. Update the app first.' };
  if (!p.tables || typeof p.tables !== 'object') return { ok: false, error: 'The backup has no data.' };
  const counts: Record<string, number> = {};
  for (const t of TABLES) {
    const rows = p.tables[t];
    if (rows === undefined) { if (t === 'settings' || t === 'students') return { ok: false, error: `The backup is incomplete (missing ${t}).` }; counts[t] = 0; continue; }
    if (!Array.isArray(rows)) return { ok: false, error: `The backup is damaged (${t}).` };
    for (const r of rows) if (!r || typeof r !== 'object' || Array.isArray(r)) return { ok: false, error: `The backup is damaged (${t}).` };
    counts[t] = rows.length;
  }
  if (p.photos && typeof p.photos !== 'object') return { ok: false, error: 'The backup photos are damaged.' };
  return { ok: true, counts, exportedAt: String(p.exported_at || '') };
}

/** Replace ALL data with the backup. Throws (and changes nothing) when anything is wrong. */
export async function importAll(payload: any, photos: PhotoIO): Promise<{ counts: Record<string, number> }> {
  const v = validateBackup(payload);
  if (!v.ok) throw new Error(v.error);
  const db = getDb();
  // restore photos first, remembering the new file names; they are removed again if the database part fails
  const renamed = new Map<string, string>(); const created: string[] = [];
  try {
    for (const [name, data] of Object.entries<string>(payload.photos || {})) {
      if (typeof data !== 'string' || !data.startsWith('data:')) continue;
      const nn = await photos.fromDataUrl(data); renamed.set(name, nn); created.push(nn);
    }
    const cols: Record<string, string[]> = {};
    for (const t of TABLES) cols[t] = (await all<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name);
    await db.execAsync('PRAGMA foreign_keys = OFF;');
    try {
      await tx(async () => {
        for (const t of [...TABLES].reverse()) await db.execAsync(`DELETE FROM ${t}`);
        for (const t of TABLES) {
          const rows: any[] = payload.tables[t] || [];
          const use = cols[t];
          for (const raw of rows) {
            const row = { ...raw };
            if ((t === 'students' || t === 'staff') && row.photo) row.photo = renamed.get(row.photo) || '';
            const keys = use.filter((k) => row[k] !== undefined);
            if (!keys.length) continue;
            await db.runAsync(`INSERT INTO ${t} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, keys.map((k) => row[k]));
          }
        }
        const bad = await all<any>('PRAGMA foreign_key_check');
        if (bad.length) throw new Error('The backup is inconsistent (broken links between records).');
      });
    } finally { await db.execAsync('PRAGMA foreign_keys = ON;'); }
  } catch (e) {
    if (photos.remove && created.length) { try { photos.remove(created); } catch { /* best effort */ } }
    throw e;
  }
  return { counts: v.counts };
}
