const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => ymd(new Date());
export const ymOf = (s: string) => s.slice(0, 7);
export const thisMonth = () => todayStr().slice(0, 7);

export function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function addDays(n: number, from?: string): string {
  const d = from ? parseYmd(from) : new Date();
  d.setDate(d.getDate() + n);
  return ymd(d);
}
export const daysInMonth = (y: number, m0: number) => new Date(y, m0 + 1, 0).getDate();
/** Add whole months to a YYYY-MM-DD date keeping the day when possible (31 Jan + 1 month = 28/29 Feb). */
export function addMonthsYmd(s: string, n: number): string {
  const [y, m, d] = s.split('-').map(Number);
  const t = (y * 12 + (m - 1)) + n;
  const ny = Math.floor(t / 12), nm = t % 12;
  return `${ny}-${pad(nm + 1)}-${pad(Math.min(d, daysInMonth(ny, nm)))}`;
}
export function addMonthsYm(ym: string, n: number): string { return addMonthsYmd(ym + '-01', n).slice(0, 7); }
/** Due date of a monthly charge: day of month clamped to the month length. */
export function dueDateFor(ym: string, day: number): string {
  const [y, m] = ym.split('-').map(Number);
  return `${y}-${pad(m)}-${pad(Math.max(1, Math.min(day || 1, daysInMonth(y, m - 1))))}`;
}
export function monthRange(ym: string): [string, string] {
  const [y, m] = ym.split('-').map(Number);
  return [`${ym}-01`, `${ym}-${pad(daysInMonth(y, m - 1))}`];
}
export const weekdayOf = (s: string) => parseYmd(s).getDay();
export function daysFromToday(s: string): number | null {
  if (!s || !/^\d{4}-\d\d-\d\d$/.test(s)) return null;
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((parseYmd(s).getTime() - now.getTime()) / 86400000);
}
export function monthsBetween(fromYm: string, toYm: string): string[] {
  const out: string[] = []; let cur = fromYm; let guard = 0;
  while (cur <= toYm && guard++ < 600) { out.push(cur); cur = addMonthsYm(cur, 1); }
  return out;
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (m0: number) => MONTHS[m0];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function fmtDate(v: string | number | null | undefined, short = false): string {
  if (!v) return '—';
  const d = typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? parseYmd(v) : new Date(v);
  if (isNaN(d.getTime())) return '—';
  const mn = MONTHS[d.getMonth()];
  return `${d.getDate()} ${short ? mn.slice(0, 3) : mn} ${d.getFullYear()}`;
}
export function fmtMonth(ym: string, short = false): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1]} ${y}`;
}
