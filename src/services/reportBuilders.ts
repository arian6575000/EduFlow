// Builds every report as a TableReport (rows + totals) so it can be shown, exported to PDF or CSV.
import type { InstituteConfig } from '../config/types';
import { AttendanceRepo, ExamsRepo, FeesRepo, FinanceRepo, StaffRepo, StudentsRepo } from '../db';
import { fmtDate, fmtMonth, todayStr } from '../lib/dates';
import type { TableReport } from '../lib/docs';

export interface ReportParams { from: string; to: string; ym: string; unitId: number; examId: number; status: string }
type Money = (n: number) => string;

export async function buildReport(id: string, cfg: InstituteConfig, p: ReportParams, money: Money): Promise<TableReport> {
  const t = cfg.terms;
  switch (id) {
    case 'fee_collection': {
      const pays = await FeesRepo.payments({ from: p.from, to: p.to });
      const total = pays.reduce((a, x) => a + x.amount, 0);
      const byMethod = new Map<string, number>(); pays.forEach((x) => byMethod.set(x.method, (byMethod.get(x.method) || 0) + x.amount));
      return { title: 'Fee collection', subtitle: `${fmtDate(p.from, true)} – ${fmtDate(p.to, true)}`, columns: [{ label: 'Date' }, { label: 'Receipt' }, { label: t.student }, { label: 'Method' }, { label: 'Amount', right: true }],
        rows: pays.map((x) => [fmtDate(x.date, true), x.receipt_no, x.student_name, x.method, money(x.amount)]), totals: ['Total', '', '', '', money(total)], summary: [['Receipts', String(pays.length)], ...[...byMethod].map(([m, v]) => [m, money(v)] as [string, string])] };
    }
    case 'dues': {
      const d = await FeesRepo.dues({ today: todayStr(), unitId: p.unitId || undefined });
      return { title: 'Outstanding dues', subtitle: fmtDate(todayStr()), columns: [{ label: t.student }, { label: 'Reg no' }, { label: t.parent }, { label: 'Guardian phone' }, { label: 'Overdue', right: true }, { label: 'Total due', right: true }],
        rows: d.map((x) => [x.name, x.reg_no, x.unit_labels || '', x.guardian_phone || x.phone, money(x.overdue), money(x.due)]), totals: ['Total', '', '', '', money(d.reduce((a, x) => a + x.overdue, 0)), money(d.reduce((a, x) => a + x.due, 0))] };
    }
    case 'attendance_monthly': {
      if (!p.unitId) throw new Error(`Choose a ${t.parent.toLowerCase()} or ${t.child.toLowerCase()}`);
      const rows = await AttendanceRepo.monthly(p.unitId, p.ym, cfg.attendance);
      return { title: 'Monthly attendance', subtitle: fmtMonth(p.ym), columns: [{ label: t.roll }, { label: t.student }, { label: 'Present', right: true }, { label: 'Late', right: true }, { label: 'Absent', right: true }, { label: 'Leave', right: true }, { label: '%', right: true }],
        rows: rows.map((r) => [r.roll_no, r.name, r.present, r.late, r.absent, r.leave, r.percent === null ? '—' : r.percent + '%']) };
    }
    case 'student_list': {
      const s = await StudentsRepo.list({ unitId: p.unitId || undefined, status: p.status || 'active' });
      return { title: `${t.student} list`, subtitle: `${s.length} ${t.students.toLowerCase()}`, columns: [{ label: 'Reg no' }, { label: 'Name' }, { label: t.guardian }, { label: 'Phone' }, { label: t.parent }, { label: 'Dues', right: true }],
        rows: s.map((x) => [x.reg_no, x.name, x.guardian_name, x.guardian_phone || x.phone, x.unit_labels || '', money(x.balance)]) };
    }
    case 'admissions': {
      const s = (await StudentsRepo.list({ status: 'all' })).filter((x) => x.admission_date >= p.from && x.admission_date <= p.to).sort((a, b) => a.admission_date.localeCompare(b.admission_date));
      return { title: `New ${t.admission.toLowerCase()}s`, subtitle: `${fmtDate(p.from, true)} – ${fmtDate(p.to, true)}`, columns: [{ label: 'Date' }, { label: 'Reg no' }, { label: 'Name' }, { label: t.parent }, { label: 'Guardian phone' }],
        rows: s.map((x) => [fmtDate(x.admission_date, true), x.reg_no, x.name, x.unit_labels || '', x.guardian_phone || x.phone]), summary: [['Total', String(s.length)]] };
    }
    case 'income_expense': {
      const f = await FinanceRepo.summary(p.from, p.to);
      const cats = await FinanceRepo.expenseByCategory(p.from, p.to);
      return { title: 'Income & expense', subtitle: `${fmtDate(p.from, true)} – ${fmtDate(p.to, true)}`, columns: [{ label: 'Item' }, { label: 'Amount', right: true }],
        rows: [['Fees collected', money(f.fees)], ['Other income', money(f.otherIncome)], ['Total income', money(f.income)], ['Expenses', money(f.expenses)], ...cats.map((c) => [`   · ${c.category}`, money(c.total)] as [string, string]), ['Salaries paid', money(f.salaries)], ['Total expenses', money(f.expense)]], totals: ['Net', money(f.net)] };
    }
    case 'exam_results': {
      if (!p.examId) throw new Error(`Choose an ${t.exam.toLowerCase()}`);
      const exam = await ExamsRepo.get(p.examId); const r = await ExamsRepo.results(p.examId, cfg.grading);
      const by = new Map(r.students.map((s) => [s.id, s]));
      const sorted = [...r.results].sort((a, b) => (a.position ?? 9999) - (b.position ?? 9999));
      return { title: `${exam?.name} · results`, subtitle: exam?.unit_label, columns: [{ label: '#', right: true }, { label: t.student }, ...r.subjects.map((s) => ({ label: `${s.name} (${s.max_marks})`, right: true })), { label: 'Total', right: true }, { label: '%', right: true }, { label: 'Grade' }, { label: 'Result' }],
        rows: sorted.map((x) => [x.position ?? '', by.get(x.studentId)?.name || '', ...x.subjects.map((s) => (s.absent ? 'Abs' : s.obtained ?? '—')), `${x.total}/${x.maxTotal}`, x.percent, x.grade, x.complete ? (x.passed ? 'Pass' : 'Fail') : 'Incomplete']) };
    }
    case 'staff_salary': {
      const rows = await StaffRepo.salarySheet(p.ym);
      return { title: 'Salary sheet', subtitle: fmtMonth(p.ym), columns: [{ label: 'Name' }, { label: 'Role' }, { label: 'Base', right: true }, { label: 'Allowance', right: true }, { label: 'Deduction', right: true }, { label: 'Net', right: true }, { label: 'Status' }],
        rows: rows.map((r) => [r.name, r.role, money(r.rec_base ?? r.salary), money(r.allowance ?? 0), money(r.deduction ?? 0), r.net === null ? '—' : money(r.net), r.paid_date ? 'Paid ' + fmtDate(r.paid_date, true) : 'Unpaid']), totals: ['Total', '', '', '', '', money(rows.reduce((a, r) => a + (r.net ?? 0), 0)), ''] };
    }
    default: throw new Error('Unknown report');
  }
}
