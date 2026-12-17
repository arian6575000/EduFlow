import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { FeesRepo, FinanceRepo } from '../../db';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtMonth, thisMonth, todayStr } from '../../lib/dates';
import { Avatar, Button, Card, Grid, Hero, ListItem, ProgressBar, Row, Screen, SectionLabel, StatCard, T, Muted } from '../../ui/kit';
import { C } from '../../lib/theme';

export default function Finance() {
  const { config, money, toast } = useApp();
  const can = useCan();
  const { act, busy } = useAction();
  const ym = thisMonth();
  const [fees, reload] = useLoad(() => FeesRepo.totals(ym, todayStr()), [ym]);
  const [fin, reloadF] = useLoad(() => FinanceRepo.month(ym), [ym]);
  const reloadAll = async () => { await reload(); await reloadF(); };
  const hasFees = config.modules.fees, hasFin = config.modules.finance;
  const p = fees && fees.billed > 0 ? Math.min(100, Math.round((fees.collected / fees.billed) * 100)) : 0;

  const nav = (icon: string, title: string, sub: string, route: string, tone: 'lavender' | 'mint' | 'peach' | 'sky' | 'rose', last = false) => (
    <ListItem last={last} onPress={() => router.push(route as any)} left={<Avatar icon={icon as any} tone={tone} size={40} />} title={title} sub={sub} trail={<Muted>›</Muted>} />
  );
  return (
    <Screen tab title="Finance" subtitle={fmtMonth(ym)} onRefresh={reloadAll}>
      {hasFees && fees ? (
        <>
          <Hero label="Collected this month" value={money(fees.collected)} hint={fees.billed > 0 ? `${p}% of ${money(fees.billed)} billed` : 'No fees billed this month yet'} />
          {fees.billed > 0 ? <View style={{ marginBottom: 12 }}><ProgressBar value={p} /></View> : null}
          <Grid>
            <StatCard icon="alert-circle" tone="rose" value={money(fees.duesTotal)} label={`Pending · ${fees.duesStudents} ${config.terms.students.toLowerCase()}`} onPress={() => router.push('/fees/dues')} />
            <StatCard icon="time" tone="peach" value={money(fees.overdue)} label="Overdue" onPress={() => router.push('/fees/dues')} />
          </Grid>
          <Row style={{ marginBottom: 12 }}>
            {can('fees.collect') ? <Button block icon="cash" label="Collect fee" onPress={() => router.push('/fees/collect')} /> : null}
            <Button block variant="soft" icon="receipt" label="Receipts" onPress={() => router.push('/fees/receipts')} />
          </Row>
        </>
      ) : null}
      {hasFin && fin ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}><Figure label="Income" v={money(fin.income)} color={C.success} /><Figure label="Expenses" v={money(fin.expense)} color={C.danger} /><Figure label="Net" v={money(fin.net)} color={fin.net < 0 ? C.danger : C.ink} /></Row>
        </Card>
      ) : null}
      <SectionLabel>Manage</SectionLabel>
      <Card flush>
        {hasFees && nav('alert-circle', 'Pending dues', 'Who owes what, send reminders', '/fees/dues', 'rose')}
        {hasFees && nav('receipt', 'Receipts', 'Payment history, reprint, void', '/fees/receipts', 'mint')}
        {hasFees && can('fees.plans') && nav('layers', 'Fee plans', 'Admission, monthly, course and installment fees', '/fees/plans', 'lavender')}
        {hasFin && can('finance.reports') && nav('trending-down', 'Expenses', 'Rent, utilities, supplies…', '/finance/expenses', 'peach')}
        {hasFin && can('finance.reports') && nav('trending-up', 'Other income', 'Donations and other receipts', '/finance/income', 'sky')}
        {hasFin && can('finance.reports') && nav('stats-chart', 'Financial summary', 'Month by month income and expenses', '/finance/summary', 'lavender', true)}
      </Card>
      {hasFees && can('fees.plans') ? (
        <Card>
          <T bold>Generate monthly fees</T>
          <Muted style={{ marginVertical: 6 }}>Creates this month's recurring fees for every active enrollment. Safe to run again, nothing is duplicated.</Muted>
          <Button variant="soft" icon="flash" label={`Generate for ${fmtMonth(ym)}`} loading={busy} onPress={async () => { const r = await act(async () => { const x = await FeesRepo.generateMonthly(ym); await reloadAll(); return x; }); if (r) toast(r.created ? `${r.created} fees created for ${r.students} ${config.terms.students.toLowerCase()}` : 'Already up to date', 'success'); }} />
        </Card>
      ) : null}
    </Screen>
  );
}
function Figure({ label, v, color }: { label: string; v: string; color: string }) {
  return <View style={{ flex: 1, alignItems: 'center' }}><T bold size={16} color={color}>{v}</T><Muted>{label}</Muted></View>;
}
