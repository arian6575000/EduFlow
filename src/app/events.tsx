import React, { useState } from 'react';
import { View } from 'react-native';
import { useApp } from '../ctx/AppContext';
import { ExtrasRepo } from '../db';
import type { EventRow } from '../db/types';
import { useCan } from '../license/LicenseGate';
import { useAction, useLoad } from '../lib/hooks';
import { fmtDate, todayStr } from '../lib/dates';
import { fmtTime } from '../ui/Calendar';
import { Avatar, Button, Card, Chips, DateField, Empty, FAB, Field, ListItem, Row, Screen, Sheet, TimeField } from '../ui/kit';
import { Locked } from '../ui/Locked';

const KINDS = ['Event', 'Holiday', 'Meeting', 'Sports', 'Trip', 'Other'];
export default function Events() {
  const { confirm } = useApp(); const can = useCan(); const { act, busy } = useAction();
  const [list, reload] = useLoad(() => ExtrasRepo.events(), []);
  const [edit, setEdit] = useState<Partial<EventRow> | null>(null);
  const [title, setTitle] = useState(''); const [kind, setKind] = useState('Event'); const [date, setDate] = useState(todayStr()); const [end, setEnd] = useState(''); const [time, setTime] = useState(''); const [loc, setLoc] = useState(''); const [note, setNote] = useState('');
  if (!can('extras.manage')) return <Screen title="Events" back><Locked what="Events" /></Screen>;
  const open = (e?: EventRow) => { setTitle(e?.title || ''); setKind(e?.kind || 'Event'); setDate(e?.date || todayStr()); setEnd(e?.end_date || ''); setTime(e?.time || ''); setLoc(e?.location || ''); setNote(e?.note || ''); setEdit(e || {}); };
  const today = todayStr();
  return (
    <Screen title="Events" back onRefresh={reload} padBottom={110} fab={<FAB label="Add event" onPress={() => open()} />}>
      {list && list.length ? <Card flush>{list.map((e, i) => <ListItem key={e.id} last={i === list.length - 1} onPress={() => open(e)} left={<Avatar icon={e.kind === 'Holiday' ? 'sunny' : 'calendar-number'} tone={e.date < today && !(e.end_date >= today) ? 'sky' : 'peach'} size={40} />} title={e.title} sub={`${e.kind}${e.location ? ' · ' + e.location : ''}${e.time ? ' · ' + fmtTime(e.time) : ''}`} trail={<View><Row>{null}</Row></View>} sub2={`${fmtDate(e.date, true)}${e.end_date ? ' → ' + fmtDate(e.end_date, true) : ''}`} />)}</Card>
        : list ? <Empty icon="calendar-number" title="No events" text="Add events, holidays and activities." /> : null}
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit event' : 'New event'} scroll>
        <Field label="Title" value={title} onChangeText={setTitle} /><Chips value={kind} onChange={setKind} items={KINDS.map((k) => [k, k] as [string, string])} />
        <Row gap={10}><DateField label="Date" value={date} onChange={setDate} /><DateField label="Until" value={end} onChange={setEnd} clearable /></Row>
        <Row gap={10}><TimeField label="Time" value={time} onChange={setTime} clearable /><View style={{ flex: 1 }}><Field label="Place" value={loc} onChangeText={setLoc} /></View></Row>
        <Field label="Note" value={note} onChangeText={setNote} multiline />
        <Row>{edit?.id ? <Button block variant="danger" label="Delete" onPress={async () => { if (await confirm('Delete this event?', { danger: true, okLabel: 'Delete' })) await act(async () => { await ExtrasRepo.deleteEvent(edit.id!); setEdit(null); await reload(); }); }} /> : null}<Button block label="Save" loading={busy} onPress={() => act(async () => { await ExtrasRepo.saveEvent({ id: edit?.id, title, kind, date, end_date: end, time, location: loc, note }); setEdit(null); await reload(); })} /></Row>
      </Sheet>
    </Screen>
  );
}
