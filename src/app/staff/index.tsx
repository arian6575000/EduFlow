import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { StaffRepo } from '../../db';
import { ATT_LABEL, ATT_ORDER, AttStatus } from '../../services/attendance';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { addDays, fmtDate, todayStr } from '../../lib/dates';
import { Avatar, Badge, Button, Card, Empty, FAB, IconButton, ListItem, Muted, Row, Screen, Segmented, T } from '../../ui/kit';
import { Locked } from '../../ui/Locked';
import { C, TONES } from '../../lib/theme';

const TONE: Record<AttStatus, keyof typeof TONES> = { P: 'mint', L: 'peach', A: 'rose', LV: 'sky' };
export default function StaffIndex() {
  const { terms, money } = useApp();
  const can = useCan();
  const { act, busy } = useAction();
  const [tab, setTab] = useState<'list' | 'att'>('list');
  const [list, reload] = useLoad(() => StaffRepo.list(), []);
  const [date, setDate] = useState(todayStr());
  const [att, reloadAtt] = useLoad(() => StaffRepo.attendance(date), [date]);
  const [marks, setMarks] = useState<Record<number, AttStatus | null>>({}); const [dirty, setDirty] = useState(false);
  useEffect(() => { const m: Record<number, AttStatus | null> = {}; (att || []).forEach((a) => { m[a.staff_id] = (a.status as AttStatus) || null; }); setMarks(m); setDirty(false); }, [att]);
  if (!can('staff.payroll')) return <Screen title="Staff" back><Locked what="Staff" /></Screen>;
  return (
    <Screen title="Staff" subtitle={list ? `${list.filter((s) => s.status === 'active').length} active` : undefined} back onRefresh={reload} padBottom={110} fab={tab === 'list' ? <FAB label="Add staff" onPress={() => router.push('/staff/form')} /> : undefined}
      right={<IconButton icon="cash-outline" onPress={() => router.push('/staff/salary')} />}>
      <Segmented value={tab} onChange={setTab} items={[['list', 'People'], ['att', 'Attendance']]} />
      {tab === 'list' ? (
        list && list.length ? <Card flush>{list.map((s, i) => <ListItem key={s.id} last={i === list.length - 1} onPress={() => router.push(`/staff/${s.id}` as any)} left={<Avatar name={s.name} tone={s.role === 'teacher' ? 'lavender' : 'sky'} size={40} />} title={s.name} sub={`${s.role === 'teacher' ? terms.teacher : s.role}${s.phone ? ' · ' + s.phone : ''}`} trail={s.status !== 'active' ? <Badge status="inactive" label="Inactive" /> : s.salary ? <Muted>{money(s.salary)}</Muted> : undefined} />)}</Card>
          : list ? <Empty icon="id-card" title="No staff yet" text={`Add ${terms.teachers.toLowerCase()} and other staff.`} /> : null
      ) : (
        <>
          <Row style={{ marginBottom: 12, justifyContent: 'space-between' }}>
            <IconButton icon="chevron-back" onPress={() => setDate(addDays(-1, date))} />
            <Pressable onPress={() => setDate(todayStr())}><T bold size={16} center>{fmtDate(date)}</T></Pressable>
            <IconButton icon="chevron-forward" onPress={() => setDate(addDays(1, date))} />
          </Row>
          {att && att.length ? (
            <>
              <Card flush>{att.map((a, i) => (
                <View key={a.staff_id} style={{ paddingVertical: 10, borderBottomWidth: i === att.length - 1 ? 0 : 0.5, borderBottomColor: C.line }}>
                  <T bold size={14.5}>{a.name}</T>
                  <Row gap={6} style={{ marginTop: 8 }}>{ATT_ORDER.map((k) => { const on = marks[a.staff_id] === k; const tn = TONES[TONE[k]]; return <Pressable key={k} onPress={() => { setMarks((p) => ({ ...p, [a.staff_id]: p[a.staff_id] === k ? null : k })); setDirty(true); }} style={{ flex: 1, minHeight: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? tn.fg : tn.bg }}><T bold size={13} color={on ? '#fff' : tn.fg}>{ATT_LABEL[k]}</T></Pressable>; })}</Row>
                </View>))}</Card>
              <Button label={dirty ? 'Save attendance' : 'Saved'} icon="checkmark" disabled={!dirty} loading={busy} onPress={() => act(async () => { await StaffRepo.saveAttendance(date, att.map((a) => ({ staff_id: a.staff_id, status: marks[a.staff_id] || null }))); setDirty(false); await reloadAtt(); }, 'Saved')} />
            </>
          ) : <Empty icon="id-card" title="No active staff" />}
        </>
      )}
    </Screen>
  );
}
