// Printable documents as plain HTML strings (pure, no native imports) so they can be unit tested and printed / saved as PDF with expo-print.
import type { InstituteConfig } from '../config/types';
import { fmtDate, fmtMonth } from './dates';
import { CREDIT } from './brand';

export const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const moneyFmt = (cfg: Pick<InstituteConfig, 'currency'>, n: number) => `${cfg.currency || 'Rs'} ${Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

const INK = '#1B1538', PURPLE = '#5A3FD0', DEEP = '#2B1D6B', GOLD = '#B8902F', SOFT = '#6B6783', LINE = '#E7E2F5';
const CSS = `
  *{box-sizing:border-box} body{font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;color:${INK};margin:0;padding:22px;font-size:13px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .head{display:flex;align-items:center;gap:14px;padding-bottom:12px;margin-bottom:14px;border-bottom:3px solid ${PURPLE}}
  .head img{width:58px;height:58px;object-fit:contain;border-radius:10px}
  .head h1{margin:0;font-size:20px;color:${DEEP};letter-spacing:.2px} .head p{margin:2px 0 0;color:${SOFT};font-size:12px}
  .doc{margin-left:auto;text-align:right}.doc b{display:block;font-size:15px;color:${PURPLE};letter-spacing:2px;text-transform:uppercase}.doc span{color:${SOFT};font-size:12px}
  h2{font-size:15px;margin:16px 0 8px;color:${DEEP}} table{width:100%;border-collapse:collapse}
  th{background:${DEEP};color:#fff;text-align:left;padding:8px 9px;font-size:11.5px;letter-spacing:.4px;text-transform:uppercase}
  td{padding:8px 9px;border-bottom:1px solid ${LINE};font-size:12.5px} tr:nth-child(even) td{background:#FAF8FF}
  td.r,th.r{text-align:right} .kv{display:flex;flex-wrap:wrap;gap:6px 24px;margin:8px 0 12px}.kv div{min-width:44%}.kv b{color:${SOFT};font-weight:600;margin-right:6px}
  .badge{display:inline-block;padding:2px 10px;border-radius:10px;font-weight:700;font-size:11.5px}.pass{background:#DDF7EA;color:#0F6B4D}.fail{background:#FFE3EC;color:#B8325A}
  .box{border:1px solid ${LINE};border-radius:12px;padding:12px 14px;background:#FCFBFF}
  .tiles{display:flex;gap:10px;margin:14px 0}.tile{flex:1;border:1px solid ${LINE};border-radius:12px;padding:10px 12px;text-align:center;background:#fff}
  .tile small{display:block;color:${SOFT};font-size:10.5px;letter-spacing:.8px;text-transform:uppercase}.tile strong{font-size:20px;color:${DEEP}}
  .bar{height:6px;border-radius:3px;background:#EEE9FD;overflow:hidden;margin-top:4px}.bar i{display:block;height:6px;background:${PURPLE}}
  .stamp{border:3px solid;border-radius:10px;padding:4px 14px;font-weight:800;letter-spacing:3px;font-size:18px;transform:rotate(-6deg);display:inline-block}
  .sign{display:flex;justify-content:space-between;gap:24px;margin-top:48px}.sign div{flex:1;border-top:1px solid ${INK};text-align:center;padding-top:5px;font-size:11.5px;color:${SOFT}}
  .foot{margin-top:20px;color:#8C88A3;font-size:10.5px;text-align:center;border-top:1px solid ${LINE};padding-top:8px}
  .legend{font-size:10.5px;color:${SOFT};margin-top:10px}.legend span{display:inline-block;margin:0 10px 3px 0}
  .cert{position:relative;border:10px double ${PURPLE};padding:8px;min-height:880px}
  .cert .in{border:1.5px solid ${GOLD};padding:46px 30px 30px;min-height:850px;text-align:center;position:relative;background:#FFFEFB;display:flex;flex-direction:column;justify-content:space-between}
  .cert .corner{position:absolute;width:34px;height:34px;border:3px solid ${GOLD}}
  .cert .c1{top:8px;left:8px;border-right:0;border-bottom:0}.cert .c2{top:8px;right:8px;border-left:0;border-bottom:0}.cert .c3{bottom:8px;left:8px;border-right:0;border-top:0}.cert .c4{bottom:8px;right:8px;border-left:0;border-top:0}
  .cert .org{font-size:13px;letter-spacing:5px;text-transform:uppercase;color:${DEEP};font-weight:700}
  .cert h1{font-family:Georgia,'Times New Roman',serif;font-size:42px;letter-spacing:5px;text-transform:uppercase;color:${PURPLE};margin:14px 0 4px}
  .orn{display:flex;align-items:center;justify-content:center;gap:10px;color:${GOLD};margin:6px 0 18px}.orn i{display:block;height:1.5px;width:90px;background:${GOLD}}
  .cert .lead{font-family:Georgia,serif;font-style:italic;color:${SOFT};font-size:15px}
  .cert .name{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:700;font-size:42px;color:${INK};display:inline-block;padding:4px 34px;margin:18px 0 8px;border-bottom:2px solid ${GOLD}}
  .cert .body{font-size:16.5px;line-height:1.8;color:#3A3558;margin:20px 30px}
  .seal{width:104px;height:104px;border-radius:50%;margin:0 auto;border:3px double ${GOLD};background:radial-gradient(circle,#FFF6D8,#F1DFA4);display:flex;align-items:center;justify-content:center;flex-direction:column;color:#7A5A10;font-weight:800;font-size:9px;letter-spacing:1.5px}
  .seal b{font-size:26px;line-height:1}
  .idcard{width:300px;border:2px solid ${PURPLE};border-radius:16px;overflow:hidden;margin:0 auto}.idcard .top{background:${PURPLE};color:#fff;padding:10px;text-align:center;font-weight:700}.idcard .body{padding:14px;text-align:center}
  .idcard img.ph{width:90px;height:90px;border-radius:12px;object-fit:cover;margin-bottom:8px}.idcard .n{font-size:17px;font-weight:700}
  @page{margin:11mm}
`;

function logoOf(cfg: InstituteConfig, size = 58) { return cfg.logo && cfg.logo.startsWith('data:image') ? `<img src="${esc(cfg.logo)}" style="width:${size}px;height:${size}px;object-fit:contain"/>` : ''; }
function header(cfg: InstituteConfig, title?: string, sub?: string): string {
  return `<div class="head">${logoOf(cfg)}<div><h1>${esc(cfg.name || 'Institute')}</h1><p>${esc([cfg.address, cfg.phone].filter(Boolean).join(' · '))}</p></div>${title ? `<div class="doc"><b>${esc(title)}</b><span>${esc(sub || '')}</span></div>` : ''}</div>`;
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
    <div class="box"><div class="kv" style="margin:0"><div><b>${esc(cfg.terms.student)}:</b>${esc(r.studentName)}</div><div><b>Reg no:</b>${esc(r.regNo)}</div>
    <div><b>Date:</b>${esc(fmtDate(r.date))}</div><div><b>${esc(cfg.terms.parent)}:</b>${esc(r.unitLabel || '—')}</div>
    <div><b>Method:</b>${esc(r.method)}${r.reference ? ' · ' + esc(r.reference) : ''}</div></div></div>
    <h2>Payment details</h2>
    <table><tr><th>Description</th><th class="r">Amount</th></tr>${rows}</table>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px">
      <span class="stamp" style="color:#0F6B4D;border-color:#0F6B4D">PAID</span>
      <div style="text-align:right"><div style="color:${SOFT};font-size:11px;letter-spacing:1px;text-transform:uppercase">Received</div><div style="font-size:26px;font-weight:800;color:${DEEP}">${esc(moneyFmt(cfg, r.amount))}</div>
      <div style="color:${SOFT}">Balance after this payment: <b>${esc(moneyFmt(cfg, r.balanceAfter))}</b></div></div></div>
    ${r.note ? `<p>Note: ${esc(r.note)}</p>` : ''}
    <div class="sign"><div>Received by</div><div>Stamp</div></div>
    <p style="text-align:center;color:${SOFT};margin-top:14px">${esc(cfg.receiptFooter)}</p>`);
}

// ------------------------------------------------------------ report card
export interface ReportCardData {
  examName: string; unitLabel: string; studentName: string; regNo: string; rollNo: string; guardian: string; classSize: number;
  subjects: { name: string; max: number; pass: number; obtained: number | null; absent: boolean; passed: boolean | null }[];
  total: number; maxTotal: number; percent: number; grade: string; remark: string; position: number | null; passed: boolean; complete: boolean; attendancePercent: number | null;
}
export function reportCardHtml(cfg: InstituteConfig, d: ReportCardData): string {
  const rows = d.subjects.map((s) => {
    const pct = s.absent || s.obtained === null ? 0 : Math.round((s.obtained / s.max) * 100);
    return `<tr><td><b>${esc(s.name)}</b><div class="bar"><i style="width:${pct}%"></i></div></td><td class="r">${s.max}</td><td class="r">${s.pass}</td><td class="r"><b>${s.absent ? 'Absent' : s.obtained ?? '—'}</b></td><td class="r">${s.absent || s.obtained === null ? '—' : pct + '%'}</td><td>${s.passed === null ? '' : `<span class="badge ${s.passed ? 'pass' : 'fail'}">${s.passed ? 'Pass' : 'Fail'}</span>`}</td></tr>`;
  }).join('');
  const remarks = cfg.extra['result card remarks'];
  const stampColor = d.complete ? (d.passed ? '#0F6B4D' : '#B8325A') : '#B85C06';
  const legend = [...cfg.grading.scale].sort((a, b) => b.min - a.min).map((g) => `<span><b>${esc(g.grade)}</b> ${g.min}%+</span>`).join('');
  return wrap(`${header(cfg, 'Report card', d.examName)}
    <div class="box"><div class="kv" style="margin:0"><div><b>${esc(cfg.terms.student)}:</b>${esc(d.studentName)}</div><div><b>Reg no:</b>${esc(d.regNo)}</div>
    <div><b>${esc(cfg.terms.parent)}:</b>${esc(d.unitLabel)}</div><div><b>${esc(cfg.terms.roll)}:</b>${esc(d.rollNo || '—')}</div>
    ${d.guardian ? `<div><b>${esc(cfg.terms.guardian)}:</b>${esc(d.guardian)}</div>` : ''}${d.attendancePercent !== null ? `<div><b>Attendance:</b>${d.attendancePercent}%</div>` : ''}</div></div>
    <h2>Subject-wise result</h2>
    <table><tr><th>Subject</th><th class="r">Max</th><th class="r">Pass</th><th class="r">Obtained</th><th class="r">%</th><th>Result</th></tr>${rows}
    <tr><td><b>Total</b></td><td class="r"><b>${d.maxTotal}</b></td><td></td><td class="r"><b>${d.total}</b></td><td class="r"><b>${d.percent}%</b></td><td></td></tr></table>
    <div class="tiles">
      <div class="tile"><small>Percentage</small><strong>${d.percent}%</strong></div>
      <div class="tile"><small>Grade</small><strong>${esc(d.grade)}</strong><div style="font-size:10.5px;color:${SOFT}">${esc(d.remark)}</div></div>
      <div class="tile"><small>Position</small><strong>${d.position ? `${d.position}` : '—'}</strong>${d.position ? `<div style="font-size:10.5px;color:${SOFT}">${d.position} of ${d.classSize}</div>` : ''}</div>
      <div class="tile" style="display:flex;align-items:center;justify-content:center"><span class="stamp" style="color:${stampColor};border-color:${stampColor}">${d.complete ? (d.passed ? 'PASS' : 'FAIL') : 'PENDING'}</span></div>
    </div>
    <div class="legend"><b>Grading:</b> ${legend} · Pass mark ${cfg.grading.passPercent}%</div>
    ${remarks ? `<p><b>Remarks:</b> ${esc(remarks)}</p>` : ''}
    <div class="sign"><div>Class teacher</div><div>Guardian</div><div>Principal / Director</div></div>`);
}

// ------------------------------------------------------------ certificate
export function certificateHtml(cfg: InstituteConfig, c: { serial: string; kind: string; title: string; studentName: string; regNo: string; unitLabel: string; date: string; note: string }): string {
  return wrap(`<div class="cert"><div class="in">
    <i class="corner c1"></i><i class="corner c2"></i><i class="corner c3"></i><i class="corner c4"></i>
    <div>${logoOf(cfg, 76)}
    <div class="org" style="margin-top:6px">${esc(cfg.name)}</div>
    <div style="color:${SOFT};font-size:11.5px;margin-top:3px">${esc([cfg.address, cfg.phone].filter(Boolean).join(' · '))}</div>
    <h1>${esc(c.kind)}</h1>
    <div class="orn"><i></i>&#9670;<i></i></div></div>
    <div><div class="lead">This certificate is proudly presented to</div>
    <div class="name">${esc(c.studentName)}</div>
    <div style="color:${SOFT};font-size:12.5px;letter-spacing:.5px">${esc(cfg.terms.student)} no. ${esc(c.regNo)}${c.unitLabel ? ' · ' + esc(c.unitLabel) : ''}</div>
    <div class="body">${esc(c.title || 'in recognition of having successfully fulfilled the requirements of this institute.')}</div>
    ${c.note ? `<div style="color:${SOFT};font-size:12.5px">${esc(c.note)}</div>` : ''}</div>
    <div><div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-top:20px">
      <div style="flex:1;text-align:center"><div style="font-weight:700">${esc(fmtDate(c.date))}</div><div style="border-top:1px solid ${INK};margin:4px 12px 0;padding-top:4px;font-size:11px;color:${SOFT}">Date of issue</div></div>
      <div class="seal"><b>&#10022;</b>OFFICIAL<br>SEAL</div>
      <div style="flex:1;text-align:center"><div style="height:19px"></div><div style="border-top:1px solid ${INK};margin:4px 12px 0;padding-top:4px;font-size:11px;color:${SOFT}">Principal / Director</div></div>
    </div>
    <div style="margin-top:26px;color:${SOFT};font-size:11px;letter-spacing:1px">CERTIFICATE NO. <b style="color:${INK}">${esc(c.serial)}</b></div></div>
  </div></div>`);
}

// ------------------------------------------------------------ ID card
export function idCardHtml(cfg: InstituteConfig, s: { name: string; regNo: string; unitLabel: string; guardian: string; phone: string; photoDataUrl?: string; session?: string }): string {
  return wrap(`<div style="margin-top:20px"><div class="idcard"><div class="top">${esc(cfg.name)}</div><div class="body">
    ${s.photoDataUrl ? `<img class="ph" src="${esc(s.photoDataUrl)}"/>` : ''}<div class="n">${esc(s.name)}</div>
    <div style="color:${SOFT}">${esc(cfg.terms.student)} · ${esc(s.regNo)}</div>
    <div style="margin-top:8px">${esc(s.unitLabel)}</div>${s.session ? `<div style="color:${SOFT}">${esc(s.session)}</div>` : ''}
    ${s.guardian ? `<div style="margin-top:6px;font-size:12px">${esc(cfg.terms.guardian)}: ${esc(s.guardian)}</div>` : ''}${s.phone ? `<div style="font-size:12px">${esc(s.phone)}</div>` : ''}
    </div></div></div>`);
}

// ------------------------------------------------------------ generic table report
export interface TableReport { title: string; subtitle?: string; columns: { label: string; right?: boolean }[]; rows: (string | number)[][]; totals?: (string | number)[]; summary?: [string, string][] }
export function tableReportHtml(cfg: InstituteConfig, r: TableReport): string {
  const head = r.columns.map((c) => `<th class="${c.right ? 'r' : ''}">${esc(c.label)}</th>`).join('');
  const body = r.rows.map((row) => `<tr>${row.map((v, i) => `<td class="${r.columns[i]?.right ? 'r' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('');
  const tot = r.totals ? `<tr>${r.totals.map((v, i) => `<td class="${r.columns[i]?.right ? 'r' : ''}" style="background:#EEE9FD"><b>${esc(v)}</b></td>`).join('')}</tr>` : '';
  const sum = r.summary?.length ? `<div class="kv">${r.summary.map(([k, v]) => `<div><b>${esc(k)}:</b>${esc(v)}</div>`).join('')}</div>` : '';
  return wrap(`${header(cfg, r.title, r.subtitle)}${sum}<table><tr>${head}</tr>${body || `<tr><td colspan="${r.columns.length}" style="text-align:center;color:#8C88A3">No records</td></tr>`}${tot}</table>
    <p style="color:#8C88A3;font-size:11px">Generated on ${esc(fmtDate(new Date().toISOString().slice(0, 10)))}</p>`);
}

export function toCsv(columns: string[], rows: (string | number)[][]): string {
  const q = (v: string | number) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [columns, ...rows].map((r) => r.map(q).join(',')).join('\r\n');
}
export { fmtMonth };
