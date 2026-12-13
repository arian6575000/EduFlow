export function waNumber(phone: string | undefined, cc = '92'): string {
  const d = String(phone || '').replace(/[^\d]/g, '');
  if (!d) return '';
  if (d.startsWith('00')) return d.slice(2);
  if (d.startsWith('0')) return cc + d.slice(1);
  return d;
}
export const initials = (name?: string) => (name ? name.trim().split(/\s+/).slice(0, 2).map((w) => Array.from(w)[0]?.toUpperCase() || '').join('') : '?');
export const pct = (n: number | null | undefined) => (n === null || n === undefined ? '—' : `${n % 1 === 0 ? n : n.toFixed(1)}%`);
export const plural = (n: number, one: string, many?: string) => `${n} ${n === 1 ? one : many || one + 's'}`;
