import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { FeesRepo, StudentsRepo } from '../../db';
import { allocatePayment, balanceOf, round2 } from '../../services/fees';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtDate, todayStr } from '../../lib/dates';
import { Avatar, Badge, Button, Card, CheckRow, DateField, Empty, Field, Muted, NumField, Option, Row, Screen, SearchBar, SectionLabel, Segmented, SelectField, T, ListItem } from '../../ui/kit';
import { Locked } from '../../ui/Locked';
import { C } from '../../lib/theme';

export default function Collect() {
  const { studentId, chargeId } = useLocalSearchParams<{ studentId?: string; chargeId?: string }>();
  const { config, money, toast } = useApp();
  const can = useCan();
  const { act, busy } = useAction();
  const [sid, setSid] = useState(studentId ? Number(studentId) : 0);
  const [q, setQ] = useState('');
  const [found] = useLoad(() => (sid || !q.trim() ? Promise.resolve([]) : StudentsRepo.list({ q, status: 'active', limit: 12 })), [q, sid]);
  const [student] = useLoad(() => (sid ? StudentsRepo.get(sid) : Promise.resolve(null)), [sid]);
  const [open] = useLoad(() => (sid ? FeesRepo.studentCharges(sid, { onlyOpen: true }) : Promise.resolve([])), [sid]);
  const [picked, setPicked] = useState<Record<number, boolean>>({});
  const [amount, setAmount] = useState(''); const [custom, setCustom] = useState(false);
  const [date, setDate] = useState(todayStr()); const [method, setMethod] = useState('cash'); const [ref, setRef] = useState(''); const [note, setNote] = useState('');

  // default selection: everything open (or the one charge that was tapped)
  useEffect(() => {
    if (!open) return;
    const p: Record<number, boolean> = {}; open.forEach((c) => { p[c.id] = chargeId ? c.id === Number(chargeId) : true; }); setPicked(p); setCustom(false);
  }, [open, chargeId]);
  const selected = useMemo(() => (open || []).filter((c) => picked[c.id]), [open, picked]);
  const selectedDue = round2(selected.reduce((a, c) => a + balanceOf(c), 0));
  useEffect(() => { if (!custom) setAmount(selectedDue ? String(selectedDue) : ''); }, [selectedDue, custom]);
  const amt = round2(Number(amount) || 0);
  const alloc = useMemo(() => allocatePayment(amt, selected.map((c) => ({ id: c.id, due_date: c.due_date, balance: balanceOf(c) }))), [amt, selected]);
  const over = amt > selectedDue;

  if (!can('fees.collect')) return <Screen title="Collect fee" back><Locked what="Fee collection" /></Screen>;

  const collect = () => act(async () => {
    if (!sid) throw new Error('Choose a student');
    if (!selected.length) throw new Error('Select at least one fee');
    const id = await FeesRepo.collect({ student_id: sid, amount: amt, date, method, reference: ref, note, chargeIds: selected.map((c) => c.id), prefix: config.receiptPrefix });
    toast('Payment received', 'success');
    router.replace(`/fees/receipt/${id}` as any);
  });

  if (!sid) {
    return (
      <Screen title="Collect fee" subtitle="Find the student" back>
        <SearchBar value={q} onChangeText={setQ} placeholder={`Search ${config.terms.student.toLowerCase()} by name or reg no`} />
        {(found || []).length ? <Card flush>{(found || []).map((s, i) => <ListItem key={s.id} last={i === (found || []).length - 1} onPress={() => setSid(s.id)} left={<Avatar name={s.name} size={38} />} title={s.name} sub={`${s.reg_no}${s.unit_labels ? ' · ' + s.unit_labels : ''}`} trail={s.balance > 0 ? <T bold size={13} color={C.danger}>{money(s.balance)}</T> : <Badge status="paid" label="Clear" />} />)}</Card>
          : q.trim() ? <Empty icon="search" title="No match" /> : <Empty icon="cash" title="Who is paying?" text="Type a name or registration number." action={<Button variant="soft" icon="alert-circle" label="Open pending dues" onPress={() => router.replace('/fees/dues')} />} />}
      </Screen>
    );
  }

  return (
    <Screen title="Collect fee" subtitle={student?.name} back padBottom={140}>
      {student ? <Card><Row gap={12}><Avatar name={student.name} /><View style={{ flex: 1 }}><T bold>{student.name}</T><Muted>{student.reg_no}</Muted></View>{!studentId ? <Button small variant="ghost" label="Change" onPress={() => setSid(0)} /> : null}</Row></Card> : null}
      <SectionLabel>Unpaid fees</SectionLabel>
      {open && open.length ? (
        <Card>
          {open.map((c) => (
            <CheckRow key={c.id} label={c.title} sub={`Due ${fmtDate(c.due_date, true)}${c.due_date < todayStr() ? ' · overdue' : ''} · ${money(balanceOf(c))}${c.paid > 0 ? ` (paid ${money(c.paid)})` : ''}`} value={!!picked[c.id]} onChange={(v) => setPicked((p) => ({ ...p, [c.id]: v }))} />
          ))}
        </Card>
      ) : open ? <Empty icon="checkmark-circle" title="Nothing to collect" text="All fees of this student are paid." /> : null}

      {open && open.length ? (
        <>
          <SectionLabel>Payment</SectionLabel>
          <Card>
            <NumField label="Amount received" value={amount} onChangeText={(v) => { setAmount(v); setCustom(true); }} error={over ? `More than the selected dues (${money(selectedDue)})` : undefined}
              hint={!over && amt > 0 && amt < selectedDue ? 'Partial payment: the oldest fee is settled first.' : undefined} />
            <DateField label="Date" value={date} onChange={(v) => setDate(v || todayStr())} />
            <Segmented value={method} onChange={setMethod} items={[['cash', 'Cash'], ['bank', 'Bank'], ['online', 'Online'], ['cheque', 'Cheque']]} />
            {method !== 'cash' ? <Field label="Reference / transaction no" value={ref} onChangeText={setRef} /> : null}
            <Field label="Note (optional)" value={note} onChangeText={setNote} />
            {alloc.allocs.length ? (
              <View style={{ backgroundColor: C.primarySoft, borderRadius: 12, padding: 12 }}>
                <T bold size={12.5} color={C.primary} style={{ marginBottom: 4 }}>This payment settles</T>
                {alloc.allocs.map((a) => { const c = selected.find((x) => x.id === a.charge_id)!; return <Row key={a.charge_id} style={{ justifyContent: 'space-between' }}><T size={13}>{c.title}</T><T bold size={13}>{money(a.amount)}</T></Row>; })}
              </View>
            ) : null}
          </Card>
          <Button label={`Receive ${money(amt)}`} icon="checkmark-circle" onPress={collect} loading={busy} disabled={!(amt > 0) || over || !selected.length} />
        </>
      ) : null}
    </Screen>
  );
}
