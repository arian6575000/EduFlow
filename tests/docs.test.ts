import assert from 'node:assert/strict';
import { buildConfig } from '../src/config/engine';
import { certificateHtml, esc, receiptHtml, reportCardHtml, tableReportHtml, toCsv } from '../src/lib/docs';

const cfg = buildConfig('school', { name: 'A & B <School>', phone: '0300', address: 'Lahore', setupDone: true });
assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
const rc = receiptHtml(cfg, { receiptNo: 'RC-00001', date: '2027-01-02', studentName: 'Ali <b>Raza</b>', regNo: 'STU-0001', unitLabel: 'Class 5 - A', method: 'cash', reference: '', note: '', lines: [{ title: 'Monthly tuition', amount: 2500 }], amount: 2500, balanceAfter: 0 });
assert.ok(rc.includes('RC-00001') && rc.includes('Rs 2,500') && rc.includes('A &amp; B &lt;School&gt;') && !rc.includes('<b>Raza</b>'), 'escaped and complete');
assert.ok(rc.includes('RetailX Solution'), 'credit line');
const card = reportCardHtml(cfg, { examName: 'Mid term', unitLabel: 'Class 5', studentName: 'Ali', regNo: 'S1', rollNo: '1', guardian: 'Raza', classSize: 30, subjects: [{ name: 'Math', max: 100, pass: 40, obtained: 80, absent: false, passed: true }, { name: 'Urdu', max: 100, pass: 40, obtained: null, absent: true, passed: false }], total: 80, maxTotal: 200, percent: 40, grade: 'D', remark: 'Pass', position: 3, passed: false, complete: true, attendancePercent: 92 });
assert.ok(card.includes('Absent') && card.includes('3 of 30') && card.includes('Position') && card.includes('FAIL') && card.includes('92%'));
const cert = certificateHtml(cfg, { serial: 'CERT-2027-0001', kind: 'Merit certificate', title: '', studentName: 'Ali <i>', regNo: 'S1', unitLabel: 'Class 5', date: '2027-03-01', note: '' });
assert.ok(cert.includes('CERT-2027-0001') && cert.includes('Merit certificate') && cert.includes('OFFICIAL') && cert.includes('Ali &lt;i&gt;') && !cert.includes('Ali <i>'));
assert.ok(card.includes('Grading:') && card.includes('A+'), 'grading legend');
assert.ok(tableReportHtml(cfg, { title: 'Dues', columns: [{ label: 'Name' }, { label: 'Due', right: true }], rows: [], totals: ['Total', 0] }).includes('No records'));
assert.equal(toCsv(['a', 'b'], [['x,y', 'He said "hi"'], [1, 2]]), 'a,b\r\n"x,y","He said ""hi"""\r\n1,2');
console.log('docs.test ok');
