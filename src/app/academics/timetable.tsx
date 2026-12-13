import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, StaffRepo } from '../../db';
import type { TimetableView } from '../../db/types';
import { useAction, useLoad } from '../../lib/hooks';
import { WEEKDAYS } from '../../lib/dates';
import { Button, Card, Chips, Empty, FAB, Field, ListItem, Muted, Option, Row, Screen, SelectField, Sheet, T } from '../../ui/kit';
import { C } from '../../lib/theme';

export default function Timetable() {
  const { config, terms, confirm } = useApp();
  const { act, busy } = useAction();
  const [day, setDay] = useState(String(new Date().getDay()));
  const [unitFilter, setUnitFilter] = useState('');
  const [rows, reload] = useLoad(() => AcademicsRepo.timetable({ weekday: Number(day), unitId: unitFilter ? Number(unitFilter) : undefined }), [day, unitFilter]);
  const [units] = useLoad(() => AcademicsRepo.enrollableUnits(), []);
  const [subjects] = useLoad(() => AcademicsRepo.listSubjects(), []);
  const [staff] = useLoad(() => StaffRepo.list({ activeOnly: true }), []);
  const [edit, setEdit] = useState<Partial<TimetableView> | null>(null);
  const [unit, setUnit] = useState(''); const [subject, setSubject] = useState(''); const [teacher, setTeacher] = useState(''); const [wd, setWd] = useState('1'); const [st, setSt] = useState(''); const [en, setEn] = useState(''); const [room, setRoom] = useState('');
  const open = (r?: TimetableView) => { setUnit(String(r?.unit_id ?? unitFilter ?? '')); setSubject(String(r?.subject_id ?? '')); setTeacher(String(r?.staff_id ?? '')); setWd(String(r?.weekday ?? day)); setSt(r?.start_time || ''); setEn(r?.end_time || ''); setRoom(r?.room || ''); setEdit(r || {}); };
  const days = (config.attendance.workingDays.length ? config.attendance.workingDays : [1, 2, 3, 4, 5, 6]).map((d) => [String(d), WEEKDAYS[d].slice(0, 3)] as [string, string]);
  const unitOpts: Option[] = useMemo(() => (units || []).map((u) => ({ value: String(u.id), label: u.label })), [units]);
  const filterOpts: Option[] = [{ value: '', label: 'All' }, ...unitOpts];
  const subjOpts: Option[] = [{ value: '', label: '—' }, ...(subjects || []).filter((s) => s.active).map((s) => ({ value: String(s.id), label: s.name }))];
  const staffOpts: Option[] = [{ value: '', label: '—' }, ...(staff || []).map((s) => ({ value: String(s.id), label: s.name }))];
  const save = () => act(async () => {
    if (!unit) throw new Error('Choose a class / batch');
    await AcademicsRepo.saveSlot({ id: edit?.id, unit_id: Number(unit), subject_id: subject ? Number(subject) : null, staff_id: teacher ? Number(teacher) : null, weekday: Number(wd), start_time: st.trim(), end_time: en.trim(), room });
    setEdit(null); await reload();
  }, 'Saved');
  return (
    <Screen title="Timetable" back onRefresh={reload} padBottom={110} fab={<FAB label="Add slot" onPress={() => open()} />}>
      <Chips value={day} onChange={setDay} items={days} />
      {(units || []).length > 1 ? <SelectField value={unitFilter} options={filterOpts} onChange={setUnitFilter} searchable /> : null}
      {rows && rows.length ? (
        <Card flush>
          {rows.map((r, i) => <ListItem key={r.id} last={i === rows.length - 1} onPress={() => open(r)} left={<View style={{ width: 54 }}><T bold size={13} color={C.primary}>{r.start_time}</T>{r.end_time ? <Muted>{r.end_time}</Muted> : null}</View>} title={r.subject_name || r.unit_label} sub={[r.subject_name ? r.unit_label : '', r.staff_name, r.room].filter(Boolean).join(' · ')} />)}
        </Card>
      ) : rows ? <Empty icon="time" title={`Nothing on ${WEEKDAYS[Number(day)]}`} text="Add a slot with the button below." /> : null}
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit slot' : 'New slot'} scroll>
        <SelectField label={config.structure.useChildren ? `${terms.parent} / ${terms.child}` : terms.parent} value={unit} options={unitOpts} onChange={setUnit} searchable required />
        <SelectField label="Subject" value={subject} options={subjOpts} onChange={setSubject} />
        <SelectField label={terms.teacher} value={teacher} options={staffOpts} onChange={setTeacher} />
        <Chips value={wd} onChange={setWd} items={[0, 1, 2, 3, 4, 5, 6].map((d) => [String(d), WEEKDAYS[d].slice(0, 3)] as [string, string])} />
        <Row gap={10}><View style={{ flex: 1 }}><Field label="Start (HH:MM)" value={st} onChangeText={setSt} placeholder="09:00" keyboardType="numbers-and-punctuation" /></View><View style={{ flex: 1 }}><Field label="End (HH:MM)" value={en} onChangeText={setEn} placeholder="10:00" keyboardType="numbers-and-punctuation" /></View></Row>
        <Field label="Room" value={room} onChangeText={setRoom} />
        <Row>{edit?.id ? <Button block variant="danger" label="Delete" onPress={async () => { if (await confirm('Delete this slot?', { danger: true, okLabel: 'Delete' })) await act(async () => { await AcademicsRepo.deleteSlot(edit.id!); setEdit(null); await reload(); }); }} /> : null}<Button block label="Save" loading={busy} onPress={save} /></Row>
      </Sheet>
    </Screen>
  );
}
