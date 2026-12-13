import React, { useState } from 'react';
import { AcademicsRepo } from '../../db';
import type { SubjectRow } from '../../db/types';
import { useApp } from '../../ctx/AppContext';
import { useAction, useLoad } from '../../lib/hooks';
import { Badge, Button, Card, Empty, FAB, Field, ListItem, Row, Screen, Sheet, SwitchRow } from '../../ui/kit';

export default function Subjects() {
  const { confirm } = useApp();
  const { act, busy } = useAction();
  const [list, reload] = useLoad(() => AcademicsRepo.listSubjects(), []);
  const [edit, setEdit] = useState<Partial<SubjectRow> | null>(null);
  const [name, setName] = useState(''); const [code, setCode] = useState(''); const [active, setActive] = useState(true);
  const open = (s?: SubjectRow) => { setName(s?.name || ''); setCode(s?.code || ''); setActive(s ? !!s.active : true); setEdit(s || {}); };
  return (
    <Screen title="Subjects" back onRefresh={reload} padBottom={110} fab={<FAB label="Add subject" onPress={() => open()} />}>
      {list && list.length ? <Card flush>{list.map((s, i) => <ListItem key={s.id} last={i === list.length - 1} onPress={() => open(s)} title={s.name} sub={s.code} trail={!s.active ? <Badge status="inactive" label="Inactive" /> : undefined} />)}</Card>
        : list ? <Empty icon="book" title="No subjects" text="Add the subjects you teach: used in exams and the timetable." /> : null}
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit subject' : 'New subject'}>
        <Field label="Subject name" value={name} onChangeText={setName} /><Field label="Code (optional)" value={code} onChangeText={setCode} />
        {edit?.id ? <SwitchRow label="Active" value={active} onChange={setActive} last /> : null}
        <Row style={{ marginTop: 10 }}>
          {edit?.id ? <Button block variant="danger" label="Delete" onPress={async () => { if (await confirm('Delete this subject?', { danger: true, okLabel: 'Delete' })) await act(async () => { await AcademicsRepo.deleteSubject(edit.id!); setEdit(null); await reload(); }); }} /> : null}
          <Button block label="Save" loading={busy} onPress={() => act(async () => { await AcademicsRepo.saveSubject({ id: edit?.id, name, code, active }); setEdit(null); await reload(); })} />
        </Row>
      </Sheet>
    </Screen>
  );
}
