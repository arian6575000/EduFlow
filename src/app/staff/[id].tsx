import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { StaffRepo } from '../../db';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtDate, fmtMonth, thisMonth } from '../../lib/dates';
import { Avatar, Badge, Button, Card, IconButton, KV, ListItem, Loading, Muted, Row, Screen, SectionLabel, T } from '../../ui/kit';
import { C } from '../../lib/theme';
import { pct } from '../../lib/format';

export default function StaffDetail() {
  const { id } = useLocalSearchParams<{ id: string }>(); const sid = Number(id);
  const { terms, money, confirm } = useApp(); const { act } = useAction();
  const [s] = useLoad(() => StaffRepo.get(sid), [sid]);
  const [hist] = useLoad(() => StaffRepo.salaryHistory(sid), [sid]);
  const [sum] = useLoad(() => StaffRepo.monthlySummary(sid, thisMonth()), [sid]);
  if (!s) return <Screen title="Staff" back><Loading /></Screen>;
  return (
    <Screen title={s.name} subtitle={s.role === 'teacher' ? terms.teacher : s.role} back right={<IconButton icon="create-outline" onPress={() => router.push(`/staff/form?id=${sid}` as any)} />}>
      <Card>
        <Row gap={14}><Avatar name={s.name} size={60} /><View style={{ flex: 1, gap: 4 }}><Badge status={s.status} label={s.status} />{s.phone ? <Muted>{s.phone}</Muted> : null}</View></Row>
        {s.phone ? <Row style={{ marginTop: 12 }}><Button block small variant="soft" icon="call" label="Call" onPress={() => Linking.openURL(`tel:${s.phone}`)} /></Row> : null}
      </Card>
      <Card>
        {s.join_date ? <KV k="Joined" v={fmtDate(s.join_date)} /> : null}<KV k="Monthly salary" v={money(s.salary)} />{s.cnic ? <KV k="CNIC" v={s.cnic} /> : null}{s.address ? <KV k="Address" v={s.address} /> : null}{s.responsibilities ? <KV k="Responsibilities" v={s.responsibilities} /> : null}
        <KV k={`Attendance (${fmtMonth(thisMonth(), true)})`} v={sum && sum.total ? `${pct(sum.percent)} · ${sum.absent} absent` : '—'} />
      </Card>
      <Button icon="cash" label="Pay / edit salary" onPress={() => router.push(`/staff/salary?staffId=${sid}` as any)} />
      <SectionLabel>Salary history</SectionLabel>
      <Card flush>{hist && hist.length ? hist.map((h, i) => <ListItem key={h.id} last={i === hist.length - 1} onPress={() => router.push(`/staff/salary?staffId=${sid}&month=${h.month}` as any)} title={fmtMonth(h.month)} sub={h.paid_date ? `Paid ${fmtDate(h.paid_date, true)}` : 'Not paid yet'} trail={<T bold size={14} color={h.paid_date ? C.success : C.warning}>{money(h.net)}</T>} />) : <Muted style={{ paddingVertical: 14 }} center>No salary records</Muted>}</Card>
      <Button style={{ marginTop: 12 }} variant="danger" icon="trash" label="Delete" onPress={async () => { if (await confirm(`Delete ${s.name}?`, { danger: true, okLabel: 'Delete' })) await act(async () => { await StaffRepo.remove(sid); router.back(); }); }} />
    </Screen>
  );
}
