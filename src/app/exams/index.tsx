import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, ExamsRepo } from '../../db';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtDate, todayStr } from '../../lib/dates';
import { Avatar, Badge, Button, Card, Chips, DateField, Empty, FAB, Field, ListItem, Muted, Option, Row, Screen, Segmented, SelectField, Sheet } from '../../ui/kit';
import { Locked } from '../../ui/Locked';

export default function Exams() {
  const { config, terms, session } = useApp();
  const can = useCan();
  const { act, busy } = useAction();
  const [list, reload] = useLoad(() => ExamsRepo.list(), []);
  const [units] = useLoad(() => AcademicsRepo.listUnits({ activeOnly: true }), []);
  const [add, setAdd] = useState(false);
  const [name, setName] = useState(''); const [kind, setKind] = useState<'exam' | 'test'>('exam'); const [unit, setUnit] = useState(''); const [start, setStart] = useState(todayStr()); const [end, setEnd] = useState('');
  const [filter, setFilter] = useState('upcoming');
  if (!can('exams.results')) return <Screen title={`${terms.exam}s`} back><Locked what="Examinations" /></Screen>;
  const today = todayStr();
  const shown = (list || []).filter((x) => filter === 'all' || (filter === 'upcoming' ? (x.end_date || x.start_date) >= today : (x.end_date || x.start_date) < today));
  const unitOpts: Option[] = (units || []).map((u) => ({ value: String(u.id), label: u.label, group: u.kind === 'parent' ? 'Whole ' + terms.parent.toLowerCase() : undefined }));
  const create = () => act(async () => {
    const id = await ExamsRepo.save({ name, kind, session_id: session?.id ?? null, unit_id: Number(unit), start_date: start, end_date: end });
    setAdd(false); setName(''); router.push(`/exams/${id}` as any);
  });
  return (
    <Screen title={`${terms.exam}s`} subtitle="Marks, results and report cards" back onRefresh={reload} padBottom={110} fab={<FAB label={`New ${terms.exam.toLowerCase()}`} onPress={() => { setUnit(''); setEnd(''); setStart(todayStr()); setAdd(true); }} />}>
      <Chips value={filter} onChange={setFilter} items={[['upcoming', 'Upcoming & ongoing'], ['past', 'Finished'], ['all', 'All']]} />
      {shown.length ? <Card flush>{shown.map((x, i) => <ListItem key={x.id} last={i === shown.length - 1} onPress={() => router.push(`/exams/${x.id}` as any)} left={<Avatar icon="ribbon" tone={x.kind === 'test' ? 'peach' : 'lavender'} size={40} />} title={x.name} sub={`${x.unit_label} · ${fmtDate(x.start_date, true)}`} trail={<Badge tone={x.subject_count ? 'mint' : 'peach'} label={x.subject_count ? `${x.subject_count} subjects` : 'No subjects'} />} />)}</Card>
        : list ? <Empty icon="ribbon" title={`No ${terms.exam.toLowerCase()}s`} text="Create one, add its subjects, then enter marks." /> : null}
      <Sheet visible={add} onClose={() => setAdd(false)} title={`New ${terms.exam.toLowerCase()}`} scroll>
        <Segmented value={kind} onChange={setKind} items={[['exam', 'Exam'], ['test', 'Test']]} />
        <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Mid term, Monthly test" />
        <SelectField label={`For ${config.structure.useChildren ? terms.parent.toLowerCase() + ' / ' + terms.child.toLowerCase() : terms.parent.toLowerCase()}`} value={unit} options={unitOpts} onChange={setUnit} searchable required />
        <Row gap={10}><DateField label="Starts" value={start} onChange={setStart} /><DateField label="Ends" value={end} onChange={setEnd} clearable /></Row>
        <Button label="Create" loading={busy} onPress={create} />
      </Sheet>
      <View style={{ height: 1 }} /><Muted> </Muted>
    </Screen>
  );
}
