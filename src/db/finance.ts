import { all, logActivity, now, one, run, str } from './core';
import { addMonthsYm, monthRange } from '../lib/dates';
import type { MoneyRow } from './types';

type Kind = 'incomes' | 'expenses';
const money = (table: Kind) => ({
  async list(f: { from?: string; to?: string; category?: string } = {}): Promise<MoneyRow[]> {
    const where: string[] = []; const p: any[] = [];
    if (f.from) { where.push('date >= ?'); p.push(f.from); }
    if (f.to) { where.push('date <= ?'); p.push(f.to); }
    if (f.category) { where.push('category = ?'); p.push(f.category); }
    return all<MoneyRow>(`SELECT * FROM ${table} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY date DESC, id DESC`, p);
  },
  async save(r: { id?: number; date: string; category: string; amount: number; note?: string }): Promise<number> {
    if (!(r.amount > 0)) throw new Error('Amount must be greater than zero');
    if (!r.date) throw new Error('Date is required');
    if (r.id) { await run(`UPDATE ${table} SET date=?, category=?, amount=?, note=? WHERE id=?`, [r.date, r.category || 'Other', r.amount, str(r.note), r.id]); return r.id; }
    const id = (await run(`INSERT INTO ${table} (date, category, amount, note, created_at) VALUES (?,?,?,?,?)`, [r.date, r.category || 'Other', r.amount, str(r.note), now()])).lastInsertRowId;
    await logActivity(table === 'expenses' ? 'expense' : 'income', `${table === 'expenses' ? 'Expense' : 'Income'}: ${r.category} ${r.amount}`, `${table}:${id}`);
    return id;
  },
  async remove(id: number) { await run(`DELETE FROM ${table} WHERE id = ?`, [id]); },
});

export const FinanceRepo = {
  incomes: money('incomes'),
  expenses: money('expenses'),

  /** Money in / out for a date range. Fees come from receipts, salaries from paid salary records, the rest from the income / expense books. */
  async summary(from: string, to: string) {
    const fees = (await one<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE date >= ? AND date <= ?', [from, to]))!.s;
    const other = (await one<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM incomes WHERE date >= ? AND date <= ?', [from, to]))!.s;
    const exp = (await one<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM expenses WHERE date >= ? AND date <= ?', [from, to]))!.s;
    const sal = (await one<{ s: number }>("SELECT COALESCE(SUM(net),0) AS s FROM salary_records WHERE paid_date != '' AND paid_date >= ? AND paid_date <= ?", [from, to]))!.s;
    const income = fees + other, expense = exp + sal;
    return { fees, otherIncome: other, income, expenses: exp, salaries: sal, expense, net: income - expense };
  },
  async month(ym: string) { const [f, t] = monthRange(ym); return FinanceRepo.summary(f, t); },
  async months(endYm: string, count: number) {
    const out = [];
    for (let i = count - 1; i >= 0; i--) { const ym = addMonthsYm(endYm, -i); out.push({ ym, ...(await FinanceRepo.month(ym)) }); }
    return out;
  },
  async expenseByCategory(from: string, to: string) {
    return all<{ category: string; total: number }>('SELECT category, SUM(amount) AS total FROM expenses WHERE date >= ? AND date <= ? GROUP BY category ORDER BY total DESC', [from, to]);
  },
};
