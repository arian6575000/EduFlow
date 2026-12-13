// Printable documents as plain HTML strings (pure, no native imports) so they can be unit tested and printed / saved as PDF with expo-print.
import type { InstituteConfig } from '../config/types';
import { fmtDate, fmtMonth } from './dates';
import { CREDIT } from './brand';

export const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const moneyFmt = (cfg: Pick<InstituteConfig, 'currency'>, n: number) => `${cfg.currency || 'Rs'} ${Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

const CSS = `
  *{box-sizing:border-box} body{font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;color:#1F1B33;margin:0;padding:24px;font-size:13px}
  .head{display:flex;align-items:center;gap:14px;border-bottom:3px solid #6B4EE6;padding-bottom:12px;margin-bottom:14px}
  .head img{width:56px;height:56px;object-fit:contain;border-radius:10px}
  .head h1{margin:0;font-size:20px;color:#3B2D8A} .head p{margin:2px 0 0;color:#6b6783;font-size:12px}
  h2{font-size:16px;margin:0 0 10px;color:#3B2D8A} table{width:100%;border-collapse:collapse;margin:8px 0}
  th{background:#EEE9FD;color:#3B2D8A;text-align:left;padding:7px 8px;font-size:12px} td{padding:7px 8px;border-bottom:1px solid #ECE8F6;font-size:12.5px}
  td.r,th.r{text-align:right} .kv{display:flex;flex-wrap:wrap;gap:4px 24px;margin-bottom:10px} .kv div{min-width:44%}.kv b{color:#6b6783;font-weight:600;margin-right:6px}
  .total{font-size:15px;font-weight:700;text-align:right;margin-top:8px} .badge{display:inline-block;padding:2px 10px;border-radius:10px;font-weight:700;font-size:12px}
  .pass{background:#E3F6EE;color:#1C9A70}.fail{background:#FDE9EE;color:#D6456B} .foot{margin-top:22px;color:#8C88A3;font-size:11px;text-align:center;border-top:1px solid #ECE8F6;padding-top:8px}
  .sign{display:flex;justify-content:space-between;margin-top:46px}.sign div{width:30%;border-top:1px solid #1F1B33;text-align:center;padding-top:4px;font-size:12px}
  .cert{border:8px double #6B4EE6;padding:36px 30px;text-align:center;min-height:620px}.cert h1{font-size:30px;color:#3B2D8A;margin:10px 0}.cert .name{font-size:28px;font-weight:700;margin:18px 0;border-bottom:2px solid #6B4EE6;display:inline-block;padding:0 24px}
  .idcard{width:300px;border:2px solid #6B4EE6;border-radius:16px;overflow:hidden;margin:0 auto}.idcard .top{background:#6B4EE6;color:#fff;padding:10px;text-align:center;font-weight:700}.idcard .body{padding:14px;text-align:center}
  .idcard img.ph{width:90px;height:90px;border-radius:12px;object-fit:cover;margin-bottom:8px}.idcard .n{font-size:17px;font-weight:700}
  @page{margin:12mm}
`;

function header(cfg: InstituteConfig, title?: string, sub?: string): string {
  const logo = cfg.logo && cfg.logo.startsWith('data:image') ? `<img src="${esc(cfg.logo)}"/>` : '';
  return `<div class="head">${logo}<div style="flex:1"><h1>${esc(cfg.name || 'Institute')}</h1><p>${esc([cfg.address, cfg.phone].filter(Boolean).join(' · '))}</p></div>${title ? `<div style="text-align:right"><h2 style="margin:0">${esc(title)}</h2><p style="margin:2px 0 0;color:#6b6783">${esc(sub || '')}</p></div>` : ''}</div>`;
}
const wrap = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${CSS}</style></head><body>${body}<div class="foot">${esc(CREDIT)}</div></body></html>`;

// ------------------------------------------------------------ receipt
export interface ReceiptData {
  receiptNo: string; date: string; studentName: string; regNo: string; unitLabel: string; method: string; reference: string; note: string;
  lines: { title: string; amount: number }[]; amount: number; balanceAfter: number;
}
export function receiptHtml(cfg: InstituteConfig, r: ReceiptData): string {
  const rows = r.lines.map((l) => `<tr><td>${esc(l.title)}</td><td class="r">${esc(moneyFmt(cfg, l.amount))}</td></tr>`).join('');
  return wrap(`${header(cfg, 'Fee receipt', r.receiptNo)}
    <div class="kv"><div><b>${esc(cfg.terms.student)}:</b>${esc(r.studentName)}</div><div><b>Reg no:</b>${esc(r.regNo)}</div>
    <div><b>Date:</b>${esc(fmtDate(r.date))}</div><div><b>${esc(cfg.terms.parent)}:</b>${esc(r.unitLabel || '—')}</div>
    <div><b>Method:</b>${esc(r.method)}${r.reference ? ' · ' + esc(r.reference) : ''}</div></div>
    <table><tr><th>Description</th><th class="r">Amount</th></tr>${rows}</table>
    <div class="total">Received: ${esc(moneyFmt(cfg, r.amount))}</div>
    <div style="text-align:right;color:#6b6783">Balance after this payment: <b>${esc(moneyFmt(cfg, r.balanceAfter))}</b></div>
    ${r.note ? `<p>Note: ${esc(r.note)}</p>` : ''}
    <div class="sign"><div>Received by</div><div>Stamp</div></div>
    <p style="text-align:center;color:#6b6783;margin-top:14px">${esc(cfg.receiptFooter)}</p>`);
}

// ------------------------------------------------------------ report card
export interface ReportCardData {
  examName: string; unitLabel: string; studentName: string; regNo: string; rollNo: string; guardian: string; classSize: number;
  subjects: { name: string; max: number; pass: number; obtained: number | null; absent: boolean; passed: boolean | null }[];
  total: number; maxTotal: number; percent: number; grade: string; remark: string; position: number | null; passed: boolean; complete: boolean; attendancePercent: number | null;
}
export function reportCardHtml(cfg: InstituteConfig, d: ReportCardData): string {
  const rows = d.subjects.map((s) => `<tr><td>${esc(s.name)}</td><td class="r">${s.max}</td><td class="r">${s.pass}</td><td class="r">${s.absent ? 'Absent' : s.obtained ?? '—'}</td><td>${s.passed === null ? '' : `<span class="badge ${s.passed ? 'pass' : 'fail'}">${s.passed ? 'Pass' : 'Fail'}</span>`}</td></tr>`).join('');
  const remarks = cfg.extra['result card remarks'];
  return wrap(`${header(cfg, 'Report card', d.examName)}
    <div class="kv"><div><b>${esc(cfg.terms.student)}:</b>${esc(d.studentName)}</div><div><b>Reg no:</b>${esc(d.regNo)}</div>
    <div><b>${esc(cfg.terms.parent)}:</b>${esc(d.unitLabel)}</div><div><b>${esc(cfg.terms.roll)}:</b>${esc(d.rollNo || '—')}</div>
    ${d.guardian ? `<div><b>${esc(cfg.terms.guardian)}:</b>${esc(d.guardian)}</div>` : ''}${d.attendancePercent !== null ? `<div><b>Attendance:</b>${d.attendancePercent}%</div>` : ''}</div>
    <table><tr><th>Subject</th><th class="r">Max</th><th class="r">Pass</th><th class="r">Obtained</th><th>Result</th></tr>${rows}
    <tr><td><b>Total</b></td><td class="r"><b>${d.maxTotal}</b></td><td></td><td class="r"><b>${d.total}</b></td><td></td></tr></table>
    <div class="kv"><div><b>Percentage:</b>${d.percent}%</div><div><b>Grade:</b>${esc(d.grade)} (${esc(d.remark)})</div>
    <div><b>Result:</b>${d.complete ? `<span class="badge ${d.passed ? 'pass' : 'fail'}">${d.passed ? 'PASS' : 'FAIL'}</span>` : 'Incomplete'}</div>
    ${d.position ? `<div><b>Position:</b>${d.position} of ${d.classSize}</div>` : ''}</div>
    ${remarks ? `<p><b>Remarks:</b> ${esc(remarks)}</p>` : ''}
    <div class="sign"><div>Class teacher</div><div>Guardian</div><div>Principal / Director</div></div>`);
}

// ------------------------------------------------------------ certificate
export function certificateHtml(cfg: InstituteConfig, c: { serial: string; kind: string; title: string; studentName: string; regNo: string; unitLabel: string; date: string; note: string }): string {
  return wrap(`<div class="cert">${cfg.logo && cfg.logo.startsWith('data:image') ? `<img src="${esc(cfg.logo)}" style="width:70px;height:70px;object-fit:contain"/>` : ''}
    <div style="font-size:18px;color:#6b6783">${esc(cfg.name)}</div><h1>${esc(c.kind)}</h1>
    <p style="margin-top:34px">This is to certify that</p><div class="name">${esc(c.studentName)}</div>
    <p>(Reg no ${esc(c.regNo)}${c.unitLabel ? ' · ' + esc(c.unitLabel) : ''})</p>
    <p style="font-size:15px;line-height:1.7;margin:18px 40px">${esc(c.title || 'has been a student of this institute and has fulfilled the requirements.')}</p>
    ${c.note ? `<p style="color:#6b6783">${esc(c.note)}</p>` : ''}
    <p style="margin-top:30px">Date of issue: <b>${esc(fmtDate(c.date))}</b> &nbsp;·&nbsp; Serial: <b>${esc(c.serial)}</b></p>
    <div class="sign"><div>Class teacher</div><div>Stamp</div><div>Principal / Director</div></div></div>`);
}

// ------------------------------------------------------------ ID card
export function idCardHtml(cfg: InstituteConfig, s: { name: string; regNo: string; unitLabel: string; guardian: string; phone: string; photoDataUrl?: string; session?: string }): string {
  return wrap(`<div style="margin-top:20px"><div class="idcard"><div class="top">${esc(cfg.name)}</div><div class="body">
    ${s.photoDataUrl ? `<img class="ph" src="${esc(s.photoDataUrl)}"/>` : ''}<div class="n">${esc(s.name)}</div>
    <div style="color:#6b6783">${esc(cfg.terms.student)} · ${esc(s.regNo)}</div>
    <div style="margin-top:8px">${esc(s.unitLabel)}</div>${s.session ? `<div style="color:#6b6783">${esc(s.session)}</div>` : ''}
    ${s.guardian ? `<div style="margin-top:6px;font-size:12px">${esc(cfg.terms.guardian)}: ${esc(s.guardian)}</div>` : ''}${s.phone ? `<div style="font-size:12px">${esc(s.phone)}</div>` : ''}
    </div></div></div>`);
}

// ------------------------------------------------------------ generic table report
export interface TableReport { title: string; subtitle?: string; columns: { label: string; right?: boolean }[]; rows: (string | number)[][]; totals?: (string | number)[]; summary?: [string, string][] }
export function tableReportHtml(cfg: InstituteConfig, r: TableReport): string {
  const head = r.columns.map((c) => `<th class="${c.right ? 'r' : ''}">${esc(c.label)}</th>`).join('');
  const body = r.rows.map((row) => `<tr>${row.map((v, i) => `<td class="${r.columns[i]?.right ? 'r' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('');
  const tot = r.totals ? `<tr>${r.totals.map((v, i) => `<td class="${r.columns[i]?.right ? 'r' : ''}"><b>${esc(v)}</b></td>`).join('')}</tr>` : '';
  const sum = r.summary?.length ? `<div class="kv">${r.summary.map(([k, v]) => `<div><b>${esc(k)}:</b>${esc(v)}</div>`).join('')}</div>` : '';
  return wrap(`${header(cfg, r.title, r.subtitle)}${sum}<table><tr>${head}</tr>${body || `<tr><td colspan="${r.columns.length}" style="text-align:center;color:#8C88A3">No records</td></tr>`}${tot}</table>
    <p style="color:#8C88A3;font-size:11px">Generated on ${esc(fmtDate(new Date().toISOString().slice(0, 10)))}</p>`);
}

export function toCsv(columns: string[], rows: (string | number)[][]): string {
  const q = (v: string | number) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [columns, ...rows].map((r) => r.map(q).join(',')).join('\r\n');
}
export { fmtMonth };
