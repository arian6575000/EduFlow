import assert from 'node:assert/strict';
import { admissionCharges, allocatePayment, computeDiscount, isDueMonth, splitInstallments } from '../src/services/fees';
import { addMonthsYmd, dueDateFor } from '../src/lib/dates';
import { summarize } from '../src/services/attendance';

// installments add up exactly and spread the remainder
assert.deepEqual(splitInstallments(15000, 3), [5000, 5000, 5000]);
assert.deepEqual(splitInstallments(10000, 3), [3334, 3333, 3333]);
assert.equal(splitInstallments(9999.5, 4).reduce((a, b) => a + b, 0), 9999.5);
assert.deepEqual(splitInstallments(100, 1), [100]);

// discounts: fixed + percent, capped, tuition-only rules
assert.equal(computeDiscount(1000, 'tuition', [{ mode: 'percent', value: 10, applies_to: 'tuition' }]), 100);
assert.equal(computeDiscount(1000, 'admission', [{ mode: 'percent', value: 10, applies_to: 'tuition' }]), 0);
assert.equal(computeDiscount(1000, 'admission', [{ mode: 'fixed', value: 300, applies_to: 'all' }]), 300);
assert.equal(computeDiscount(1000, 'tuition', [{ mode: 'fixed', value: 900, applies_to: 'all' }, { mode: 'percent', value: 50, applies_to: 'all' }]), 1000, 'never more than the fee');
assert.equal(computeDiscount(1000, 'tuition', [{ mode: 'percent', value: 100, applies_to: 'tuition', active: 0 }]), 0, 'inactive ignored');

// dates
assert.equal(addMonthsYmd('2026-01-31', 1), '2026-02-28');
assert.equal(addMonthsYmd('2026-11-15', 3), '2027-02-15');
assert.equal(dueDateFor('2026-02', 31), '2026-02-28');
assert.equal(isDueMonth('monthly', '2026-03', '2026-02'), false);
assert.equal(isDueMonth('monthly', '2026-03', '2026-04'), true);
assert.equal(isDueMonth('quarterly', '2026-01', '2026-04'), true);
assert.equal(isDueMonth('quarterly', '2026-01', '2026-03'), false);
assert.equal(isDueMonth('yearly', '2026-01', '2027-01'), true);

// admission charges for a course in 3 installments + registration
const items = [
  { title: 'Registration fee', kind: 'admission', amount: 1000, frequency: 'once', installments: 1, interval_months: 1, due_day: 10 },
  { title: 'Course fee', kind: 'course', amount: 15000, frequency: 'once', installments: 3, interval_months: 1, due_day: 10 },
];
const ch = admissionCharges(items, '2026-12-01', [{ mode: 'percent', value: 10, applies_to: 'tuition' }], false);
assert.equal(ch.length, 4);
assert.deepEqual(ch.map((c) => c.net), [1000, 4500, 4500, 4500]);
assert.deepEqual(ch.slice(1).map((c) => c.due_date), ['2026-12-01', '2027-01-01', '2027-02-01']);
// monthly plan: first period only when asked
const monthly = [{ title: 'Monthly fee', kind: 'tuition', amount: 2500, frequency: 'monthly', installments: 1, interval_months: 1, due_day: 10 }];
assert.equal(admissionCharges(monthly, '2026-12-05', [], false).length, 0);
const first = admissionCharges(monthly, '2026-12-05', [], true); assert.equal(first.length, 1); assert.equal(first[0].period, '2026-12'); assert.equal(first[0].due_date, '2026-12-10');

// allocation oldest first, partial last, leftover reported
const open = [{ id: 2, due_date: '2026-02-10', balance: 500 }, { id: 1, due_date: '2026-01-10', balance: 300 }, { id: 3, due_date: '2026-03-10', balance: 800 }];
assert.deepEqual(allocatePayment(1000, open), { allocs: [{ charge_id: 1, amount: 300 }, { charge_id: 2, amount: 500 }, { charge_id: 3, amount: 200 }], leftover: 0 });
assert.equal(allocatePayment(5000, open).leftover, 3400);
assert.deepEqual(allocatePayment(0, open).allocs, []);

// attendance percentage rules
const s = summarize(['P', 'P', 'L', 'A', 'LV'], { lateAsPresent: true, leaveExcluded: false });
assert.equal(s.percent, 60); assert.equal(s.total, 5);
assert.equal(summarize(['P', 'P', 'L', 'A', 'LV'], { lateAsPresent: false, leaveExcluded: true }).percent, 50);
assert.equal(summarize([], { lateAsPresent: true, leaveExcluded: false }).percent, null);
assert.equal(summarize(['LV', 'LV'], { lateAsPresent: true, leaveExcluded: true }).percent, null);
console.log('fees.test ok');
