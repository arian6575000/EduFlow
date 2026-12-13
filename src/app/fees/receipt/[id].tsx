import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../../ctx/AppContext';
import { FeesRepo } from '../../../db';
import { useCan } from '../../../license/LicenseGate';
import { useAction, useLoad } from '../../../lib/hooks';
import { fmtDate, fmtMonth } from '../../../lib/dates';
import { receiptHtml } from '../../../lib/docs';
import { printDoc, sharePdf } from '../../../lib/print';
import { Button, Card, KV, Loading, Muted, Row, Screen, SectionLabel, T } from '../../../ui/kit';
import { C } from '../../../lib/theme';

export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { config, money, confirm } = useApp();
  const can = useCan();
  const { act } = useAction();
  const [r] = useLoad(() => FeesRepo.receipt(Number(id)), [id]);
  if (!r) return <Screen title="Receipt" back><Loading /></Screen>;
  const p = r.payment;
  const html = () => receiptHtml(config, { receiptNo: p.receipt_no, date: p.date, studentName: p.student_name, regNo: p.reg_no, unitLabel: r.unitLabel, method: p.method, reference: p.reference, note: p.note, lines: r.lines.map((l) => ({ title: l.period && /^\d{4}-\d\d$/.test(l.period) ? `${l.title} (${fmtMonth(l.period, true)})` : l.title, amount: l.amount })), amount: p.amount, balanceAfter: r.balanceAfter });
  const voidIt = async () => { if (await confirm(`Void receipt ${p.receipt_no}? The fees will become unpaid again.`, { danger: true, okLabel: 'Void receipt' })) await act(async () => { await FeesRepo.voidPayment(p.id); router.back(); }, 'Receipt voided'); };
  return (
    <Screen title={p.receipt_no} subtitle={fmtDate(p.date)} back>
      <Card style={{ alignItems: 'center', paddingVertical: 22 }}>
        <Muted>Amount received</Muted><T bold size={32} color={C.success}>{money(p.amount)}</T>
        <T bold size={15} style={{ marginTop: 6 }}>{p.student_name}</T><Muted>{p.reg_no}{r.unitLabel ? ' · ' + r.unitLabel : ''}</Muted>
      </Card>
      <SectionLabel>Paid for</SectionLabel>
      <Card>
        {r.lines.map((l, i) => <KV key={i} k={l.title + (l.period && /^\d{4}-\d\d$/.test(l.period) ? ` (${fmtMonth(l.period, true)})` : '')} v={money(l.amount)} />)}
        <KV k="Method" v={p.method + (p.reference ? ` · ${p.reference}` : '')} />
        <KV k="Balance after" v={money(r.balanceAfter)} vColor={r.balanceAfter > 0 ? C.danger : C.success} />
        {p.note ? <KV k="Note" v={p.note} /> : null}
      </Card>
      {can('print.documents') ? <Row><Button block icon="share-outline" label="Share PDF" onPress={() => act(() => sharePdf(html(), `${p.receipt_no}.pdf`))} /><Button block variant="soft" icon="print" label="Print" onPress={() => act(() => printDoc(html()))} /></Row> : null}
      {can('fees.collect') ? <Button style={{ marginTop: 12 }} variant="danger" icon="close-circle" label="Void receipt" onPress={voidIt} /> : null}
    </Screen>
  );
}
