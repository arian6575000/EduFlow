import type { Db } from './schema';
import { migrate } from './schema';

let db: Db;
export async function initRepo(d: Db) { db = d; await migrate(d); }
export const getDb = () => db;

export const now = () => Date.now();
export const bool = (v: any) => (v ? 1 : 0);
export const num = (v: any) => Number(v) || 0;
export const str = (v: any) => (v === undefined || v === null ? '' : String(v));
export const parseJson = <T,>(s: any, fallback: T): T => { try { return s ? JSON.parse(s) : fallback; } catch { return fallback; } };

export async function all<T = any>(sql: string, params: any[] = []): Promise<T[]> { return db.getAllAsync<T>(sql, params); }
export async function one<T = any>(sql: string, params: any[] = []): Promise<T | null> { return db.getFirstAsync<T>(sql, params); }
export async function run(sql: string, params: any[] = []) { return db.runAsync(sql, params); }
export async function tx(task: () => Promise<void>) { return db.withTransactionAsync(task); }
export async function logActivity(kind: string, text: string, ref = '') {
  await db.runAsync('INSERT INTO activity (ts, kind, text, ref) VALUES (?, ?, ?, ?)', [now(), kind, text, ref]);
}
export const placeholders = (n: number) => Array(n).fill('?').join(',');
