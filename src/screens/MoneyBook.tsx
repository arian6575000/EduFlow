import React, { useState } from 'react';
import { View } from 'react-native';
import { useApp } from '../ctx/AppContext';
import { FinanceRepo } from '../db';
import type { MoneyRow } from '../db/types';
import { useCan } from '../license/LicenseGate';
import { useAction, useLoad } from '../lib/hooks';
import { addMonthsYm, fmtDate, fmtMonth, monthRange, thisMonth, todayStr } from '../lib/dates';
import { Avatar, Button, Card, Chips, DateField, Empty, FAB, Field, Hero, IconButton, ListItem, NumField, Row, Screen, Sheet, T } from '../ui/kit';
import { Locked } from '../ui/Locked';
import { C } from '../lib/theme';

/** Shared screen for the expense book and the other-income book. */
export default function MoneyBook({ kind }: { kind: 'expenses' | 'incomes' }) {
  const { config, money, confirm } = useApp();
  const can = useCan();
  const { act, busy } = useAction();
  const repo = FinanceRepo[kind];
  const cats = kind === 'expenses' ? config.expenseCategories : config.incomeCategories;
  const [ym, setYm] = useState(thisMonth());
  const [from, to] = monthRange(ym);
  const [list, reload] = useLoad(() => repo.list({ from, to }), [ym, kind]);
  const [edit, setEdit] = useState<Partial<MoneyRow> | null>(null);
  const [date, setDate] = useState(todayStr()); const [cat, setCat] = useState(cats[0] || 'Other'); const [amt, setAmt] = useState(''); const [note, setNote] = useState('');
  if (!can('finance.reports')) return <Screen title="Finance" back><Locked what="Income & expenses" /></Screen>;
  const open = (r?: MoneyRow) => { setDate(r?.date || todayStr()); setCat(r?.category || cats[0] || 'Other'); setAmt(r ? String(r.amount) : ''); setNote(r?.note || ''); setEdit(r || {}); };
  const total = (list || []).reduce((a, r) => a + r.amount, 0);
  const label = kind === 'expenses' ? 'Expenses' : 'Other income';
  const catList = Array.from(new Set([...cats, ...(cat && !cats.includes(cat) ? [cat] : [])]));
  return (
    <Screen title={label} subtitle={fmtMonth(ym)} back onRefresh={reload} padBottom={110} fab={<FAB label="Add" onPress={() => open()} />}>
      <Row style={{ marginBottom: 8, justifyContent: 'space-between' }}><IconButton icon="chevron-back" onPress={() => setYm(addMonthsYm(ym, -1))} /><T bold size={16}>{fmtMonth(ym)}</T><IconButton icon="chevron-forward" onPress={() => setYm(addMonthsYm(ym, 1))} /></Row>
      <Hero label={`Total ${label.toLowerCase()}`} value={money(total)} danger={kind === 'expenses'} />
      {list && list.length ? <Card flush>{list.map((r, i) => <ListItem key={r.id} last={i === list.length - 1} onPress={() => open(r)} left={<Avatar icon={kind === 'expenses' ? 'trending-down' : 'trending-up'} tone={kind === 'expenses' ? 'rose' : 'mint'} size={38} />} title={r.category} sub={`${fmtDate(r.date, true)}${r.note ? ' · ' + r.note : ''}`} trail={<T bold size={14} color={kind === 'expenses' ? C.danger : C.success}>{money(r.amount)}</T>} />)}</Card>
        : list ? <Empty icon="wallet" title="Nothing recorded" text="Tap Add to record an entry." /> : null}
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit ${kind === 'expenses' ? 'expense' : 'income'}` : `New ${kind === 'expenses' ? 'expense' : 'income'}`} scroll>
        <Chips value={cat} onChange={setCat} items={catList.map((c) => [c, c] as [string, string])} />
        <Field label="Category" value={cat} onChangeText={setCat} />
        <Row gap={10}><View style={{ flex: 1 }}><NumField label="Amount" value={amt} onChangeText={setAmt} /></View><DateField label="Date" value={date} onChange={(v) => setDate(v || todayStr())} /></Row>
        <Field label="Note" value={note} onChangeText={setNote} />
        <Row>
          {edit?.id ? <Button block variant="danger" label="Delete" onPress={async () => { if (await confirm('Delete this entry?', { danger: true, okLabel: 'Delete' })) await act(async () => { await repo.remove(edit.id!); setEdit(null); await reload(); }); }} /> : null}
          <Button block label="Save" loading={busy} onPress={() => act(async () => { await repo.save({ id: edit?.id, date, category: cat.trim() || 'Other', amount: Number(amt), note }); setEdit(null); await reload(); }, 'Saved')} />
        </Row>
      </Sheet>
    </Screen>
  );
}
