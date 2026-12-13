import { all, logActivity, now, num, one, run, str, tx } from './core';
import { admissionCharges, allocatePayment, balanceOf, chargeStatus, computeDiscount, DiscountRule, isDueMonth, NewCharge, PlanItem, recurringCharge, round2 } from '../services/fees';
import type { ChargeRow, DiscountRow, FeePlanItemRow, FeePlanView, PaymentView } from './types';
import type { FeePlanTemplate } from '../config/types';

async function planItems(planId: number): Promise<FeePlanItemRow[]> { return all<FeePlanItemRow>('SELECT * FROM fee_plan_items WHERE plan_id = ? ORDER BY position, id', [planId]); }
async function discountRules(studentId: number): Promise<DiscountRule[]> { return all<DiscountRule>('SELECT mode, value, applies_to, active FROM fee_discounts WHERE student_id = ? AND active = 1', [studentId]); }
async function insertCharge(studentId: number, enrollmentId: number | null, c: NewCharge): Promise<boolean> {
  const r = await run(`INSERT OR IGNORE INTO fee_charges (student_id, enrollment_id, title, kind, period, gross, discount, net, paid, due_date, status, note, created_at) VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?)`,
    [studentId, enrollmentId, c.title, c.kind, c.period, c.gross, c.discount, c.net, c.due_date, c.net <= 0 ? 'paid' : 'open', '', now()]);
  return r.changes > 0;
}

