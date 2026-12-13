import React, { useState } from 'react';
import { useApp } from '../../ctx/AppContext';
import { SettingsRepo } from '../../db';
import type { SessionRow } from '../../db/types';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtDate, todayStr } from '../../lib/dates';
import { Badge, Button, Card, DateField, Empty, FAB, Field, ListItem, Row, Screen, Sheet, SwitchRow } from '../../ui/kit';

export default function Sessions() {
  const { terms, reloadConfig, confirm } = useApp();
  const { act, busy } = useAction();
  const [list, reload] = useLoad(() => SettingsRepo.listSessions(), []);
  const [edit, setEdit] = useState<Partial<SessionRow> | null>(null);
  const [name, setName] = useState(''); const [start, setStart] = useState(todayStr()); const [end, setEnd] = useState(''); const [cur, setCur] = useState(false);
  const open = (s?: SessionRow) => { setName(s?.name || ''); setStart(s?.start_date || todayStr()); setEnd(s?.end_date || ''); setCur(s ? !!s.is_current : !(list || []).length); setEdit(s || {}); };
  const save = () => act(async () => { await SettingsRepo.saveSession({ id: edit?.id, name, start_date: start, end_date: end, is_current: cur }); setEdit(null); await reload(); await reloadConfig(); }, 'Saved');
  const del = async () => { if (edit?.id && await confirm('Delete this session?', { danger: true, okLabel: 'Delete' })) await act(async () => { await SettingsRepo.deleteSession(edit.id!); setEdit(null); await reload(); await reloadConfig(); }); };
  return (
    <Screen title={`${terms.session}s`} back onRefresh={reload} padBottom={110} fab={<FAB label={`New ${terms.session.toLowerCase()}`} onPress={() => open()} />}>
      {list && list.length ? <Card flush>{list.map((s, i) => <ListItem key={s.id} last={i === list.length - 1} onPress={() => open(s)} title={s.name} sub={`${fmtDate(s.start_date, true)}${s.end_date ? ' → ' + fmtDate(s.end_date, true) : ''}`} trail={s.is_current ? <Badge status="active" label="Current" /> : undefined} />)}</Card>
        : list ? <Empty icon="calendar" title={`No ${terms.session.toLowerCase()}`} text="Create the current academic period." /> : null}
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit ${terms.session.toLowerCase()}` : `New ${terms.session.toLowerCase()}`}>
        <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. 2026-27" />
        <Row gap={10}><DateField label="Starts" value={start} onChange={setStart} /><DateField label="Ends" value={end} onChange={setEnd} clearable /></Row>
        <SwitchRow label="Current" sub="Used for new enrollments and the dashboard" value={cur} onChange={setCur} last />
        <Row style={{ marginTop: 10 }}>{edit?.id ? <Button block variant="danger" label="Delete" onPress={del} /> : null}<Button block label="Save" onPress={save} loading={busy} /></Row>
      </Sheet>
    </Screen>
  );
}
