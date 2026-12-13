import React from 'react';
import { View } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { FinanceRepo } from '../../db';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtMonth, monthRange, thisMonth } from '../../lib/dates';
import { tableReportHtml } from '../../lib/docs';
import { sharePdf } from '../../lib/print';
import { Card, IconButton, KV, Loading, Muted, ProgressBar, Row, Screen, SectionLabel, T } from '../../ui/kit';
import { Locked } from '../../ui/Locked';
import { C } from '../../lib/theme';

export default function Summary() {
  const { config, money } = useApp();
  const can = useCan(); const { act } = useAction();
  const ym = thisMonth(); const [from, to] = monthRange(ym);
  const [months] = useLoad(() => FinanceRepo.months(ym, 6), [ym]);
  const [cats] = useLoad(() => FinanceRepo.expenseByCategory(from, to), [ym]);
  if (!can('finance.reports')) return <Screen title="Summary" back><Locked what="Financial summary" /></Screen>;
  if (!months) return <Screen title="Summary" back><Loading /></Screen>;
  const cur = months[months.length - 1];
  const max = Math.max(1, ...months.map((m) => Math.max(m.income, m.expense)));
  const pdf = () => act(() => sharePdf(tableReportHtml(config, { title: 'Income & expense summary', subtitle: `Last 6 months`, columns: [{ label: 'Month' }, { label: 'Fees', right: true }, { label: 'Other income', right: true }, { label: 'Expenses', right: true }, { label: 'Salaries', right: true }, { label: 'Net', right: true }], rows: months.map((m) => [fmtMonth(m.ym), money(m.fees), money(m.otherIncome), money(m.expenses), money(m.salaries), money(m.net)]), totals: ['Total', money(months.reduce((a, m) => a + m.fees, 0)), money(months.reduce((a, m) => a + m.otherIncome, 0)), money(months.reduce((a, m) => a + m.expenses, 0)), money(months.reduce((a, m) => a + m.salaries, 0)), money(months.reduce((a, m) => a + m.net, 0))] }), 'financial-summary.pdf'));
  return (
    <Screen title="Financial summary" subtitle={fmtMonth(ym)} back right={can('print.documents') ? <IconButton icon="share-outline" onPress={pdf} /> : undefined}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}><View><Muted>Net this month</Muted><T bold size={28} color={cur.net < 0 ? C.danger : C.success}>{money(cur.net)}</T></View></Row>
        <View style={{ marginTop: 8 }}>
          <KV k="Fees collected" v={money(cur.fees)} /><KV k="Other income" v={money(cur.otherIncome)} /><KV k="Expenses" v={money(cur.expenses)} /><KV k="Salaries paid" v={money(cur.salaries)} />
        </View>
      </Card>
      <SectionLabel>Last 6 months</SectionLabel>
      <Card>
        {months.map((m) => (
          <View key={m.ym} style={{ marginBottom: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}><T bold size={13}>{fmtMonth(m.ym, true)}</T><T size={12.5} bold color={m.net < 0 ? C.danger : C.success}>{money(m.net)}</T></Row>
            <View style={{ gap: 4, marginTop: 4 }}><ProgressBar value={(m.income / max) * 100} color={C.success} height={6} /><ProgressBar value={(m.expense / max) * 100} color={C.danger} height={6} /></View>
          </View>
        ))}
        <Row gap={16}><Muted>■ Income</Muted><Muted>■ Expenses (incl. salaries)</Muted></Row>
      </Card>
      {cats && cats.length ? (<><SectionLabel>Expenses by category · {fmtMonth(ym, true)}</SectionLabel><Card>{cats.map((c) => <KV key={c.category} k={c.category} v={money(c.total)} />)}</Card></>) : null}
    </Screen>
  );
}
