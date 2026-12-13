import { S } from './strings';

export type Lang = 'en';
export function translate(key: string): string { return S[key] ?? key; }
export type TFn = (key: string, vars?: Record<string, string | number>) => string;
