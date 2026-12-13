// Pure fee logic (no database): discounts, installments, schedules, payment allocation.
import { addMonthsYm, addMonthsYmd, dueDateFor } from '../lib/dates';
import type { FeeFrequency } from '../config/types';

export const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

export interface DiscountRule { mode: 'fixed' | 'percent'; value: number; applies_to: 'tuition' | 'all'; active?: number | boolean }
export type ChargeKind = 'admission' | 'tuition' | 'course' | 'installment' | 'other';

/** Discount for one charge. Fixed amounts and percentages add up and can never exceed the gross amount. */
export function computeDiscount(gross: number, kind: string, rules: DiscountRule[]): number {
  const isTuition = kind === 'tuition' || kind === 'course' || kind === 'installment';
  let d = 0;
  for (const r of rules) {
    if (r.active === 0 || r.active === false) continue;
    if (r.applies_to === 'tuition' && !isTuition) continue;
    d += r.mode === 'percent' ? (gross * Math.max(0, Math.min(100, r.value))) / 100 : Math.max(0, r.value);
  }
  return round2(Math.min(gross, d));
}

/** Split a total into `count` parts that add up exactly (whole rupees; the remainder goes to the first parts). */
export function splitInstallments(total: number, count: number): number[] {
  const n = Math.max(1, Math.floor(count) || 1);
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / n / 100) * 100;
  const parts = Array(n).fill(base) as number[];
  let rest = cents - base * n;
  for (let i = 0; rest > 0; i = (i + 1) % n) { const add = Math.min(100, rest); parts[i] += add; rest -= add; }
  return parts.map((c) => c / 100);
}

export interface PlanItem { title: string; kind: string; amount: number; frequency: FeeFrequency | string; installments: number; interval_months: number; due_day: number }
export interface NewCharge { title: string; kind: ChargeKind; period: string; gross: number; discount: number; net: number; due_date: string }

/** Charges created when a student is enrolled: one-time items (admission, course fee in installments) and, optionally, the first recurring period. */
export function admissionCharges(items: PlanItem[], startDate: string, rules: DiscountRule[], includeFirstPeriod: boolean): NewCharge[] {
  const out: NewCharge[] = [];
  const startYm = startDate.slice(0, 7);
  for (const it of items) {
    if (!(it.amount > 0)) continue;
    if (it.frequency === 'once') {
      const n = Math.max(1, it.installments || 1);
      if (n === 1) {
        const kind: ChargeKind = it.kind === 'admission' ? 'admission' : it.kind === 'course' ? 'course' : it.kind === 'tuition' ? 'tuition' : 'other';
        const discount = computeDiscount(it.amount, kind, rules);
        out.push({ title: it.title, kind, period: '', gross: it.amount, discount, net: round2(it.amount - discount), due_date: startDate });
      } else {
        const parts = splitInstallments(it.amount, n);
        parts.forEach((g, i) => {
          const discount = computeDiscount(g, 'installment', rules);
          out.push({ title: `${it.title} (${i + 1}/${n})`, kind: 'installment', period: `inst-${i + 1}`, gross: g, discount, net: round2(g - discount), due_date: addMonthsYmd(startDate, i * Math.max(1, it.interval_months || 1)) });
        });
      }
    } else if (includeFirstPeriod) {
      const discount = computeDiscount(it.amount, it.kind, rules);
      out.push({ title: it.title, kind: it.kind === 'course' ? 'course' : 'tuition', period: startYm, gross: it.amount, discount, net: round2(it.amount - discount), due_date: dueDateFor(startYm, it.due_day) });
    }
  }
  return out;
}

/** Is a recurring item due in month `ym` for an enrollment that started in `startYm`? */
export function isDueMonth(freq: string, startYm: string, ym: string): boolean {
  if (ym < startYm) return false;
  if (freq === 'monthly') return true;
  const [sy, sm] = startYm.split('-').map(Number), [y, m] = ym.split('-').map(Number);
  const diff = (y - sy) * 12 + (m - sm);
  if (freq === 'quarterly') return diff % 3 === 0;
  if (freq === 'yearly') return diff % 12 === 0;
  return false;
}

export function recurringCharge(it: PlanItem, ym: string, rules: DiscountRule[]): NewCharge {
  const kind: ChargeKind = it.kind === 'course' ? 'course' : 'tuition';
  const discount = computeDiscount(it.amount, kind, rules);
  return { title: it.title, kind, period: ym, gross: it.amount, discount, net: round2(it.amount - discount), due_date: dueDateFor(ym, it.due_day) };
}

export interface OpenCharge { id: number; due_date: string; balance: number }
/** Spread a payment over charges, oldest due date first. Returns allocations and what could not be placed. */
export function allocatePayment(amount: number, open: OpenCharge[]): { allocs: { charge_id: number; amount: number }[]; leftover: number } {
  let left = round2(amount);
  const allocs: { charge_id: number; amount: number }[] = [];
  for (const c of [...open].sort((a, b) => a.due_date.localeCompare(b.due_date) || a.id - b.id)) {
    if (left <= 0) break;
    const take = round2(Math.min(left, c.balance));
    if (take > 0) { allocs.push({ charge_id: c.id, amount: take }); left = round2(left - take); }
  }
  return { allocs, leftover: left };
}

export const chargeStatus = (net: number, paid: number): 'open' | 'paid' => (round2(net - paid) <= 0 ? 'paid' : 'open');
export const balanceOf = (c: { net: number; paid: number; status?: string }) => (c.status === 'waived' ? 0 : Math.max(0, round2(c.net - c.paid)));
export const nextReceiptNo = (prefix: string, last: number) => `${prefix}-${String(last + 1).padStart(5, '0')}`;
export { addMonthsYm };