export const FeesRepo = {
  // ---------------- plans ----------------
  async listPlans(): Promise<FeePlanView[]> {
    const plans = await all<any>('SELECT * FROM fee_plans ORDER BY active DESC, name COLLATE NOCASE');
    const items = await all<FeePlanItemRow>('SELECT * FROM fee_plan_items ORDER BY plan_id, position, id');
    return plans.map((p) => ({ ...p, items: items.filter((i) => i.plan_id === p.id) }));
  },
  async getPlan(id: number): Promise<FeePlanView | null> {
    const p = await one<any>('SELECT * FROM fee_plans WHERE id = ?', [id]);
    return p ? { ...p, items: await planItems(id) } : null;
  },
  async savePlan(p: { id?: number; name: string; description?: string; active?: boolean; items: Omit<FeePlanItemRow, 'id' | 'plan_id' | 'position'>[] }): Promise<number> {
    const name = p.name.trim(); if (!name) throw new Error('Plan name is required');
    if (!p.items.length) throw new Error('Add at least one fee item');
    for (const it of p.items) {
      if (!it.title.trim()) throw new Error('Every fee item needs a title');
      if (!(num(it.amount) >= 0)) throw new Error('Amount must be a number');
      if (it.frequency === 'once' && (it.installments < 1 || it.installments > 36)) throw new Error('Installments must be between 1 and 36');
    }
    let id = p.id ?? 0;
    await tx(async () => {
      if (id) { await run('UPDATE fee_plans SET name=?, description=?, active=? WHERE id=?', [name, str(p.description), p.active === false ? 0 : 1, id]); await run('DELETE FROM fee_plan_items WHERE plan_id = ?', [id]); }
      else id = (await run('INSERT INTO fee_plans (name, description, active, created_at) VALUES (?,?,?,?)', [name, str(p.description), 1, now()])).lastInsertRowId;
      let pos = 0;
      for (const it of p.items) await run('INSERT INTO fee_plan_items (plan_id, position, title, kind, amount, frequency, installments, interval_months, due_day) VALUES (?,?,?,?,?,?,?,?,?)',
        [id, pos++, it.title.trim(), it.kind, num(it.amount), it.frequency, Math.max(1, Math.floor(num(it.installments)) || 1), Math.max(1, Math.floor(num(it.interval_months)) || 1), Math.min(28, Math.max(1, Math.floor(num(it.due_day)) || 10))]);
    });
    return id;
  },
  async deletePlan(id: number) { await run('DELETE FROM fee_plans WHERE id = ?', [id]); },
  async seedPlans(templates: FeePlanTemplate[]): Promise<void> {
    if ((await one<{ n: number }>('SELECT COUNT(*) n FROM fee_plans'))!.n > 0) return;
    for (const t of templates) await FeesRepo.savePlan({ name: t.name, description: t.description, items: t.items.map((i) => ({ title: i.title, kind: i.kind, amount: i.amount, frequency: i.frequency, installments: i.installments ?? 1, interval_months: i.intervalMonths ?? 1, due_day: i.dueDay ?? 10 })) });
  },

  // ---------------- discounts / scholarships ----------------
  async discounts(studentId: number): Promise<DiscountRow[]> { return all<DiscountRow>('SELECT * FROM fee_discounts WHERE student_id = ? ORDER BY active DESC, id DESC', [studentId]); },
  async saveDiscount(d: { id?: number; student_id: number; title: string; kind: 'discount' | 'scholarship'; mode: 'fixed' | 'percent'; value: number; applies_to: 'tuition' | 'all'; active?: boolean }): Promise<number> {
    if (!d.title.trim()) throw new Error('Title is required');
    if (!(d.value > 0)) throw new Error('Value must be greater than zero');
    if (d.mode === 'percent' && d.value > 100) throw new Error('Percent cannot be more than 100');
    if (d.id) { await run('UPDATE fee_discounts SET title=?, kind=?, mode=?, value=?, applies_to=?, active=? WHERE id=?', [d.title.trim(), d.kind, d.mode, d.value, d.applies_to, d.active === false ? 0 : 1, d.id]); return d.id; }
    return (await run('INSERT INTO fee_discounts (student_id, title, kind, mode, value, applies_to, active, created_at) VALUES (?,?,?,?,?,?,?,?)', [d.student_id, d.title.trim(), d.kind, d.mode, d.value, d.applies_to, 1, now()])).lastInsertRowId;
  },
  async deleteDiscount(id: number) { await run('DELETE FROM fee_discounts WHERE id = ?', [id]); },

  // ---------------- charges ----------------
  async createAdmissionCharges(studentId: number, enrollmentId: number, planId: number, startDate: string, includeFirst: boolean): Promise<number> {
    const items = (await planItems(planId)) as unknown as PlanItem[];
    const rules = await discountRules(studentId);
    let n = 0;
    for (const c of admissionCharges(items, startDate, rules, includeFirst)) if (await insertCharge(studentId, enrollmentId, c)) n++;
    return n;
  },
  async studentCharges(studentId: number, opts: { onlyOpen?: boolean } = {}): Promise<ChargeRow[]> {
    return all<ChargeRow>(`SELECT * FROM fee_charges WHERE student_id = ? ${opts.onlyOpen ? "AND status = 'open'" : ''} ORDER BY due_date DESC, id DESC`, [studentId]);
  },
  async addManualCharge(c: { student_id: number; title: string; amount: number; due_date: string; kind?: string; discount?: number }): Promise<number> {
    if (!c.title.trim()) throw new Error('Title is required');
    if (!(c.amount > 0)) throw new Error('Amount must be greater than zero');
    const discount = Math.min(c.amount, Math.max(0, c.discount || 0));
    const net = round2(c.amount - discount);
    const r = await run('INSERT INTO fee_charges (student_id, enrollment_id, title, kind, period, gross, discount, net, paid, due_date, status, note, created_at) VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?)',
      [c.student_id, null, c.title.trim(), c.kind || 'other', '', c.amount, discount, net, c.due_date, net <= 0 ? 'paid' : 'open', '', now()]);
    return r.lastInsertRowId;
  },
  /** Change the discount of an unpaid or partly paid charge. The new net amount can never drop below what was already paid. */
  async setChargeDiscount(id: number, discount: number) {
    const c = await one<ChargeRow>('SELECT * FROM fee_charges WHERE id = ?', [id]); if (!c) throw new Error('Charge not found');
    const d = Math.max(0, Math.min(c.gross, discount)); const net = round2(c.gross - d);
    if (net < c.paid) throw new Error(`Already paid ${c.paid}; the discount cannot go that high`);
    await run('UPDATE fee_charges SET discount = ?, net = ?, status = ? WHERE id = ?', [d, net, c.status === 'waived' ? 'waived' : chargeStatus(net, c.paid), id]);
  },
  async waiveCharge(id: number, waive: boolean) {
    const c = await one<ChargeRow>('SELECT * FROM fee_charges WHERE id = ?', [id]); if (!c) return;
    await run('UPDATE fee_charges SET status = ? WHERE id = ?', [waive ? 'waived' : chargeStatus(c.net, c.paid), id]);
  },
  async deleteCharge(id: number) {
    const c = await one<ChargeRow>('SELECT * FROM fee_charges WHERE id = ?', [id]);
    if (c && c.paid > 0) throw new Error('This fee has payments. Void the receipt first.');
    await run('DELETE FROM fee_charges WHERE id = ?', [id]);
  },

  /** Create recurring charges for a month for every active enrollment. Running it twice never duplicates (unique index). */
  async generateMonthly(ym: string): Promise<{ created: number; students: number }> {
    const enr = await all<any>(`SELECT e.id, e.student_id, e.start_date, e.fee_plan_id, u.fee_plan_id AS ufee, p.fee_plan_id AS pfee
      FROM enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'active' JOIN units u ON u.id = e.unit_id LEFT JOIN units p ON p.id = u.parent_id WHERE e.status = 'active'`);
    let created = 0; const touched = new Set<number>();
    await tx(async () => {
      const rulesCache = new Map<number, DiscountRule[]>(); const itemsCache = new Map<number, PlanItem[]>();
      for (const e of enr) {
        const planId = e.fee_plan_id ?? e.ufee ?? e.pfee; if (!planId) continue;
        if (!itemsCache.has(planId)) itemsCache.set(planId, (await planItems(planId)) as unknown as PlanItem[]);
        if (!rulesCache.has(e.student_id)) rulesCache.set(e.student_id, await discountRules(e.student_id));
        for (const it of itemsCache.get(planId)!) {
          if (it.frequency === 'once' || !(it.amount > 0)) continue;
          if (!isDueMonth(it.frequency, e.start_date.slice(0, 7), ym)) continue;
          if (await insertCharge(e.student_id, e.id, recurringCharge(it, ym, rulesCache.get(e.student_id)!))) { created++; touched.add(e.student_id); }
        }
      }
    });
    if (created) await logActivity('fees', `Monthly fees generated for ${ym}: ${created} charges`, `month:${ym}`);
    return { created, students: touched.size };
  },

  // ---------------- payments ----------------
  async nextReceiptNo(prefix: string): Promise<string> {
    const rows = await all<{ receipt_no: string }>('SELECT receipt_no FROM payments WHERE receipt_no LIKE ?', [`${prefix}-%`]);
    let max = 0; for (const r of rows) { const m = /(\d+)$/.exec(r.receipt_no); if (m) max = Math.max(max, parseInt(m[1], 10)); }
    return `${prefix}-${String(max + 1).padStart(5, '0')}`;
  },
  /** Collect a payment. `chargeIds` limits which dues are paid (oldest first); the amount can never exceed them. All-or-nothing. */
  async collect(p: { student_id: number; amount: number; date: string; method: string; reference?: string; note?: string; chargeIds?: number[]; prefix: string }): Promise<number> {
    const amount = round2(p.amount);
    if (!(amount > 0)) throw new Error('Enter an amount');
    let id = 0;
    await tx(async () => {
      let open = await all<ChargeRow>("SELECT * FROM fee_charges WHERE student_id = ? AND status = 'open' ORDER BY due_date, id", [p.student_id]);
      if (p.chargeIds && p.chargeIds.length) open = open.filter((c) => p.chargeIds!.includes(c.id));
      const { allocs, leftover } = allocatePayment(amount, open.map((c) => ({ id: c.id, due_date: c.due_date, balance: balanceOf(c) })));
      if (!allocs.length) throw new Error('There is nothing to pay for this student');
      if (leftover > 0) throw new Error(`Amount is more than the dues (${round2(amount - leftover)} due)`);
      const receipt = await FeesRepo.nextReceiptNo(p.prefix);
      id = (await run('INSERT INTO payments (receipt_no, student_id, date, amount, method, reference, note, created_at) VALUES (?,?,?,?,?,?,?,?)', [receipt, p.student_id, p.date, amount, p.method, str(p.reference), str(p.note), now()])).lastInsertRowId;
      for (const a of allocs) {
        await run('INSERT INTO payment_allocs (payment_id, charge_id, amount) VALUES (?,?,?)', [id, a.charge_id, a.amount]);
        const c = open.find((x) => x.id === a.charge_id)!; const paid = round2(c.paid + a.amount);
        await run('UPDATE fee_charges SET paid = ?, status = ? WHERE id = ?', [paid, chargeStatus(c.net, paid), c.id]);
      }
      const st = await one<{ name: string }>('SELECT name FROM students WHERE id = ?', [p.student_id]);
      await logActivity('payment', `${receipt}: ${amount} received from ${st?.name || 'student'}`, `payment:${id}`);
    });
    return id;
  },
  async voidPayment(id: number) {
    await tx(async () => {
      const allocs = await all<{ charge_id: number; amount: number }>('SELECT charge_id, amount FROM payment_allocs WHERE payment_id = ?', [id]);
      const pay = await one<{ receipt_no: string }>('SELECT receipt_no FROM payments WHERE id = ?', [id]);
      for (const a of allocs) {
        const c = await one<ChargeRow>('SELECT * FROM fee_charges WHERE id = ?', [a.charge_id]); if (!c) continue;
        const paid = Math.max(0, round2(c.paid - a.amount));
        await run('UPDATE fee_charges SET paid = ?, status = ? WHERE id = ?', [paid, c.status === 'waived' ? 'waived' : chargeStatus(c.net, paid), c.id]);
      }
      await run('DELETE FROM payments WHERE id = ?', [id]);
      await logActivity('payment', `Receipt ${pay?.receipt_no ?? id} voided`, '');
    });
  },
  async payments(f: { from?: string; to?: string; studentId?: number; q?: string; limit?: number } = {}): Promise<PaymentView[]> {
    const where: string[] = []; const p: any[] = [];
    if (f.from) { where.push('p.date >= ?'); p.push(f.from); }
    if (f.to) { where.push('p.date <= ?'); p.push(f.to); }
    if (f.studentId) { where.push('p.student_id = ?'); p.push(f.studentId); }
    if (f.q && f.q.trim()) { where.push('(LOWER(s.name) LIKE ? OR LOWER(p.receipt_no) LIKE ?)'); const q = `%${f.q.trim().toLowerCase()}%`; p.push(q, q); }
    return all<PaymentView>(`SELECT p.*, s.name AS student_name, s.reg_no FROM payments p JOIN students s ON s.id = p.student_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.date DESC, p.id DESC ${f.limit ? 'LIMIT ' + Math.floor(f.limit) : ''}`, p);
  },
  async receipt(id: number) {
    const pay = await one<PaymentView>('SELECT p.*, s.name AS student_name, s.reg_no FROM payments p JOIN students s ON s.id = p.student_id WHERE p.id = ?', [id]);
    if (!pay) return null;
    const lines = await all<{ title: string; period: string; amount: number; net: number; paid: number }>('SELECT c.title, c.period, a.amount, c.net, c.paid FROM payment_allocs a JOIN fee_charges c ON c.id = a.charge_id WHERE a.payment_id = ? ORDER BY c.due_date, c.id', [id]);
    const bal = await one<{ b: number }>("SELECT COALESCE(SUM(net - paid),0) AS b FROM fee_charges WHERE student_id = ? AND status = 'open'", [pay.student_id]);
    const unit = await one<{ label: string }>(`SELECT group_concat(CASE WHEN p.name IS NOT NULL THEN p.name || ' - ' || u.name ELSE u.name END, ', ') AS label FROM enrollments e JOIN units u ON u.id = e.unit_id LEFT JOIN units p ON p.id = u.parent_id WHERE e.student_id = ? AND e.status = 'active'`, [pay.student_id]);
    return { payment: pay, lines, balanceAfter: bal?.b || 0, unitLabel: unit?.label || '' };
  },

  // ---------------- dues & overview ----------------
  async dues(f: { unitId?: number; today: string; q?: string } = { today: '' }): Promise<{ student_id: number; name: string; reg_no: string; guardian_phone: string; phone: string; due: number; overdue: number; oldest: string; unit_labels: string }[]> {
    const where = ["c.status = 'open'"]; const p: any[] = [f.today];
    if (f.unitId) { where.push("EXISTS (SELECT 1 FROM enrollments e JOIN units u ON u.id = e.unit_id WHERE e.student_id = s.id AND e.status = 'active' AND (u.id = ? OR u.parent_id = ?))"); p.push(f.unitId, f.unitId); }
    if (f.q && f.q.trim()) { where.push('(LOWER(s.name) LIKE ? OR LOWER(s.reg_no) LIKE ?)'); const q = `%${f.q.trim().toLowerCase()}%`; p.push(q, q); }
    return all(`SELECT s.id AS student_id, s.name, s.reg_no, s.guardian_phone, s.phone, SUM(c.net - c.paid) AS due,
        SUM(CASE WHEN c.due_date < ? THEN c.net - c.paid ELSE 0 END) AS overdue, MIN(c.due_date) AS oldest,
        (SELECT group_concat(CASE WHEN pp.name IS NOT NULL THEN pp.name || ' - ' || u.name ELSE u.name END, ', ') FROM enrollments e JOIN units u ON u.id = e.unit_id LEFT JOIN units pp ON pp.id = u.parent_id WHERE e.student_id = s.id AND e.status = 'active') AS unit_labels
      FROM fee_charges c JOIN students s ON s.id = c.student_id WHERE ${where.join(' AND ')} GROUP BY s.id HAVING due > 0 ORDER BY overdue DESC, due DESC`, p);
  },
  async totals(ym: string, today: string) {
    const [from, to] = [ym + '-01', ym + '-31'];
    const collected = await one<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE date >= ? AND date <= ?', [from, to]);
    const billed = await one<{ s: number }>("SELECT COALESCE(SUM(net),0) AS s FROM fee_charges WHERE due_date >= ? AND due_date <= ? AND status != 'waived'", [from, to]);
    const dues = await one<{ s: number; n: number; o: number }>("SELECT COALESCE(SUM(net-paid),0) AS s, COUNT(DISTINCT student_id) AS n, COALESCE(SUM(CASE WHEN due_date < ? THEN net-paid ELSE 0 END),0) AS o FROM fee_charges WHERE status='open'", [today]);
    return { collected: collected?.s || 0, billed: billed?.s || 0, duesTotal: dues?.s || 0, duesStudents: dues?.n || 0, overdue: dues?.o || 0 };
  },
  computeDiscount,
};
