import React, { useEffect, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, AttendanceRepo } from '../../db';
import { ATT_LABEL, ATT_ORDER, AttStatus, summarize } from '../../services/attendance';
import { addDays, fmtDate, todayStr, weekdayOf, WEEKDAYS } from '../../lib/dates';
import { useAction, useLoad } from '../../lib/hooks';
import { Avatar, Button, Card, Empty, FadeIn, IconButton, Muted, Option, Pressy, Row, Screen, SelectField, Skeleton, T } from '../../ui/kit';
import { tap } from '../../ui/motion';
import { C, GRAD, shadow, shadowStrong, TONES } from '../../lib/theme';

const TONE: Record<AttStatus, keyof typeof TONES> = { P: 'mint', L: 'peach', A: 'rose', LV: 'sky' };
const ICON: Record<AttStatus, string> = { P: 'checkmark-circle-outline', A: 'close-circle-outline', L: 'time-outline', LV: 'airplane-outline' };
let lastUnit = ''; // remembered while the app is open: marking a register again takes one tap

export default function Attendance() {
  const { config, terms } = useApp();
  const { act, busy } = useAction();
  const showIcons = useWindowDimensions().width >= 380; // narrow phones: labels only, so the four buttons never clip
  const [unit, setUnit] = useState(lastUnit);
  const [date, setDate] = useState(todayStr());
  const [units] = useLoad(() => AcademicsRepo.enrollableUnits(), []);
  const [reg, reload] = useLoad(() => (unit ? AttendanceRepo.register(Number(unit), date) : Promise.resolve([])), [unit, date]);
  const [marks, setMarks] = useState<Record<number, AttStatus | null>>({});
  const [dirty, setDirty] = useState(false);

  useEffect(() => { const m: Record<number, AttStatus | null> = {}; (reg || []).forEach((r) => { m[r.student_id] = (r.status as AttStatus) || null; }); setMarks(m); setDirty(false); }, [reg]);
  const options: Option[] = useMemo(() => (units || []).map((u) => ({ value: String(u.id), label: u.label, sub: `${u.student_count} ${terms.students.toLowerCase()}` })), [units, terms]);
  const choose = (v: string) => { lastUnit = v; setUnit(v); };
  const set = (sid: number, st: AttStatus) => { setMarks((p) => ({ ...p, [sid]: p[sid] === st ? null : st })); setDirty(true); };
  const markAll = (st: AttStatus) => { tap(); const m: Record<number, AttStatus | null> = {}; (reg || []).forEach((r) => { m[r.student_id] = st; }); setMarks(m); setDirty(true); };
  const counts = summarize(Object.values(marks).filter(Boolean) as string[], config.attendance);
  const notMarked = (reg || []).filter((r) => !marks[r.student_id]).length;
  const wd = weekdayOf(date);
  const offDay = !config.attendance.workingDays.includes(wd);
  const unitLabel = options.find((o) => o.value === unit)?.label || '';
  const save = () => act(async () => {
    await AttendanceRepo.saveRegister(Number(unit), date, (reg || []).map((r) => ({ student_id: r.student_id, status: marks[r.student_id] || null })), unitLabel);
    setDirty(false); await reload();
  }, 'Attendance saved');

  return (
    <Screen tab title="Attendance" subtitle={config.attendance.mode === 'session' ? `One register per ${terms.child.toLowerCase()} meeting` : 'Daily register'} onRefresh={reload}
      fab={dirty ? (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 104 }}><Button label={`Save attendance${notMarked ? ` · ${notMarked} unmarked` : ''}`} icon="checkmark" onPress={save} loading={busy} /></View>
      ) : undefined}>
      <SelectField label={config.structure.useChildren ? `${terms.parent} / ${terms.child}` : terms.parent} value={unit} options={options} onChange={choose} searchable placeholder={`Choose ${config.structure.useChildren ? terms.child.toLowerCase() : terms.parent.toLowerCase()}`} />
      <Row style={{ marginBottom: 12, justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" onPress={() => setDate(addDays(-1, date))} />
        <Pressy onPress={() => setDate(todayStr())} haptic={false} style={{ alignItems: 'center' }}><T bold size={17}>{fmtDate(date)}</T><Muted>{WEEKDAYS[wd]}{date === todayStr() ? ' · Today' : ' · tap for today'}</Muted></Pressy>
        <IconButton icon="chevron-forward" onPress={() => setDate(addDays(1, date))} />
      </Row>
      {offDay ? <View style={{ backgroundColor: C.warningSoft, borderRadius: 16, padding: 12, marginBottom: 12 }}><T size={13} bold color={C.warning}>{WEEKDAYS[wd]} is not a working day. You can still mark it.</T></View> : null}

      {!unit ? <Empty icon="checkmark-done-circle-outline" title="Choose a register" text={`Pick a ${config.structure.useChildren ? terms.child.toLowerCase() : terms.parent.toLowerCase()} to mark attendance.`} />
        : !reg ? <Skeleton rows={4} /> : !reg.length ? <Empty icon="people-outline" title={`No ${terms.students.toLowerCase()}`} text="Nobody is enrolled here yet." /> : (
          <>
            <LinearGradient colors={GRAD.deep} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 26, padding: 16, marginBottom: 12 }, shadowStrong]}>
              <Row style={{ justifyContent: 'space-around' }}>
                {ATT_ORDER.map((k) => { const n = k === 'P' ? counts.present : k === 'A' ? counts.absent : k === 'L' ? counts.late : counts.leave; return <View key={k} style={{ alignItems: 'center', flex: 1 }}><T bold size={24} color="#fff">{n}</T><T size={12} color="rgba(255,255,255,0.8)">{ATT_LABEL[k]}</T></View>; })}
              </Row>
              <Row style={{ marginTop: 12 }}><Button small variant="soft" icon="checkmark-done" label="All present" block onPress={() => markAll('P')} /><Button small variant="ghost" label="Clear" block onPress={() => { setMarks({}); setDirty(true); }} /></Row>
            </LinearGradient>
            {reg.map((r, i) => (
              <FadeIn key={r.student_id} index={i}>
                <View style={[{ backgroundColor: '#fff', borderRadius: 24, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#F1EDFB' }, shadow]}>
                  <Row gap={10}>
                    <Avatar name={r.name} size={38} />
                    <View style={{ flex: 1 }}><T bold size={15} numberOfLines={1}>{r.name}</T><Muted numberOfLines={1}>{r.roll_no ? `${terms.roll} ${r.roll_no} · ` : ''}{r.reg_no}</Muted></View>
                  </Row>
                  <Row gap={6} style={{ marginTop: 10 }}>
                    {ATT_ORDER.map((k) => {
                      const on = marks[r.student_id] === k; const tn = TONES[TONE[k]];
                      return (
                        <Pressy key={k} onPress={() => set(r.student_id, k)} scale={0.92} style={{ flex: 1, minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? tn.fg : tn.bg, flexDirection: 'row', gap: 4 }}>
                          {showIcons ? <Ionicons name={ICON[k] as any} size={16} color={on ? '#fff' : tn.fg} /> : null}<T bold size={12} color={on ? '#fff' : tn.fg} numberOfLines={1} fit>{k === 'LV' ? 'Leave' : ATT_LABEL[k]}</T>
                        </Pressy>
                      );
                    })}
                  </Row>
                </View>
              </FadeIn>
            ))}
          </>
        )}
    </Screen>
  );
}
