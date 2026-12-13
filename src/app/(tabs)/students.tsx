import React, { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, StudentsRepo } from '../../db';
import { useLoad } from '../../lib/hooks';
import { Badge, Card, Chips, Empty, FAB, ListItem, Muted, Option, Screen, SearchBar, SelectField, T, Button } from '../../ui/kit';
import { PhotoAvatar } from '../../ui/PhotoAvatar';
import { C } from '../../lib/theme';

export default function Students() {
  const { terms, money } = useApp();
  const [q, setQ] = useState(''); const [status, setStatus] = useState('active'); const [unit, setUnit] = useState('');
  const [list, reload] = useLoad(() => StudentsRepo.list({ q, status, unitId: unit ? Number(unit) : undefined }), [q, status, unit]);
  const [units] = useLoad(() => AcademicsRepo.listUnits({ activeOnly: true }), []);
  const unitOptions: Option[] = useMemo(() => [{ value: '', label: `All ${terms.parents.toLowerCase()}` }, ...(units || []).map((u) => ({ value: String(u.id), label: u.label, sub: `${u.student_count} ${terms.students.toLowerCase()}` }))], [units, terms]);
  return (
    <Screen title={terms.students} subtitle={list ? `${list.length} shown` : undefined} onRefresh={reload} padBottom={110}
      fab={<FAB label="Admit" icon="person-add" onPress={() => router.push('/student/form')} />}>
      <SearchBar value={q} onChangeText={setQ} placeholder={`Search name, reg no, phone…`} />
      <Chips value={status} onChange={setStatus} items={[['active', 'Active'], ['inactive', 'Inactive'], ['passed_out', 'Passed out'], ['left', 'Left'], ['all', 'All']]} />
      {(units || []).length > 1 ? <SelectField value={unit} options={unitOptions} onChange={setUnit} searchable placeholder={`All ${terms.parents.toLowerCase()}`} /> : null}
      {list && list.length ? (
        <Card flush>
          {list.map((s, i) => (
            <ListItem key={s.id} last={i === list.length - 1} onPress={() => router.push(`/student/${s.id}` as any)}
              left={<PhotoAvatar photo={s.photo} name={s.name} />} title={s.name}
              sub={`${s.reg_no}${s.unit_labels ? ' · ' + s.unit_labels : ''}`}
              trail={s.balance > 0 ? <Badge status="overdue" label={money(s.balance)} /> : s.status !== 'active' ? <Badge status={s.status} label={s.status.replace('_', ' ')} /> : undefined} />
          ))}
        </Card>
      ) : list ? (
        <Empty icon="people" title={q ? 'No match' : `No ${terms.students.toLowerCase()} yet`} text={q ? 'Try a different search.' : `Admit your first ${terms.student.toLowerCase()} to get started.`}
          action={!q ? <Button label={`New ${terms.admission.toLowerCase()}`} icon="person-add" onPress={() => router.push('/student/form')} /> : undefined} />
      ) : null}
      <Muted style={{ textAlign: 'center', marginTop: 4, color: C.faint }}> </Muted>
    </Screen>
  );
}
