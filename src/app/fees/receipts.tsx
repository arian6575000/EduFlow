import React, { useState } from 'react';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { FeesRepo } from '../../db';
import { useLoad } from '../../lib/hooks';
import { fmtDate, monthRange, thisMonth, addMonthsYm, fmtMonth } from '../../lib/dates';
import { Avatar, Card, Chips, Empty, ListItem, Screen, SearchBar, T } from '../../ui/kit';
import { C } from '../../lib/theme';

export default function Receipts() {
  const { money } = useApp();
  const [q, setQ] = useState(''); const [ym, setYm] = useState(thisMonth());
  const [from, to] = ym === 'all' ? [undefined, undefined] : monthRange(ym);
  const [list, reload] = useLoad(() => FeesRepo.payments({ from, to, q, limit: 300 }), [ym, q]);
  const months = [0, 1, 2, 3, 4, 5].map((i) => addMonthsYm(thisMonth(), -i));
  const total = (list || []).reduce((a, p) => a + p.amount, 0);
  return (
    <Screen title="Receipts" subtitle={list ? `${list.length} · ${money(total)}` : undefined} back onRefresh={reload}>
      <SearchBar value={q} onChangeText={setQ} placeholder="Search name or receipt no" />
      <Chips value={ym} onChange={setYm} items={[...months.map((m) => [m, fmtMonth(m, true)] as [string, string]), ['all', 'All']]} />
      {list && list.length ? (
        <Card flush>{list.map((p, i) => <ListItem key={p.id} last={i === list.length - 1} onPress={() => router.push(`/fees/receipt/${p.id}` as any)} left={<Avatar icon="receipt" tone="mint" size={38} />} title={p.student_name} sub={`${p.receipt_no} · ${fmtDate(p.date, true)} · ${p.method}`} trail={<T bold size={14} color={C.success}>{money(p.amount)}</T>} />)}</Card>
      ) : list ? <Empty icon="receipt" title="No receipts" text="Payments will appear here." /> : null}
    </Screen>
  );
}
