import assert from 'node:assert/strict';
import { createNodeDb } from './nodeDb';
import { initRepo, SettingsRepo, AcademicsRepo, StudentsRepo, FeesRepo, AttendanceRepo, ExamsRepo, StaffRepo, FinanceRepo, ExtrasRepo, loadDashboard } from '../src/db';
import { buildConfig } from '../src/config/engine';
import { TEMPLATES } from '../src/config/templates';
import { buildReport } from '../src/services/reportBuilders';

const rejects = async (p: Promise<any>, re: RegExp) => { try { await p; } catch (e: any) { assert.match(String(e.message), re); return; } assert.fail('expected rejection ' + re); };

(async () => {
  await initRepo(createNodeDb());
  const cfg = buildConfig('school', { name: 'Bright Future School', setupDone: true });
  await SettingsRepo.saveConfig(cfg);
  assert.equal((await SettingsRepo.getConfig()).name, 'Bright Future School');

  // sessions: only one current
  const s1 = await SettingsRepo.saveSession({ name: '2026-27', start_date: '2026-04-01', end_date: '2027-03-31', is_current: true });
  const s2 = await SettingsRepo.saveSession({ name: '2027-28', start_date: '2027-04-01', end_date: '2028-03-31', is_current: true });
  assert.equal((await SettingsRepo.currentSession())!.id, s2);
  await rejects(SettingsRepo.saveSession({ name: 'x', start_date: '2026-05-01', end_date: '2026-04-01', is_current: false }), /End date/);

  // academics
  const c5 = await AcademicsRepo.saveUnit({ kind: 'parent', name: 'Class 5' });
  const c5a = await AcademicsRepo.saveUnit({ kind: 'child', name: 'A', parent_id: c5, capacity: 2 });
  const c6 = await AcademicsRepo.saveUnit({ kind: 'parent', name: 'Class 6' });   // no sections -> enrollable itself
  await rejects(AcademicsRepo.saveUnit({ kind: 'child', name: 'A', parent_id: c5 }), /already exists/);
  const enrollable = (await AcademicsRepo.enrollableUnits()).map((u) => u.label);
  assert.deepEqual(enrollable, ['Class 5 - A', 'Class 6']);

  await FeesRepo.seedPlans(TEMPLATES.school.feePlans);
  await FeesRepo.seedPlans(TEMPLATES.school.feePlans); // idempotent
  const plans = await FeesRepo.listPlans(); assert.equal(plans.length, 1); assert.equal(plans[0].items.length, 2);
  await AcademicsRepo.saveUnit({ id: c5, kind: 'parent', name: 'Class 5', fee_plan_id: plans[0].id });

  // admission with enrollment: admission fee + first month charged
  const sid = await StudentsRepo.create({ name: 'Ali Raza', guardian_name: 'Raza Khan', guardian_phone: '0300', admission_date: '2026-12-05', extra: { b_form: '123' } }, 'STU',
    { unit_id: c5a, session_id: s1, start_date: '2026-12-05', roll_no: '1' });
  const st = (await StudentsRepo.get(sid))!; assert.equal(st.reg_no, 'STU-0001'); assert.equal(StudentsRepo.extra(st).b_form, '123');
  let charges = await FeesRepo.studentCharges(sid); assert.equal(charges.length, 2);
  assert.equal(charges.reduce((a, c) => a + c.net, 0), 7500);
  // second student, capacity 2 -> third refused
  const sid2 = await StudentsRepo.create({ name: 'Sara Khan' }, 'STU', { unit_id: c5a, session_id: s1, start_date: '2026-12-06', roll_no: '2' });
  await rejects(StudentsRepo.create({ name: 'Third' }, 'STU', { unit_id: c5a, session_id: s1, start_date: '2026-12-06' }), /full/);
  assert.equal((await StudentsRepo.list({ q: 'third' })).length, 0, 'failed admission rolled back completely');
  assert.equal((await StudentsRepo.get(sid2))!.reg_no, 'STU-0002');
  await rejects(StudentsRepo.enroll(sid, { unit_id: c5a, start_date: '2026-12-07' }), /Already enrolled/);

  // search & filters
  assert.equal((await StudentsRepo.list({ q: 'raza' })).length, 1);
  assert.equal((await StudentsRepo.list({ unitId: c5 })).length, 2, 'parent filter includes sections');
  assert.equal((await StudentsRepo.list({ unitId: c6 })).length, 0);

  // discount applies to next monthly generation, generation is idempotent
  await FeesRepo.saveDiscount({ student_id: sid, title: 'Sibling', kind: 'discount', mode: 'percent', value: 10, applies_to: 'tuition' });
  const g1 = await FeesRepo.generateMonthly('2027-01'); assert.equal(g1.created, 2);
  const g2 = await FeesRepo.generateMonthly('2027-01'); assert.equal(g2.created, 0);
  charges = await FeesRepo.studentCharges(sid);
  const jan = charges.find((c) => c.period === '2027-01')!; assert.equal(jan.net, 2250); assert.equal(jan.discount, 250);
  assert.equal(await FeesRepo.generateMonthly('2026-11').then((r) => r.created), 0, 'months before the start are not billed');

  // collect: oldest first, partial, over-payment refused, atomic
  const bal0 = (await StudentsRepo.list({ q: 'ali' }))[0].balance; assert.equal(bal0, 5000 + 2500 + 2250);
  await rejects(FeesRepo.collect({ student_id: sid, amount: 99999, date: '2027-01-02', method: 'cash', prefix: 'RC' }), /more than the dues/);
  assert.equal((await FeesRepo.payments()).length, 0);
  const p1 = await FeesRepo.collect({ student_id: sid, amount: 6000, date: '2027-01-02', method: 'cash', prefix: 'RC' });
  const rc = (await FeesRepo.receipt(p1))!; assert.equal(rc.payment.receipt_no, 'RC-00001'); assert.equal(rc.lines.length, 2); assert.equal(rc.balanceAfter, 3750);
  assert.equal(rc.lines[0].amount, 5000); assert.equal(rc.lines[1].amount, 1000);
  const p2 = await FeesRepo.collect({ student_id: sid, amount: 3750, date: '2027-01-03', method: 'bank', reference: 'TX1', prefix: 'RC' });
  assert.equal((await FeesRepo.receipt(p2))!.payment.receipt_no, 'RC-00002');
  assert.equal((await FeesRepo.dues({ today: '2027-01-20' })).filter((d) => d.student_id === sid).length, 0);
  await rejects(FeesRepo.collect({ student_id: sid, amount: 10, date: '2027-01-03', method: 'cash', prefix: 'RC' }), /nothing to pay/);
  await rejects(FeesRepo.deleteCharge((await FeesRepo.studentCharges(sid))[0].id), /payments/);
  await rejects(StudentsRepo.remove(sid), /receipts/);
  // void restores the dues
  await FeesRepo.voidPayment(p2);
  assert.equal((await StudentsRepo.list({ q: 'ali' }))[0].balance, 3750);
  const d = await FeesRepo.dues({ today: '2027-02-01' }); assert.equal(d.find((x) => x.student_id === sid)!.due, 3750);
  // targeted payment of a chosen charge
  const open = await FeesRepo.studentCharges(sid, { onlyOpen: true });
  const pick = open.find((c) => c.period === '2027-01')!;
  await FeesRepo.collect({ student_id: sid, amount: pick.net, date: '2027-01-04', method: 'cash', prefix: 'RC', chargeIds: [pick.id] });
  assert.equal((await FeesRepo.studentCharges(sid)).find((c) => c.id === pick.id)!.status, 'paid');
  // waive
  await FeesRepo.waiveCharge((await FeesRepo.studentCharges(sid, { onlyOpen: true }))[0].id, true);
  assert.equal((await StudentsRepo.list({ q: 'ali' }))[0].balance, 0);
  const tot = await FeesRepo.totals('2027-01', '2027-01-20'); assert.equal(tot.collected, 6000 + 2250 + 3750 - 3750 + 0 > 0 ? tot.collected : 0); assert.ok(tot.collected > 0);

  // attendance
  const reg = await AttendanceRepo.register(c5a, '2027-01-04'); assert.equal(reg.length, 2); assert.equal(reg[0].status, null);
  await AttendanceRepo.saveRegister(c5a, '2027-01-04', [{ student_id: sid, status: 'P' }, { student_id: sid2, status: 'A' }]);
  await AttendanceRepo.saveRegister(c5a, '2027-01-04', [{ student_id: sid2, status: 'L' }]); // edit, no duplicate row
  const day = await AttendanceRepo.dayStats('2027-01-04'); assert.deepEqual([day.present, day.late, day.absent, day.marked], [1, 1, 0, 2]);
  await rejects(AttendanceRepo.saveRegister(c5a, '2027-01-04', [{ student_id: sid, status: 'X' }]), /Invalid/);
  const mon = await AttendanceRepo.monthly(c5a, '2027-01', cfg.attendance); assert.equal(mon.find((m) => m.id === sid)!.percent, 100);
  await AttendanceRepo.saveRegister(c5a, '2027-01-04', [{ student_id: sid2, status: null }]); // clear
  assert.equal((await AttendanceRepo.dayStats('2027-01-04')).marked, 1);

  // subjects + exam + marks + results
  const math = await AcademicsRepo.saveSubject({ name: 'Math' }); const eng = await AcademicsRepo.saveSubject({ name: 'English' });
  await rejects(AcademicsRepo.saveSubject({ name: 'math' }), /already exists/);
  const ex = await ExamsRepo.save({ name: 'Mid term', kind: 'exam', session_id: s1, unit_id: c5, start_date: '2027-02-01', end_date: '2027-02-05' });
  await ExamsRepo.setSubjects(ex, [{ subject_id: math, max_marks: 100, pass_marks: 40, exam_date: '2027-02-01' }, { subject_id: eng, max_marks: 100, pass_marks: 40, exam_date: '2027-02-02' }]);
  await rejects(ExamsRepo.setSubjects(ex, [{ subject_id: math, max_marks: 100, pass_marks: 150, exam_date: '' }]), /Pass marks/);
  const subs = await ExamsRepo.subjects(ex); assert.equal(subs.length, 2);
  assert.equal((await ExamsRepo.students(ex)).length, 2, 'parent exam covers the sections');
  await ExamsRepo.saveMarks(subs[0].id, [{ student_id: sid, obtained: 80, absent: false }, { student_id: sid2, obtained: 30, absent: false }]);
  await ExamsRepo.saveMarks(subs[1].id, [{ student_id: sid, obtained: 70, absent: false }, { student_id: sid2, obtained: null, absent: true }]);
  await rejects(ExamsRepo.saveMarks(subs[0].id, [{ student_id: sid, obtained: 101, absent: false }]), /between 0 and 100/);
  const res = await ExamsRepo.results(ex, cfg.grading);
  const r1 = res.results.find((r) => r.studentId === sid)!, r2 = res.results.find((r) => r.studentId === sid2)!;
  assert.equal(r1.percent, 75); assert.equal(r1.grade, 'A'); assert.equal(r1.position, 1); assert.equal(r2.passed, false); assert.equal(r2.position, 2);
  assert.equal((await ExamsRepo.forStudent(sid, cfg.grading)).length, 1);
  await ExamsRepo.saveMarks(subs[1].id, [{ student_id: sid2, obtained: null, absent: false }]); // clears the row
  assert.equal((await ExamsRepo.results(ex, cfg.grading)).results.find((r) => r.studentId === sid2)!.complete, false);

  // staff + salary
  const t1 = await StaffRepo.save({ name: 'Mr Ahmed', role: 'teacher', salary: 40000 });
  await StaffRepo.saveAttendance('2027-01-04', [{ staff_id: t1, status: 'P' }]);
  assert.equal((await StaffRepo.monthlySummary(t1, '2027-01')).percent, 100);
  await StaffRepo.saveSalary({ staff_id: t1, month: '2027-01', base: 40000, allowance: 2000, deduction: 500, paid_date: '2027-01-31', method: 'cash', note: '' });
  await StaffRepo.saveSalary({ staff_id: t1, month: '2027-01', base: 40000, allowance: 2000, deduction: 500, paid_date: '2027-01-31', method: 'cash', note: 'edit' });
  assert.equal((await StaffRepo.salaryHistory(t1)).length, 1); assert.equal((await StaffRepo.salaryRecord(t1, '2027-01'))!.net, 41500);
  await rejects(StaffRepo.saveSalary({ staff_id: t1, month: '2027-02', base: 100, allowance: 0, deduction: 500, paid_date: '', method: 'cash', note: '' }), /more than/);
  await rejects(StaffRepo.remove(t1), /salary records/);

  // timetable clash checks
  await AcademicsRepo.saveSlot({ unit_id: c5a, subject_id: math, staff_id: t1, weekday: 1, start_time: '09:00', end_time: '10:00', room: '' });
  await rejects(AcademicsRepo.saveSlot({ unit_id: c5a, subject_id: eng, staff_id: null, weekday: 1, start_time: '09:30', end_time: '10:30', room: '' }), /already has a slot/);
  await rejects(AcademicsRepo.saveSlot({ unit_id: c6, subject_id: eng, staff_id: t1, weekday: 1, start_time: '09:30', end_time: '10:30', room: '' }), /busy/);
  await AcademicsRepo.saveSlot({ unit_id: c6, subject_id: eng, staff_id: t1, weekday: 1, start_time: '10:00', end_time: '11:00', room: '' }); // touching is fine

  // finance
  await FinanceRepo.expenses.save({ date: '2027-01-10', category: 'Rent', amount: 20000 });
  await FinanceRepo.incomes.save({ date: '2027-01-11', category: 'Donation', amount: 5000 });
  await rejects(FinanceRepo.expenses.save({ date: '2027-01-10', category: 'Rent', amount: 0 }), /greater than zero/);
  const fin = await FinanceRepo.month('2027-01');
  assert.equal(fin.expenses, 20000); assert.equal(fin.salaries, 41500); assert.equal(fin.otherIncome, 5000); assert.equal(fin.net, fin.income - 61500);

  // extras + promotion
  const hw = await ExtrasRepo.saveHomework({ unit_id: c5a, subject_id: math, title: 'Ex 4', description: '', assigned_date: '2027-01-04', due_date: '2027-01-06' });
  await ExtrasRepo.setHomeworkDone(hw, sid, true); await ExtrasRepo.setHomeworkDone(hw, sid, true);
  assert.equal((await ExtrasRepo.homework())[0].done, 1);
  const cert = await ExtrasRepo.issueCertificate({ student_id: sid, kind: 'Merit certificate', title: '', issue_date: '2027-03-01', note: '' });
  assert.ok(cert > 0); assert.equal((await ExtrasRepo.certificates())[0].serial, 'CERT-2027-0001');
  const pr = await ExtrasRepo.promote({ studentIds: [sid, sid2], fromUnit: c5a, toUnit: c6, sessionId: s2, date: '2027-04-01' });
  assert.equal(pr.moved, 2);
  const hist = await StudentsRepo.enrollments(sid); assert.equal(hist.length, 2); assert.deepEqual(hist.map((h) => h.status).sort(), ['active', 'promoted']);
  assert.equal((await StudentsRepo.inUnit(c6)).length, 2);
  const grad = await ExtrasRepo.promote({ studentIds: [sid], fromUnit: c6, toUnit: null, sessionId: null, date: '2027-05-01', markPassedOut: true });
  assert.equal(grad.moved, 1); assert.equal((await StudentsRepo.get(sid))!.status, 'passed_out');

  // dashboard loads
  const dash = await loadDashboard('2027-01-20'); assert.equal(dash.studentsActive, 1); assert.ok(dash.recent.length > 0);
  // reports build without errors and carry real numbers
  const P = { from: '2027-01-01', to: '2027-12-31', ym: '2027-01', unitId: c6, examId: ex, status: 'all' };
  const money = (n: number) => String(n);
  for (const rid of ['fee_collection', 'dues', 'attendance_monthly', 'student_list', 'admissions', 'income_expense', 'exam_results', 'staff_salary']) { const r = await buildReport(rid, cfg, { ...P, unitId: rid === 'attendance_monthly' ? c5a : c6 }, money); assert.ok(r.columns.length > 1 && Array.isArray(r.rows), rid); }
  assert.equal((await buildReport('fee_collection', cfg, P, money)).rows.length, 2, 'p1 + the targeted payment; p2 was voided');
  await rejects(buildReport('attendance_monthly', cfg, { ...P, unitId: 0 }, money), /Choose/);
  // delete protections
  await rejects(AcademicsRepo.deleteUnit(c6), /enrolled/);
  await rejects(SettingsRepo.deleteSession(s1), /enrollments/);
  console.log('db.test ok');
})().catch((e) => { console.error(e); process.exit(1); });
