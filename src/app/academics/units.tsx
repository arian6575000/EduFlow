import React, { useState } from 'react';
import { View } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, FeesRepo, StaffRepo } from '../../db';
import type { UnitView } from '../../db/types';
import { useAction, useLoad } from '../../lib/hooks';
import { Badge, Button, Card, Empty, FAB, Field, ListItem, Muted, NumField, Option, Row, Screen, Segmented, SelectField, Sheet, SwitchRow, T } from '../../ui/kit';

export default function Units() {
  const { config, terms, confirm } = useApp();
  const { act, busy } = useAction();
  const [units, reload] = useLoad(() => AcademicsRepo.listUnits(), []);
  const [staff] = useLoad(() => StaffRepo.list({ activeOnly: true }), []);
  const [plans] = useLoad(() => FeesRepo.listPlans(), []);
  const [edit, setEdit] = useState<Partial<UnitView> | null>(null);
  const [kind, setKind] = useState<'parent' | 'child'>('parent'); const [name, setName] = useState(''); const [parent, setParent] = useState(''); const [teacher, setTeacher] = useState(''); const [plan, setPlan] = useState('');
  const [cap, setCap] = useState(''); const [timing, setTiming] = useState(''); const [room, setRoom] = useState(''); const [active, setActive] = useState(true);
  const useKids = config.structure.useChildren;
  const parents = (units || []).filter((u) => u.kind === 'parent');
  const open = (u?: UnitView, k?: 'parent' | 'child', par?: number) => {
    setKind(u?.kind || k || 'parent'); setName(u?.name || ''); setParent(String(u?.parent_id ?? par ?? '')); setTeacher(String(u?.teacher_id ?? '')); setPlan(String(u?.fee_plan_id ?? ''));
    setCap(u?.capacity ? String(u.capacity) : ''); setTiming(u?.timing || ''); setRoom(u?.room || ''); setActive(u ? !!u.active : true); setEdit(u || {});
  };
  const save = () => act(async () => {
    await AcademicsRepo.saveUnit({ id: edit?.id, kind, name, parent_id: kind === 'child' ? Number(parent) || null : null, teacher_id: teacher ? Number(teacher) : null, fee_plan_id: plan ? Number(plan) : null, capacity: Number(cap) || 0, timing, room, active: active ? 1 : 0 });
    setEdit(null); await reload();
  }, 'Saved');
  const del = async () => { if (edit?.id && await confirm('Delete this? This cannot be undone.', { danger: true, okLabel: 'Delete' })) await act(async () => { await AcademicsRepo.deleteUnit(edit.id!); setEdit(null); await reload(); }); };
  const teacherOpts: Option[] = [{ value: '', label: 'None' }, ...(staff || []).map((s) => ({ value: String(s.id), label: s.name }))];
  const planOpts: Option[] = [{ value: '', label: 'None' }, ...(plans || []).filter((p) => p.active).map((p) => ({ value: String(p.id), label: p.name }))];
  const parentOpts: Option[] = parents.map((p) => ({ value: String(p.id), label: p.name }));
  const noun = kind === 'parent' ? terms.parent : terms.child;

  return (
    <Screen title={useKids ? `${terms.parents} & ${terms.children}` : terms.parents} back onRefresh={reload} padBottom={120} fab={<FAB label={`Add ${terms.parent.toLowerCase()}`} onPress={() => open(undefined, 'parent')} />}>
      {parents.length ? parents.map((p) => {
        const kids = (units || []).filter((u) => u.parent_id === p.id);
        return (
          <Card key={p.id} flush>
            <ListItem last={!useKids || !kids.length && false} onPress={() => open(p)} title={p.name} sub={[p.teacher_name, p.timing, kids.length ? undefined : `${p.student_count} ${terms.students.toLowerCase()}`].filter(Boolean).join(' · ') || terms.parent}
              trail={<View style={{ alignItems: 'flex-end', gap: 3 }}>{!p.active ? <Badge status="inactive" label="Inactive" /> : null}</View>} />
            {useKids ? kids.map((k) => (
              <View key={k.id} style={{ marginLeft: 18 }}>
                <ListItem onPress={() => open(k)} title={k.name} sub={[k.teacher_name, k.timing, k.room].filter(Boolean).join(' · ')} trail={<View style={{ alignItems: 'flex-end', gap: 3 }}><T bold size={13}>{k.student_count}{k.capacity ? `/${k.capacity}` : ''}</T>{!k.active ? <Badge status="inactive" label="Inactive" /> : null}</View>} />
              </View>
            )) : null}
            {useKids ? <View style={{ paddingBottom: 10, paddingTop: 4 }}><Button small variant="soft" icon="add" label={`Add ${terms.child.toLowerCase()}`} onPress={() => open(undefined, 'child', p.id)} /></View> : null}
          </Card>
        );
      }) : units ? <Empty icon="albums" title={`No ${terms.parents.toLowerCase()} yet`} text={`Examples: ${config.structure.parentExamples.slice(0, 3).join(', ')}`} action={<Button label={`Add ${terms.parent.toLowerCase()}`} icon="add" onPress={() => open(undefined, 'parent')} />} /> : null}

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit ${noun.toLowerCase()}` : `New ${noun.toLowerCase()}`} scroll>
        {useKids && !edit?.id ? <Segmented value={kind} onChange={setKind} items={[['parent', terms.parent], ['child', terms.child]]} /> : null}
        <Field label={`${noun} name`} value={name} onChangeText={setName} placeholder={`e.g. ${(kind === 'parent' ? config.structure.parentExamples : config.structure.childExamples)[0]}`} />
        {kind === 'child' ? <SelectField label={terms.parent} value={parent} options={parentOpts} onChange={setParent} required /> : null}
        <SelectField label={`${terms.teacher} in charge`} value={teacher} options={teacherOpts} onChange={setTeacher} />
        {config.modules.fees ? <SelectField label="Default fee plan" value={plan} options={planOpts} onChange={setPlan} /> : null}
        <Row gap={10}><View style={{ flex: 1 }}><NumField label="Seats (0 = unlimited)" value={cap} onChangeText={setCap} /></View><View style={{ flex: 1 }}><Field label="Room" value={room} onChangeText={setRoom} /></View></Row>
        <Field label="Timing" value={timing} onChangeText={setTiming} placeholder="e.g. Mon–Fri 4–6 pm" />
        <SwitchRow label="Active" value={active} onChange={setActive} last />
        <Muted style={{ marginTop: 6 }}>{kind === 'parent' && useKids ? `A ${terms.parent.toLowerCase()} with ${terms.children.toLowerCase()} enrolls ${terms.students.toLowerCase()} into its ${terms.children.toLowerCase()}.` : ''}</Muted>
        <Row style={{ marginTop: 10 }}>{edit?.id ? <Button block variant="danger" label="Delete" onPress={del} /> : null}<Button block label="Save" onPress={save} loading={busy} /></Row>
      </Sheet>
    </Screen>
  );
}
