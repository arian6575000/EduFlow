import React, { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../ctx/AppContext';
import { AcademicsRepo, ExtrasRepo, SettingsRepo, StudentsRepo } from '../db';
import { useCan } from '../license/LicenseGate';
import { useAction, useLoad } from '../lib/hooks';
import { todayStr } from '../lib/dates';
import { Button, Card, CheckRow, DateField, Empty, Muted, Option, Row, Screen, SectionLabel, SelectField, SwitchRow, T } from '../ui/kit';
import { Locked } from '../ui/Locked';

export default function Promotion() {
  const { config, terms, confirm, toast } = useApp(); const can = useCan(); const { act, busy } = useAction();
  const [units] = useLoad(() => AcademicsRepo.enrollableUnits(), []);
  const [sessions] = useLoad(() => SettingsRepo.listSessions(), []);
  const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [session, setSession] = useState(''); const [date, setDate] = useState(todayStr()); const [passedOut, setPassedOut] = useState(false); const [first, setFirst] = useState(false);
  const [studs, reload] = useLoad(() => (from ? StudentsRepo.inUnit(Number(from)) : Promise.resolve([])), [from]);
  const [pick, setPick] = useState<Record<number, boolean>>({});
  useEffect(() => { const p: Record<number, boolean> = {}; (studs || []).forEach((s) => { p[s.id] = true; }); setPick(p); }, [studs]);
  useEffect(() => { if (!session && sessions && sessions[0]) setSession(String(sessions[0].id)); }, [sessions, session]);
  if (!can('extras.manage')) return <Screen title="Promotion" back><Locked what="Promotion" /></Screen>;
  const opts: Option[] = (units || []).map((u) => ({ value: String(u.id), label: u.label, sub: `${u.student_count} ${terms.students.toLowerCase()}` }));
  const toOpts: Option[] = [{ value: '', label: 'Graduate / complete (no next class)' }, ...opts.filter((o) => o.value !== from)];
  const ids = Object.entries(pick).filter(([, v]) => v).map(([k]) => Number(k));
  const run = async () => {
    if (!from || !ids.length) { toast('Choose a class and students', 'error'); return; }
    const msg = to ? `Move ${ids.length} ${terms.students.toLowerCase()} to the new ${terms.parent.toLowerCase()}? Their old enrollment is kept as history.` : `Mark ${ids.length} ${terms.students.toLowerCase()} as completed${passedOut ? ' and passed out' : ''}?`;
    if (!(await confirm(msg, { okLabel: 'Do it' }))) return;
    const r = await act(() => ExtrasRepo.promote({ studentIds: ids, fromUnit: Number(from), toUnit: to ? Number(to) : null, sessionId: session ? Number(session) : null, date, markPassedOut: passedOut, chargeFirstPeriod: first }));
    if (r) { toast(`${r.moved} moved${r.skipped.length ? `, ${r.skipped.length} skipped` : ''}`, 'success'); await reload(); if (!r.skipped.length) router.back(); }
  };
  return (
    <Screen title="Promotion" subtitle={`Move ${terms.students.toLowerCase()} up`} back padBottom={120}>
      <Card>
        <SelectField label="From" value={from} options={opts} onChange={setFrom} searchable required />
        <SelectField label="To" value={to} options={toOpts} onChange={setTo} searchable />
        {to ? <SelectField label={`New ${terms.session.toLowerCase()}`} value={session} options={(sessions || []).map((s) => ({ value: String(s.id), label: s.name }))} onChange={setSession} /> : null}
        <DateField label="Effective date" value={date} onChange={setDate} />
        {!to ? <SwitchRow label="Mark as passed out" sub="Moves them out of the active list" value={passedOut} onChange={setPassedOut} last /> : config.modules.fees ? <SwitchRow label="Charge first fee in the new class" value={first} onChange={setFirst} last /> : null}
      </Card>
      {from ? (
        <>
          <SectionLabel right={<Pressable onPress={() => { const all = ids.length === (studs || []).length; const p: Record<number, boolean> = {}; (studs || []).forEach((s) => { p[s.id] = !all; }); setPick(p); }}><T size={13} bold color="#6B4EE6">{ids.length === (studs || []).length ? 'Clear' : 'All'}</T></Pressable>}>{ids.length} of {(studs || []).length} selected</SectionLabel>
          {(studs || []).length ? <Card>{(studs || []).map((s) => <CheckRow key={s.id} label={s.name} sub={s.roll_no ? `${terms.roll} ${s.roll_no}` : s.reg_no} value={!!pick[s.id]} onChange={(v) => setPick((p) => ({ ...p, [s.id]: v }))} />)}</Card> : <Empty icon="people" title={`No ${terms.students.toLowerCase()} here`} />}
          <Button label={to ? 'Promote selected' : 'Complete selected'} icon="trending-up" loading={busy} onPress={run} disabled={!ids.length} />
        </>
      ) : <Muted center>Choose the class to promote from.</Muted>}
    </Screen>
  );
}
