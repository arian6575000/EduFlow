// Themed date + time pickers (replace the native Android / iOS dialogs so they match the app).
import React, { useState } from 'react';
import { Pressable, Text as RNText, TextProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { C, fontFamily, GRAD, shadowSm } from '../lib/theme';
import { daysInMonth, monthName, parseYmd, todayStr, ymd } from '../lib/dates';
import { Pressy } from './motion';

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
/** Text that always uses the app font (bold when fontWeight >= 700). */
function Text({ style, ...p }: TextProps) {
  const flat: any = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style || {};
  const w = Number(flat.fontWeight) || 400;
  return <RNText {...p} style={[{ fontFamily: w >= 700 ? fontFamily.bold : w >= 500 ? fontFamily.semibold : fontFamily.regular }, style, { fontWeight: undefined }]} />;
}

export function CalendarPicker({ value, onPick }: { value: string; onPick: (v: string) => void }) {
  const init = value ? parseYmd(value) : new Date();
  const [y, setY] = useState(init.getFullYear()); const [m, setM] = useState(init.getMonth());
  const [years, setYears] = useState(false);
  const today = todayStr();
  const shift = (d: number) => { const t = y * 12 + m + d; setY(Math.floor(t / 12)); setM(t % 12); };
  const first = new Date(y, m, 1).getDay(); const n = daysInMonth(y, m);
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: n }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const base = Math.floor(y / 12) * 12;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Pressy onPress={() => shift(-1)} style={arrow}><Ionicons name="chevron-back" size={20} color={C.ink} /></Pressy>
        <Pressable onPress={() => setYears(!years)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>{monthName(m)} {y}</Text>
          <Ionicons name={years ? 'chevron-up' : 'chevron-down'} size={16} color={C.primary} />
        </Pressable>
        <Pressy onPress={() => shift(1)} style={arrow}><Ionicons name="chevron-forward" size={20} color={C.ink} /></Pressy>
      </View>
      {years ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {Array.from({ length: 12 }, (_, i) => base + i).map((yy) => (
            <Pressy key={yy} onPress={() => { setY(yy); setYears(false); }} style={{ width: 76, paddingVertical: 12, borderRadius: 14, alignItems: 'center', backgroundColor: yy === y ? C.primary : '#fff', borderWidth: 1, borderColor: C.line }}>
              <Text style={{ fontWeight: '700', color: yy === y ? '#fff' : C.ink }}>{yy}</Text>
            </Pressy>
          ))}
          <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-between', marginTop: 4 }}>
            <Pressable onPress={() => setY(base - 12)}><Text style={{ color: C.primary, fontWeight: '700' }}>‹ Earlier</Text></Pressable>
            <Pressable onPress={() => setY(base + 12)}><Text style={{ color: C.primary, fontWeight: '700' }}>Later ›</Text></Pressable>
          </View>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row' }}>{DOW.map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '700', color: C.faint, paddingVertical: 6 }}>{d}</Text>)}</View>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                if (!d) return <View key={i} style={{ flex: 1, height: 46 }} />;
                const s = ymd(new Date(y, m, d)); const sel = s === value; const isToday = s === today;
                return (
                  <Pressy key={i} onPress={() => onPick(s)} haptic style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' }} scale={0.88}>
                    {sel ? <LinearGradient colors={GRAD.primary} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...shadowSm }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{d}</Text></LinearGradient>
                      : <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: isToday ? 1.5 : 0, borderColor: C.primary }}><Text style={{ color: isToday ? C.primary : C.ink, fontWeight: isToday ? '800' : '500', fontSize: 15 }}>{d}</Text></View>}
                  </Pressy>
                );
              })}
            </View>
          ))}
        </>
      )}
    </View>
  );
}
const arrow = { width: 42, height: 42, borderRadius: 21, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line } as const;

// ---------------------------------------------------------------- time
export function parseTime(v: string): { h: number; m: number; pm: boolean } {
  const mt = /^(\d{1,2}):(\d{2})$/.exec(v || '');
  const h24 = mt ? Math.min(23, +mt[1]) : 9; const m = mt ? Math.min(59, +mt[2]) : 0;
  return { h: h24 % 12 === 0 ? 12 : h24 % 12, m, pm: h24 >= 12 };
}
export const toTime24 = (h: number, m: number, pm: boolean) => `${String(((h % 12) + (pm ? 12 : 0))).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
export function fmtTime(v: string): string {
  if (!/^\d{1,2}:\d{2}$/.test(v || '')) return '';
  const { h, m, pm } = parseTime(v); return `${h}:${String(m).padStart(2, '0')} ${pm ? 'PM' : 'AM'}`;
}

export function TimePickerBody({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = parseTime(value);
  const set = (p: Partial<typeof t>) => { const n = { ...t, ...p }; onChange(toTime24(n.h, n.m, n.pm)); };
  const chip = (label: string, on: boolean, press: () => void, w: number) => (
    <Pressy key={label} onPress={press} style={{ width: w, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : '#fff', borderWidth: 1, borderColor: on ? C.primary : C.line }}>
      <Text style={{ fontWeight: '700', fontSize: 15, color: on ? '#fff' : C.ink }}>{label}</Text>
    </Pressy>
  );
  return (
    <View>
      <View style={{ alignItems: 'center', marginBottom: 14 }}>
        <Text style={{ fontSize: 44, fontWeight: '800', color: C.primary, letterSpacing: -1 }}>{t.h}:{String(t.m).padStart(2, '0')} <Text style={{ fontSize: 22 }}>{t.pm ? 'PM' : 'AM'}</Text></Text>
      </View>
      <Text style={lbl}>Hour</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>{Array.from({ length: 12 }, (_, i) => i + 1).map((h) => chip(String(h), t.h === h, () => set({ h }), 54))}</View>
      <Text style={lbl}>Minute</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>{[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => chip(String(m).padStart(2, '0'), t.m === m, () => set({ m }), 54))}</View>
      <View style={{ flexDirection: 'row', gap: 8 }}>{chip('AM', !t.pm, () => set({ pm: false }), 100)}{chip('PM', t.pm, () => set({ pm: true }), 100)}</View>
    </View>
  );
}
const lbl = { fontSize: 12.5, fontWeight: '700', color: C.soft, marginBottom: 6 } as const;
