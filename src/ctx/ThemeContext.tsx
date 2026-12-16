import { semantic, Colors } from '../lib/palette';

/** Light theme only for now (dark mode can be added by returning a second palette here). */
export function useTheme(): { c: Colors; isDark: boolean } { return { c: semantic, isDark: false }; }
