import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, FeesRepo, StudentsRepo } from '../../db';
import { enabledFields } from '../../config/engine';
import { admissionCharges, PlanItem } from '../../services/fees';
import { useAction, useLoad } from '../../lib/hooks';
import { todayStr } from '../../lib/dates';
import { pickImages, storePickedImage } from '../../lib/photos';
import { Button, Card, DateField, Field, Muted, Option, Row, Screen, SectionLabel, SelectField, SwitchRow, T, Loading } from '../../ui/kit';
import { DynamicField } from '../../ui/DynamicField';
import { PhotoAvatar } from '../../ui/PhotoAvatar';
import { C } from '../../lib/theme';

const CORE = ['name', 'gender', 'dob', 'phone', 'guardian_name', 'guardian_relation', 'guardian_phone', 'address'];

export default function StudentForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = id ? Number(id) : 0;
  const { config, terms, session, toast, money } = useApp();
  const { busy, act } = useAction();
  const fields = useMemo(() => enabledFields(config), [config]);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState('');
  const [admDate, setAdmDate] = useState(todayStr());
  const [regNo, setRegNo] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [unitId, setUnitId] = useState(''); const [roll, setRoll] = useState(''); const [planId, setPlanId] = useState(''); const [firstPeriod, setFirstPeriod] = useState(true);
  const [loaded, setLoaded] = useState(!editing);

  const [units] = useLoad(() => AcademicsRepo.enrollableUnits(), []);
  const [plans] = useLoad(() => FeesRepo.listPlans(), []);

  useEffect(() => {
    (async () => {
      if (editing) {
        const s = await StudentsRepo.get(editing); if (!s) { router.back(); return; }
        const extra = StudentsRepo.extra(s);
        const v: Record<string, string> = {};
        for (const k of CORE) v[k] = String((s as any)[k] ?? '');
        for (const [k, x] of Object.entries(extra)) v[k] = String(x ?? '');
        setVals(v); setPhoto(s.photo); setAdmDate(s.admission_date); setRegNo(s.reg_no); setLoaded(true);
      } else setRegNo(await StudentsRepo.nextRegNo(config.regPrefix));
    })();
  }, [editing, config.regPrefix]);

  const unitOptions: Option[] = (units || []).map((u) => ({ value: String(u.id), label: u.label, sub: u.capacity ? `${u.student_count}/${u.capacity} seats` : `${u.student_count} ${terms.students.toLowerCase()}` }));
  const planOptions: Option[] = [{ value: '', label: 'Default of the chosen class / batch' }, ...(plans || []).filter((p) => p.active).map((p) => ({ value: String(p.id), label: p.name, sub: p.description }))];

  // preview of what will be charged
  const [preview, setPreview] = useState<{ title: string; amount: number }[]>([]);
  useEffect(() => {
    (async () => {
      if (editing || !unitId) { setPreview([]); return; }
      const pid = planId ? Number(planId) : await AcademicsRepo.planForUnit(Number(unitId));
      const plan = pid ? await FeesRepo.getPlan(pid) : null;
      setPreview(plan ? admissionCharges(plan.items as unknown as PlanItem[], admDate, [], firstPeriod).map((c) => ({ title: c.title, amount: c.gross })) : []);
    })();
  }, [editing, unitId, planId, firstPeriod, admDate]);

  const pickPhoto = async (source: 'gallery' | 'camera') => {
    try { const uris = await pickImages(source, 1); if (uris.length) setPhoto(await storePickedImage(uris[0])); } catch (e: any) { toast(String(e?.message === 'photoPermission' ? 'Camera access is needed' : e?.message || e), 'error'); }
  };

  const save = () => act(async () => {
    const errs: Record<string, string> = {};
    for (const f of fields) if (f.required && !(vals[f.key] || '').trim()) errs[f.key] = `${f.label} is required`;
    setErrors(errs);
    if (Object.keys(errs).length) throw new Error(Object.values(errs)[0]);
    const extra: Record<string, string> = {};
    for (const f of fields) if (!f.core && (vals[f.key] || '') !== '') extra[f.key] = vals[f.key];
    const input = { name: vals.name || '', gender: vals.gender, dob: vals.dob, phone: vals.phone, guardian_name: vals.guardian_name, guardian_relation: vals.guardian_relation, guardian_phone: vals.guardian_phone, address: vals.address, photo, admission_date: admDate, reg_no: regNo, extra };
    if (editing) {
      // keep values of fields that are currently hidden
      const cur = await StudentsRepo.get(editing); const old = cur ? StudentsRepo.extra(cur) : {};
      await StudentsRepo.update(editing, { ...input, extra: { ...old, ...extra } });
      router.back();
      return;
    }
    if (!unitId && (units || []).length) throw new Error(`Choose a ${config.structure.useChildren ? terms.child.toLowerCase() : terms.parent.toLowerCase()} to enroll into`);
    const sid = await StudentsRepo.create(input, config.regPrefix, unitId ? { unit_id: Number(unitId), session_id: session?.id ?? null, roll_no: roll, start_date: admDate, fee_plan_id: planId ? Number(planId) : null, chargeFirstPeriod: firstPeriod } : undefined);
    toast(`${terms.student} admitted`, 'success');
    router.replace(`/student/${sid}` as any);
  });

  if (!loaded) return <Screen title="Loading" back><Loading /></Screen>;
  return (
    <Screen title={editing ? `Edit ${terms.student.toLowerCase()}` : `New ${terms.admission.toLowerCase()}`} back padBottom={120}>
      <Card>
        <Row gap={14} style={{ marginBottom: 14 }}>
          <PhotoAvatar photo={photo} name={vals.name} size={72} />
          <View style={{ flex: 1, gap: 8 }}>
            <Row><Button small variant="soft" icon="image" label="Gallery" onPress={() => pickPhoto('gallery')} /><Button small variant="soft" icon="camera" label="Camera" onPress={() => pickPhoto('camera')} /></Row>
            {photo ? <Pressable onPress={() => setPhoto('')}><T size={12.5} bold color={C.danger}>Remove photo</T></Pressable> : null}
          </View>
        </Row>
        <Row gap={10}>
          <View style={{ flex: 1 }}><Field label="Registration no" value={regNo} onChangeText={setRegNo} autoCapitalize="characters" /></View>
          <DateField label={`${terms.admission} date`} value={admDate} onChange={(v) => setAdmDate(v || todayStr())} />
        </Row>
      </Card>

      <Card>
        {fields.map((f) => <DynamicField key={f.key} def={f} value={vals[f.key] || ''} onChange={(v) => setVals((p) => ({ ...p, [f.key]: v }))} error={errors[f.key]} />)}
        <Muted>Fields can be changed in More → Settings → Admission form.</Muted>
      </Card>

      {!editing ? (
        <>
          <SectionLabel>Enrollment</SectionLabel>
          <Card>
            {(units || []).length ? (
              <>
                <SelectField label={config.structure.useChildren ? `${terms.parent} / ${terms.child}` : terms.parent} required value={unitId} options={unitOptions} onChange={setUnitId} searchable />
                <Field label={terms.roll} value={roll} onChangeText={setRoll} />
                {config.modules.fees ? <SelectField label="Fee plan" value={planId} options={planOptions} onChange={setPlanId} /> : null}
                {preview.length ? (
                  <View style={{ backgroundColor: C.primarySoft, borderRadius: 14, padding: 12, marginBottom: 12 }}>
                    <T bold size={13} color={C.primary} style={{ marginBottom: 6 }}>Will be charged now</T>
                    {preview.map((p, i) => <Row key={i} style={{ justifyContent: 'space-between' }}><T size={13.5}>{p.title}</T><T bold size={13.5}>{money(p.amount)}</T></Row>)}
                  </View>
                ) : null}
                {config.modules.fees ? <SwitchRow label="Charge first month's fee now" sub="Recurring fees are otherwise generated at month start" value={firstPeriod} onChange={setFirstPeriod} last /> : null}
              </>
            ) : (
              <View>
                <Muted>No {terms.parents.toLowerCase()} yet. The {terms.student.toLowerCase()} will be saved without enrollment; you can enroll later.</Muted>
                <Button style={{ marginTop: 10 }} variant="soft" label={`Add ${terms.parent.toLowerCase()}`} icon="add" onPress={() => router.push('/academics/units')} />
              </View>
            )}
          </Card>
        </>
      ) : null}
      <Button label={editing ? 'Save changes' : `Admit ${terms.student.toLowerCase()}`} icon="checkmark" onPress={save} loading={busy} />
    </Screen>
  );
}
