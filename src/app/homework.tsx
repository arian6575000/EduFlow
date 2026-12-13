import React, { useState } from 'react';
import { View } from 'react-native';
import { useApp } from '../ctx/AppContext';
import { AcademicsRepo, ExtrasRepo } from '../db';
import { useCan } from '../license/LicenseGate';
import { useAction, useLoad } from '../lib/hooks';
import { fmtDate, todayStr } from '../lib/dates';
import { Avatar, Badge, Button, Card, CheckRow, DateField, Empty, FAB, Field, ListItem, Muted, Option, ProgressBar, Row, Screen, SelectField, Sheet, T } from '../ui/kit';
import { Locked } from '../ui/Locked';

export default function Homework() {
  const { config, terms, confirm } = useApp(); const can = useCan(); const { act, busy } = useAction();
  const [list, reload] = useLoad(() => ExtrasRepo.homework(), []);
  const [units] = useLoad(() => AcademicsRepo.enrollableUnits(), []);
  const [subjects] = useLoad(() => AcademicsRepo.listSubjects(), []);
  const [edit, setEdit] = useState<{ id?: number } | null>(null);
  const [unit, setUnit] = useState(''); const [subject, setSubject] = useState(''); const [title, setTitle] = useState(''); const [desc, setDesc] = useState(''); const [due, setDue] = useState('');
  const [track, setTrack] = useState<{ id: number; title: string } | null>(null);
  const [status, reloadStatus] = useLoad(() => (track ? ExtrasRepo.homeworkStatus(track.id) : Promise.resolve([])), [track?.id]);
  if (!can('extras.manage')) return <Screen title="Homework" back><Locked what="Homework" /></Screen>;
  const open = (h?: any) => { setUnit(String(h?.unit_id ?? '')); setSubject(String(h?.subject_id ?? '')); setTitle(h?.title || ''); setDesc(h?.description || ''); setDue(h?.due_date || ''); setEdit(h ? { id: h.id } : {}); };
  const unitOpts: Option[] = (units || []).map((u) => ({ value: String(u.id), label: u.label }));
  const subOpts: Option[] = [{ value: '', label: '—' }, ...(subjects || []).filter((s) => s.active).map((s) => ({ value: String(s.id), label: s.name }))];
  const today = todayStr();
  return (
    <Screen title="Homework" subtitle="Assignments by class" back onRefresh={reload} padBottom={110} fab={<FAB label="Assign" onPress={() => open()} />}>
      {list && list.length ? <Card flush>{list.map((h, i) => (
        <ListItem key={h.id} last={i === list.length - 1} onPress={() => setTrack({ id: h.id, title: h.title })} left={<Avatar icon="book" tone={h.due_date && h.due_date < today ? 'sky' : 'peach'} size={40} />} title={h.title}
          sub={`${h.unit_label}${h.subject_name ? ' · ' + h.subject_name : ''}`} sub2={<View style={{ marginTop: 4 }}><ProgressBar value={h.total ? (h.done / h.total) * 100 : 0} height={5} /></View>}
          trail={<View style={{ alignItems: 'flex-end', gap: 3 }}><T bold size={13}>{h.done}/{h.total}</T><Muted>{h.due_date ? 'Due ' + fmtDate(h.due_date, true) : ''}</Muted></View>} />))}</Card>
        : list ? <Empty icon="book" title="No homework" text="Assign homework to a class or batch and tick who has done it." /> : null}

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit homework' : 'Assign homework'} scroll>
        <SelectField label={config.structure.useChildren ? `${terms.parent} / ${terms.child}` : terms.parent} value={unit} options={unitOpts} onChange={setUnit} searchable required />
        <SelectField label="Subject" value={subject} options={subOpts} onChange={setSubject} />
        <Field label="Title" value={title} onChangeText={setTitle} /><Field label="Details" value={desc} onChangeText={setDesc} multiline />
        <DateField label="Due date" value={due} onChange={setDue} clearable />
        <Button label="Save" loading={busy} onPress={() => act(async () => { await ExtrasRepo.saveHomework({ id: edit?.id, unit_id: Number(unit), subject_id: subject ? Number(subject) : null, title, description: desc, assigned_date: todayStr(), due_date: due }); setEdit(null); await reload(); })} />
      </Sheet>

      <Sheet visible={!!track} onClose={() => { setTrack(null); reload(); }} title={track?.title} scroll>
        <Muted style={{ marginBottom: 6 }}>Tick the {terms.students.toLowerCase()} who have completed it.</Muted>
        {(status || []).map((s) => <CheckRow key={s.student_id} label={s.name} sub={s.roll_no ? `${terms.roll} ${s.roll_no}` : undefined} value={!!s.done} onChange={async (v) => { await ExtrasRepo.setHomeworkDone(track!.id, s.student_id, v); await reloadStatus(); }} />)}
        {!(status || []).length ? <Muted center style={{ padding: 16 }}>Nobody is enrolled in this class.</Muted> : null}
        <Row style={{ marginTop: 10 }}><Button block variant="danger" label="Delete" onPress={async () => { if (track && await confirm('Delete this homework?', { danger: true, okLabel: 'Delete' })) await act(async () => { await ExtrasRepo.deleteHomework(track.id); setTrack(null); await reload(); }); }} /><Button block label="Done" onPress={() => { setTrack(null); reload(); }} /></Row>
      </Sheet>
    </Screen>
  );
}
