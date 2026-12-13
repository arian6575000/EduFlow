import React, { useState } from 'react';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, FeesRepo, StudentsRepo } from '../../db';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtDate, todayStr } from '../../lib/dates';
import { Badge, Button, Card, DateField, Empty, Field, ListItem, Muted, Option, Row, SectionLabel, SelectField, Sheet, SwitchRow, T } from '../../ui/kit';

export default function HistoryTab({ studentId, active, onChanged }: { studentId: number; active: boolean; onChanged: () => void }) {
  const { terms, session, confirm, config } = useApp();
  const { act, busy } = useAction();
  const [list, reload] = useLoad(() => StudentsRepo.enrollments(studentId), [studentId]);
  const [units] = useLoad(() => AcademicsRepo.enrollableUnits(), []);
  const [plans] = useLoad(() => FeesRepo.listPlans(), []);
  const [add, setAdd] = useState(false); const [unit, setUnit] = useState(''); const [roll, setRoll] = useState(''); const [plan, setPlan] = useState(''); const [date, setDate] = useState(todayStr()); const [first, setFirst] = useState(true);
  const [sel, setSel] = useState<{ id: number; label: string; status: string } | null>(null);
  const activeUnits = new Set((list || []).filter((e) => e.status === 'active').map((e) => e.unit_id));
  const unitOptions: Option[] = (units || []).filter((u) => !activeUnits.has(u.id)).map((u) => ({ value: String(u.id), label: u.label, sub: u.capacity ? `${u.student_count}/${u.capacity} seats` : undefined }));
  const planOptions: Option[] = [{ value: '', label: 'Default of the chosen class / batch' }, ...(plans || []).filter((p) => p.active).map((p) => ({ value: String(p.id), label: p.name }))];
  return (
    <>
      {active ? <Button variant="soft" icon="add" label={`Enroll in another ${config.structure.useChildren ? terms.child.toLowerCase() : terms.parent.toLowerCase()}`} onPress={() => { setUnit(''); setRoll(''); setPlan(''); setDate(todayStr()); setAdd(true); }} style={{ marginBottom: 12 }} /> : null}
      <SectionLabel>Enrollment history</SectionLabel>
      {(list || []).length ? (
        <Card flush>
          {(list || []).map((e, i) => (
            <ListItem key={e.id} last={i === (list || []).length - 1} onPress={e.status === 'active' ? () => setSel({ id: e.id, label: e.unit_label, status: e.status }) : undefined} title={e.unit_label}
              sub={`${e.session_name ? e.session_name + ' · ' : ''}${fmtDate(e.start_date, true)}${e.end_date ? ' → ' + fmtDate(e.end_date, true) : ''}${e.roll_no ? ` · ${terms.roll} ${e.roll_no}` : ''}`}
              trail={<Badge status={e.status} label={e.status} />} />
          ))}
        </Card>
      ) : <Empty icon="school" title="Not enrolled" text="Enroll this student into a class or batch." />}

      <Sheet visible={add} onClose={() => setAdd(false)} title="New enrollment" scroll>
        <SelectField label={config.structure.useChildren ? `${terms.parent} / ${terms.child}` : terms.parent} value={unit} options={unitOptions} onChange={setUnit} searchable required />
        <Field label={terms.roll} value={roll} onChangeText={setRoll} />
        <DateField label="Start date" value={date} onChange={setDate} />
        {config.modules.fees ? <SelectField label="Fee plan" value={plan} options={planOptions} onChange={setPlan} /> : null}
        {config.modules.fees ? <SwitchRow label="Charge first month's fee now" value={first} onChange={setFirst} last /> : null}
        <Button style={{ marginTop: 10 }} label="Enroll" loading={busy} onPress={() => act(async () => {
          if (!unit) throw new Error('Choose a class / batch');
          await StudentsRepo.enroll(studentId, { unit_id: Number(unit), session_id: session?.id ?? null, roll_no: roll, start_date: date, fee_plan_id: plan ? Number(plan) : null, chargeFirstPeriod: first });
          setAdd(false); await reload(); onChanged();
        }, 'Enrolled')} />
      </Sheet>

      <Sheet visible={!!sel} onClose={() => setSel(null)} title={sel?.label}>
        <Muted style={{ marginBottom: 10 }}>End this enrollment. Unpaid fees stay on the account.</Muted>
        <Row>
          {(['completed', 'transferred', 'dropped'] as const).map((s) => (
            <Button key={s} block variant={s === 'dropped' ? 'danger' : 'soft'} small label={s[0].toUpperCase() + s.slice(1)} onPress={async () => {
              if (!sel) return;
              if (await confirm(`Mark this enrollment as ${s}?`, { danger: s === 'dropped' })) await act(async () => { await StudentsRepo.endEnrollment(sel.id, s, todayStr()); setSel(null); await reload(); onChanged(); });
            }} />
          ))}
        </Row>
      </Sheet>
      <T size={1}> </T>
    </>
  );
}
