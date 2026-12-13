import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, AttendanceRepo } from '../../db';
import { ATT_LABEL, ATT_ORDER, AttStatus, summarize } from '../../services/attendance';
import { addDays, fmtDate, todayStr, weekdayOf, WEEKDAYS } from '../../lib/dates';
import { useAction, useLoad } from '../../lib/hooks';
import { Avatar, Button, Card, Empty, IconButton, Muted, Option, Row, Screen, SelectField, T } from '../../ui/kit';
import { C, TONES } from '../../lib/theme';

const TONE: Record<AttStatus, keyof typeof TONES> = { P: 'mint', L: 'peach', A: 'rose', LV: 'sky' };
let lastUnit = ''; // remembered while the app is open: marking a register again takes one tap

export default function Attendance() {
  const { config, terms } = useApp();
  const { act, busy } = useAction();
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
  const markAll = (st: AttStatus) => { const m: Record<number, AttStatus | null> = {}; (reg || []).forEach((r) => { m[r.student_id] = st; }); setMarks(m); setDirty(true); };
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
    <Screen title="Attendance" subtitle={config.attendance.mode === 'session' ? `One register per ${terms.child.toLowerCase()} meeting` : 'Daily register'} onRefresh={reload} padBottom={130}
      header={undefined}>
      <SelectField label={config.structure.useChildren ? `${terms.parent} / ${terms.child}` : terms.parent} value={unit} options={options} onChange={choose} searchable placeholder={`Choose ${config.structure.useChildren ? terms.child.toLowerCase() : terms.parent.toLowerCase()}`} />
      <Row style={{ marginBottom: 12, justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" onPress={() => setDate(addDays(-1, date))} />
        <Pressable onPress={() => setDate(todayStr())} style={{ alignItems: 'center' }}><T bold size={16}>{fmtDate(date)}</T><Muted>{WEEKDAYS[wd]}{date === todayStr() ? ' · Today' : ''}</Muted></Pressable>
        <IconButton icon="chevron-forward" onPress={() => setDate(addDays(1, date))} />
      </Row>
      {offDay ? <Card style={{ backgroundColor: C.warningSoft, borderColor: C.warningSoft }}><T size={13} bold color={C.warning}>{WEEKDAYS[wd]} is not a working day. You can still mark it.</T></Card> : null}

      {!unit ? <Empty icon="checkmark-done" title="Choose a register" text={`Pick a ${config.structure.useChildren ? terms.child.toLowerCase() : terms.parent.toLowerCase()} to mark attendance.`} />
        : !reg ? null : !reg.length ? <Empty icon="people" title={`No ${terms.students.toLowerCase()}`} text="Nobody is enrolled here yet." /> : (
          <>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                {ATT_ORDER.map((k) => { const n = k === 'P' ? counts.present : k === 'A' ? counts.absent : k === 'L' ? counts.late : counts.leave; return <View key={k} style={{ alignItems: 'center', flex: 1 }}><T bold size={20} color={TONES[TONE[k]].fg}>{n}</T><Muted>{ATT_LABEL[k]}</Muted></View>; })}
              </Row>
              <Row style={{ marginTop: 12 }}><Button small block variant="soft" icon="checkmark-done" label="All present" onPress={() => markAll('P')} /><Button small block variant="ghost" label="Clear" onPress={() => { setMarks({}); setDirty(true); }} /></Row>
            </Card>
            <Card flush>
              {reg.map((r, i) => (
                <View key={r.student_id} style={{ paddingVertical: 10, borderBottomWidth: i === reg.length - 1 ? 0 : 0.5, borderBottomColor: C.line }}>
                  <Row gap={10}>
                    <Avatar name={r.name} size={36} />
                    <View style={{ flex: 1 }}><T bold size={14.5} numberOfLines={1}>{r.name}</T><Muted numberOfLines={1}>{r.roll_no ? `${terms.roll} ${r.roll_no} · ` : ''}{r.reg_no}</Muted></View>
                  </Row>
                  <Row gap={6} style={{ marginTop: 8, marginLeft: 46 }}>
                    {ATT_ORDER.map((k) => {
                      const on = marks[r.student_id] === k; const tn = TONES[TONE[k]];
                      return <Pressable key={k} onPress={() => set(r.student_id, k)} style={{ flex: 1, minHeight: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? tn.fg : tn.bg }}><T bold size={13} color={on ? '#fff' : tn.fg}>{k === 'LV' ? 'Leave' : ATT_LABEL[k]}</T></Pressable>;
                    })}
                  </Row>
                </View>
              ))}
            </Card>
          </>
        )}
      {unit && reg && reg.length ? (
        <View style={{ marginTop: 4 }}>
          {notMarked > 0 ? <Muted center style={{ marginBottom: 8 }}>{notMarked} not marked yet</Muted> : null}
          <Button label={dirty ? 'Save attendance' : 'Saved'} icon="checkmark" onPress={save} loading={busy} disabled={!dirty} />
        </View>
      ) : null}
    </Screen>
  );
}
