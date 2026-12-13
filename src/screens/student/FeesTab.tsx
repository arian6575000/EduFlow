import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { FeesRepo } from '../../db';
import type { ChargeRow, DiscountRow } from '../../db/types';
import { balanceOf } from '../../services/fees';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtDate, todayStr } from '../../lib/dates';
import { Badge, Button, Card, DateField, Field, Hero, ListItem, Muted, NumField, Row, SectionLabel, Segmented, Sheet, SwitchRow, T } from '../../ui/kit';
import { C } from '../../lib/theme';

export default function FeesTab({ studentId, onChanged }: { studentId: number; onChanged: () => void }) {
  const { money, confirm } = useApp();
  const can = useCan();
  const { act, busy } = useAction();
  const [charges, reloadC] = useLoad(() => FeesRepo.studentCharges(studentId), [studentId]);
  const [pays, reloadP] = useLoad(() => FeesRepo.payments({ studentId }), [studentId]);
  const [discs, reloadD] = useLoad(() => FeesRepo.discounts(studentId), [studentId]);
  const [sel, setSel] = useState<ChargeRow | null>(null);
  const [discSheet, setDiscSheet] = useState<Partial<DiscountRow> | null>(null);
  const [chargeSheet, setChargeSheet] = useState(false);
  const reloadAll = async () => { await Promise.all([reloadC(), reloadP(), reloadD()]); onChanged(); };

  const open = (charges || []).filter((c) => c.status === 'open');
  const due = open.reduce((a, c) => a + balanceOf(c), 0);
  const today = todayStr();
  const canPlans = can('fees.plans');

  // sheet fields
  const [dTitle, setDTitle] = useState(''); const [dKind, setDKind] = useState<'discount' | 'scholarship'>('discount'); const [dMode, setDMode] = useState<'fixed' | 'percent'>('percent'); const [dVal, setDVal] = useState(''); const [dApplies, setDApplies] = useState<'tuition' | 'all'>('tuition');
  const startDisc = (d?: DiscountRow) => { setDTitle(d?.title || ''); setDKind(d?.kind || 'discount'); setDMode(d?.mode || 'percent'); setDVal(d ? String(d.value) : ''); setDApplies(d?.applies_to || 'tuition'); setDiscSheet(d || {}); };
  const [cTitle, setCTitle] = useState(''); const [cAmt, setCAmt] = useState(''); const [cDue, setCDue] = useState(todayStr());
  const [chDisc, setChDisc] = useState('');

  return (
    <>
      <Hero label="Outstanding balance" value={money(due)} danger={due > 0} hint={due > 0 ? `${open.length} unpaid fee${open.length === 1 ? '' : 's'}` : 'All fees are paid'} />
      <Row style={{ marginBottom: 6 }}>
        {can('fees.collect') && due > 0 ? <Button block icon="cash" label="Collect fee" onPress={() => router.push(`/fees/collect?studentId=${studentId}` as any)} /> : null}
        {canPlans ? <Button block variant="soft" icon="add" label="Add charge" onPress={() => { setCTitle(''); setCAmt(''); setCDue(todayStr()); setChargeSheet(true); }} /> : null}
      </Row>

      <SectionLabel>Fees</SectionLabel>
      <Card flush>
        {(charges || []).length ? (charges || []).map((c, i) => {
          const overdue = c.status === 'open' && c.due_date < today;
          return (
            <ListItem key={c.id} last={i === (charges || []).length - 1} onPress={() => { setSel(c); setChDisc(String(c.discount || '')); }}
              title={c.title} sub={`Due ${fmtDate(c.due_date, true)}${c.discount ? ` · discount ${money(c.discount)}` : ''}`}
              trail={<View style={{ alignItems: 'flex-end', gap: 3 }}><T bold size={14}>{money(c.net)}</T><Badge status={overdue ? 'overdue' : c.status} label={c.status === 'open' ? (overdue ? 'Overdue' : c.paid > 0 ? `Left ${money(c.net - c.paid)}` : 'Unpaid') : c.status === 'paid' ? 'Paid' : 'Waived'} /></View>} />
          );
        }) : <Muted style={{ paddingVertical: 14 }} center>No fees charged yet</Muted>}
      </Card>

      <SectionLabel right={canPlans ? <Pressable onPress={() => startDisc()}><T size={13} bold color={C.primary}>+ Add</T></Pressable> : undefined}>Discounts & scholarships</SectionLabel>
      <Card flush>
        {(discs || []).length ? (discs || []).map((d, i) => (
          <ListItem key={d.id} last={i === (discs || []).length - 1} onPress={canPlans ? () => startDisc(d) : undefined} title={d.title}
            sub={`${d.kind === 'scholarship' ? 'Scholarship' : 'Discount'} · ${d.applies_to === 'all' ? 'all fees' : 'tuition / course fees'}`}
            trail={<View style={{ alignItems: 'flex-end', gap: 3 }}><T bold size={14}>{d.mode === 'percent' ? `${d.value}%` : money(d.value)}</T>{!d.active ? <Badge status="inactive" label="Off" /> : null}</View>} />
        )) : <Muted style={{ paddingVertical: 14 }} center>None. Discounts apply automatically to new fees.</Muted>}
      </Card>

      <SectionLabel>Receipts</SectionLabel>
      <Card flush>
        {(pays || []).length ? (pays || []).map((p, i) => (
          <ListItem key={p.id} last={i === (pays || []).length - 1} onPress={() => router.push(`/fees/receipt/${p.id}` as any)} title={p.receipt_no} sub={`${fmtDate(p.date, true)} · ${p.method}`} trail={<T bold size={14} color={C.success}>{money(p.amount)}</T>} />
        )) : <Muted style={{ paddingVertical: 14 }} center>No payments yet</Muted>}
      </Card>

      {/* charge actions */}
      <Sheet visible={!!sel} onClose={() => setSel(null)} title={sel?.title}>
        {sel ? (
          <>
            <Muted style={{ marginBottom: 10 }}>Fee {money(sel.gross)} · paid {money(sel.paid)} · due {fmtDate(sel.due_date)}</Muted>
            {canPlans && sel.status !== 'waived' ? (
              <Row align="flex-end" style={{ marginBottom: 10 }}>
                <View style={{ flex: 1 }}><NumField label="Discount on this fee" value={chDisc} onChangeText={setChDisc} /></View>
                <View style={{ marginBottom: 14 }}><Button small label="Apply" loading={busy} onPress={() => act(async () => { await FeesRepo.setChargeDiscount(sel.id, Number(chDisc) || 0); setSel(null); await reloadAll(); }, 'Discount updated')} /></View>
              </Row>
            ) : null}
            <Row>
              {can('fees.collect') && sel.status === 'open' ? <Button block icon="cash" label="Collect" onPress={() => { setSel(null); router.push(`/fees/collect?studentId=${studentId}&chargeId=${sel.id}` as any); }} /> : null}
              {canPlans ? <Button block variant="ghost" label={sel.status === 'waived' ? 'Undo waive' : 'Waive'} onPress={() => act(async () => { await FeesRepo.waiveCharge(sel.id, sel.status !== 'waived'); setSel(null); await reloadAll(); })} /> : null}
            </Row>
            {canPlans && sel.paid === 0 ? <Button style={{ marginTop: 10 }} variant="danger" icon="trash" label="Delete this fee" onPress={async () => { if (await confirm('Delete this fee?', { danger: true, okLabel: 'Delete' })) await act(async () => { await FeesRepo.deleteCharge(sel.id); setSel(null); await reloadAll(); }); }} /> : null}
          </>
        ) : null}
      </Sheet>

      {/* discount editor */}
      <Sheet visible={!!discSheet} onClose={() => setDiscSheet(null)} title={discSheet?.id ? 'Edit discount' : 'New discount / scholarship'} scroll>
        <Segmented value={dKind} onChange={setDKind} items={[['discount', 'Discount'], ['scholarship', 'Scholarship']]} />
        <Field label="Title" value={dTitle} onChangeText={setDTitle} placeholder="e.g. Sibling discount" />
        <Segmented value={dMode} onChange={setDMode} items={[['percent', 'Percent %'], ['fixed', 'Fixed amount']]} />
        <NumField label={dMode === 'percent' ? 'Percent' : 'Amount per fee'} value={dVal} onChangeText={setDVal} />
        <Segmented value={dApplies} onChange={setDApplies} items={[['tuition', 'Tuition / course'], ['all', 'All fees']]} />
        <Muted style={{ marginBottom: 10 }}>Applies to fees created from now on. Existing fees can be edited one by one.</Muted>
        <Row>
          {discSheet?.id ? <Button block variant="danger" label="Delete" onPress={() => act(async () => { await FeesRepo.deleteDiscount(discSheet.id!); setDiscSheet(null); await reloadD(); })} /> : null}
          <Button block label="Save" loading={busy} onPress={() => act(async () => { await FeesRepo.saveDiscount({ id: discSheet?.id, student_id: studentId, title: dTitle, kind: dKind, mode: dMode, value: Number(dVal), applies_to: dApplies }); setDiscSheet(null); await reloadD(); })} />
        </Row>
      </Sheet>

      {/* manual charge */}
      <Sheet visible={chargeSheet} onClose={() => setChargeSheet(false)} title="Add a fee / charge">
        <Field label="Title" value={cTitle} onChangeText={setCTitle} placeholder="e.g. Exam fee, Books" />
        <NumField label="Amount" value={cAmt} onChangeText={setCAmt} />
        <DateField label="Due date" value={cDue} onChange={setCDue} />
        <Button label="Add" loading={busy} onPress={() => act(async () => { await FeesRepo.addManualCharge({ student_id: studentId, title: cTitle, amount: Number(cAmt), due_date: cDue }); setChargeSheet(false); await reloadAll(); }, 'Fee added')} />
      </Sheet>
    </>
  );
}
