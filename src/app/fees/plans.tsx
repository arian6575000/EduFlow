import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { FeesRepo } from '../../db';
import type { FeePlanView } from '../../db/types';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { Badge, Button, Card, Empty, Field, ListItem, Muted, NumField, Row, Screen, SectionLabel, Segmented, SelectField, Sheet, SwitchRow, T, FAB } from '../../ui/kit';
import { Locked } from '../../ui/Locked';
import { C } from '../../lib/theme';

interface Item { title: string; kind: string; amount: string; frequency: string; installments: string; interval_months: string; due_day: string }
const blank = (): Item => ({ title: '', kind: 'tuition', amount: '', frequency: 'monthly', installments: '1', interval_months: '1', due_day: '10' });
const FREQ = [['monthly', 'Monthly'], ['quarterly', 'Quarterly'], ['yearly', 'Yearly'], ['once', 'One time']] as [string, string][];
const KINDS = [['tuition', 'Tuition'], ['admission', 'Admission'], ['course', 'Course fee'], ['other', 'Other']].map(([value, label]) => ({ value, label }));

export default function Plans() {
  const { money, confirm } = useApp();
  const can = useCan();
  const { act, busy } = useAction();
  const [plans, reload] = useLoad(() => FeesRepo.listPlans(), []);
  const [edit, setEdit] = useState<{ id?: number } | null>(null);
  const [name, setName] = useState(''); const [desc, setDesc] = useState(''); const [active, setActive] = useState(true); const [items, setItems] = useState<Item[]>([blank()]);
  if (!can('fees.plans')) return <Screen title="Fee plans" back><Locked what="Fee plans" /></Screen>;
  const start = (p?: FeePlanView) => {
    setName(p?.name || ''); setDesc(p?.description || ''); setActive(p ? !!p.active : true);
    setItems(p ? p.items.map((i) => ({ title: i.title, kind: i.kind, amount: String(i.amount), frequency: i.frequency, installments: String(i.installments), interval_months: String(i.interval_months), due_day: String(i.due_day) })) : [blank()]);
    setEdit({ id: p?.id });
  };
  const upd = (i: number, patch: Partial<Item>) => setItems((a) => a.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const save = () => act(async () => {
    await FeesRepo.savePlan({ id: edit?.id, name, description: desc, active, items: items.map((i) => ({ title: i.title, kind: i.kind, amount: Number(i.amount) || 0, frequency: i.frequency, installments: Number(i.installments) || 1, interval_months: Number(i.interval_months) || 1, due_day: Number(i.due_day) || 10 })) });
    setEdit(null); await reload();
  }, 'Plan saved');
  const del = async () => { if (edit?.id && await confirm('Delete this plan? Classes using it will have no default plan. Existing fees are not affected.', { danger: true, okLabel: 'Delete' })) await act(async () => { await FeesRepo.deletePlan(edit.id!); setEdit(null); await reload(); }); };
  const freqLabel = (f: string, n: number) => (f === 'once' ? (n > 1 ? `${n} installments` : 'one time') : f);
  return (
    <Screen title="Fee plans" subtitle="Admission, monthly, course and installment fees" back onRefresh={reload} padBottom={110} fab={<FAB label="New plan" onPress={() => start()} />}>
      {plans && plans.length ? plans.map((p) => (
        <Card key={p.id} onPress={() => start(p)}>
          <Row style={{ justifyContent: 'space-between' }}><T bold size={16}>{p.name}</T>{!p.active ? <Badge status="inactive" label="Inactive" /> : null}</Row>
          {p.description ? <Muted>{p.description}</Muted> : null}
          <View style={{ marginTop: 8 }}>{p.items.map((i) => <Row key={i.id} style={{ justifyContent: 'space-between', paddingVertical: 3 }}><T size={13.5}>{i.title} <Muted>· {freqLabel(i.frequency, i.installments)}</Muted></T><T bold size={13.5}>{money(i.amount)}</T></Row>)}</View>
        </Card>
      )) : plans ? <Empty icon="layers" title="No fee plans" text="Create a plan, then assign it to a class or batch." /> : null}

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit fee plan' : 'New fee plan'} scroll>
        <Field label="Plan name" value={name} onChangeText={setName} placeholder="e.g. Monthly program" />
        <Field label="Description" value={desc} onChangeText={setDesc} />
        <SectionLabel>Fee items</SectionLabel>
        {items.map((it, i) => (
          <Card key={i} style={{ backgroundColor: '#FBFAFF' }}>
            <Field label="Title" value={it.title} onChangeText={(v) => upd(i, { title: v })} placeholder="e.g. Monthly fee" />
            <Row gap={10}><View style={{ flex: 1 }}><NumField label="Amount" value={it.amount} onChangeText={(v) => upd(i, { amount: v })} /></View><SelectField label="Type" value={it.kind} options={KINDS} onChange={(v) => upd(i, { kind: v })} /></Row>
            <Segmented value={it.frequency} onChange={(v) => upd(i, { frequency: v })} items={FREQ as any} />
            {it.frequency === 'once' ? (
              <Row gap={10}><View style={{ flex: 1 }}><NumField label="Installments" value={it.installments} onChangeText={(v) => upd(i, { installments: v })} hint="1 = pay at once" /></View><View style={{ flex: 1 }}><NumField label="Months between" value={it.interval_months} onChangeText={(v) => upd(i, { interval_months: v })} /></View></Row>
            ) : <NumField label="Due day of month" value={it.due_day} onChangeText={(v) => upd(i, { due_day: v })} />}
            {items.length > 1 ? <Pressable onPress={() => setItems((a) => a.filter((_, k) => k !== i))}><T size={13} bold color={C.danger}>Remove item</T></Pressable> : null}
          </Card>
        ))}
        <Button variant="soft" icon="add" label="Add item" onPress={() => setItems((a) => [...a, blank()])} style={{ marginBottom: 12 }} />
        <SwitchRow label="Active" value={active} onChange={setActive} last />
        <Row style={{ marginTop: 10 }}>{edit?.id ? <Button block variant="danger" label="Delete" onPress={del} /> : null}<Button block label="Save plan" loading={busy} onPress={save} /></Row>
      </Sheet>
    </Screen>
  );
}
