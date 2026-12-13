import assert from 'node:assert/strict';
import { createNodeDb } from './nodeDb';
import { initRepo, SettingsRepo, AcademicsRepo, StudentsRepo, FeesRepo, StaffRepo, exportAll, importAll, validateBackup, getDb } from '../src/db';
import { buildConfig } from '../src/config/engine';
import { TEMPLATES } from '../src/config/templates';

const photos = {
  files: new Map<string, string>(),
  async toDataUrl(n: string) { return this.files.get(n) ?? null; },
  async fromDataUrl(d: string) { const n = `new_${this.files.size}.jpg`; this.files.set(n, d); return n; },
  remove(names: string[]) { names.forEach((n) => this.files.delete(n)); },
};
const rejects = async (p: Promise<any>, re: RegExp) => { try { await p; } catch (e: any) { assert.match(String(e.message), re); return; } assert.fail('expected rejection'); };

(async () => {
  await initRepo(createNodeDb());
  await SettingsRepo.saveConfig(buildConfig('coaching', { name: 'Star Coaching', setupDone: true }));
  await FeesRepo.seedPlans(TEMPLATES.coaching.feePlans);
  const plan = (await FeesRepo.listPlans())[0].id;
  const c = await AcademicsRepo.saveUnit({ kind: 'parent', name: 'MDCAT', fee_plan_id: plan });
  const b = await AcademicsRepo.saveUnit({ kind: 'child', name: 'Batch 1', parent_id: c });
  photos.files.set('p1.jpg', 'data:image/jpeg;base64,AAAA');
  const sid = await StudentsRepo.create({ name: 'Hina', photo: 'p1.jpg', guardian_phone: '0301' }, 'CC', { unit_id: b, start_date: '2027-01-01' });
  await FeesRepo.collect({ student_id: sid, amount: 2000, date: '2027-01-02', method: 'cash', prefix: 'RC' });
  await StaffRepo.save({ name: 'Sir Bilal', salary: 30000 });

  const snap = JSON.parse(JSON.stringify(await exportAll(photos)));
  const v = validateBackup(snap); assert.equal(v.ok, true); if (v.ok) { assert.equal(v.counts.students, 1); assert.equal(v.counts.payments, 1); }
  assert.deepEqual(Object.keys(snap.photos), ['p1.jpg']);

  // bad inputs are rejected before anything is touched
  for (const bad of [null, {}, { ...snap, app: 'other' }, { ...snap, format: 9 }, { ...snap, schema: 99 }, { ...snap, tables: { ...snap.tables, students: 'x' } }, { ...snap, tables: { settings: [] } }]) assert.equal(validateBackup(bad).ok, false);

  // change data, then restore the snapshot
  await StudentsRepo.create({ name: 'Extra Student' }, 'CC');
  await StaffRepo.save({ name: 'Another' });
  assert.equal((await StudentsRepo.list()).length, 2);
  await importAll(snap, photos);
  const after = await StudentsRepo.list(); assert.equal(after.length, 1); assert.equal(after[0].name, 'Hina');
  assert.ok(after[0].photo && after[0].photo !== 'p1.jpg', 'photo re-linked to the restored file');
  assert.equal((await StaffRepo.list()).length, 1);
  assert.equal((await FeesRepo.payments()).length, 1);
  assert.equal((await SettingsRepo.getConfig()).name, 'Star Coaching');
  assert.equal((await FeesRepo.dues({ today: '2027-02-01' })).length >= 0, true);

  // a broken backup (payment points to a student that does not exist) rolls back and keeps current data
  const broken = JSON.parse(JSON.stringify(snap)); broken.tables.payments[0].student_id = 999;
  await rejects(importAll(broken, photos), /inconsistent/);
  assert.equal((await StudentsRepo.list()).length, 1);
  assert.equal((await FeesRepo.payments()).length, 1);
  const fk = await getDb().getAllAsync<any>('PRAGMA foreign_keys'); assert.equal(fk[0].foreign_keys, 1, 'foreign keys back on');
  // and the app still works afterwards
  await StudentsRepo.create({ name: 'After restore' }, 'CC');
  assert.equal((await StudentsRepo.list()).length, 2);
  console.log('backup.test ok');
})().catch((e) => { console.error(e); process.exit(1); });
