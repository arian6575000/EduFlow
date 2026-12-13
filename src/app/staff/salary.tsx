import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { StaffRepo } from '../../db';
import { useAction, useLoad } from '../../lib/hooks';
import { addMonthsYm, fmtDate, fmtMonth, thisMonth, todayStr } from '../../lib/dates';
import { tableReportHtml } from '../../lib/docs';
import { sharePdf } from '../../lib/print';
import { useCan } from '../../license/LicenseGate';
import { Badge, Button, Card, DateField, Empty, Field, IconButton, ListItem, Muted, NumField, Row, Screen, Segmented, Sheet, SwitchRow, T, Avatar } from '../../ui/kit';
import { Locked } from '../../ui/Locked';
import { C } from '../../lib/theme';

export default function Salary() {
  const params = useLocalSearchParams<{ staffId?: string; month?: string }>();
  const { config, money, toast } = useApp(); const can = useCan(); const { act, busy } = useAction();
  const [ym, setYm] = useState(params.month || thisMonth());
  const [sheet, setSheet] = useState<{ staff_id: number; name: string } | null>(null);
  const [rows, reload] = useLoad(() => StaffRepo.salarySheet(ym), [ym]);
  const [base, setBase] = useState(''); const [allow, setAllow] = useState(''); const [ded, setDed] = useState(''); const [paid, setPaid] = useState(false); const [pdate, setPdate] = useState(todayStr()); const [method, setMethod] = useState('cash'); const [note, setNote] = useState('');
  const openFor = async (staff_id: number, name: string) => {
    const [rec, st] = await Promise.all([StaffRepo.salaryRecord(staff_id, ym), StaffRepo.get(staff_id)]);
    setBase(String(rec?.base ?? st?.salary ?? '')); setAllow(rec?.allowance ? String(rec.allowance) : ''); setDed(rec?.deduction ? String(rec.deduction) : ''); setPaid(!!rec?.paid_date); setPdate(rec?.paid_date || todayStr()); setMethod(rec?.method || 'cash'); setNote(rec?.note || ''); setSheet({ staff_id, name });
  };
  useEffect(() => { if (params.staffId) { const id = Number(params.staffId); StaffRepo.get(id).then((s) => s && openFor(id, s.name)); } }, []); // eslint-disable-line
  if (!can('staff.payroll')) return <Screen title="Salary" back><Locked what="Salary" /></Screen>;
  const net = (Number(base) || 0) + (Number(allow) || 0) - (Number(ded) || 0);
  const total = (rows || []).reduce((a, r) => a + (r.net ?? 0), 0);
  const pdf = () => sharePdf(tableReportHtml(config, { title: 'Salary sheet', subtitle: fmtMonth(ym), columns: [{ label: 'Name' }, { label: 'Role' }, { label: 'Base', right: true }, { label: 'Allowance', right: true }, { label: 'Deduction', right: true }, { label: 'Net', right: true }, { label: 'Paid on' }], rows: (rows || []).map((r) => [r.name, r.role, money(r.rec_base ?? r.salary), money(r.allowance ?? 0), money(r.deduction ?? 0), r.net === null ? '—' : money(r.net), r.paid_date ? fmtDate(r.paid_date, true) : 'Unpaid']), totals: ['Total', '', '', '', '', money(total), ''] }), `salary-${ym}.pdf`).catch((e) => toast(String(e.message), 'error'));
  return (
    <Screen title="Salary" subtitle={fmtMonth(ym)} back right={can('print.documents') ? <IconButton icon="share-outline" onPress={pdf} /> : undefined} onRefresh={reload}>
      <Row style={{ marginBottom: 12, justifyContent: 'space-between' }}><IconButton icon="chevron-back" onPress={() => setYm(addMonthsYm(ym, -1))} /><T bold size={16}>{fmtMonth(ym)}</T><IconButton icon="chevron-forward" onPress={() => setYm(addMonthsYm(ym, 1))} /></Row>
      {rows && rows.length ? (
        <Card flush>{rows.map((r, i) => <ListItem key={r.id} last={i === rows.length - 1} onPress={() => openFor(r.id, r.name)} left={<Avatar name={r.name} size={38} />} title={r.name} sub={r.net === null ? `Base ${money(r.salary)}` : `Net ${money(r.net)}`} trail={r.paid_date ? <Badge status="paid" label="Paid" /> : <Badge status="open" label={r.rec_id ? 'Unpaid' : 'Not set'} />} />)}</Card>
      ) : rows ? <Empty icon="id-card" title="No active staff" /> : null}
      <Sheet visible={!!sheet} onClose={() => setSheet(null)} title={sheet ? `${sheet.name} · ${fmtMonth(ym, true)}` : ''} scroll>
        <Row gap={10}><View style={{ flex: 1 }}><NumField label="Base salary" value={base} onChangeText={setBase} /></View><View style={{ flex: 1 }}><NumField label="Allowance" value={allow} onChangeText={setAllow} /></View></Row>
        <NumField label="Deduction (advance, absence…)" value={ded} onChangeText={setDed} />
        <Card style={{ backgroundColor: C.primarySoft, borderColor: C.primarySoft }}><Row style={{ justifyContent: 'space-between' }}><T bold>Net salary</T><T bold size={18}>{money(net)}</T></Row></Card>
        <SwitchRow label="Paid" value={paid} onChange={setPaid} />
        {paid ? <><DateField label="Paid on" value={pdate} onChange={setPdate} /><Segmented value={method} onChange={setMethod} items={[['cash', 'Cash'], ['bank', 'Bank'], ['online', 'Online']]} /></> : null}
        <Field label="Note" value={note} onChangeText={setNote} />
        <Button label="Save" loading={busy} onPress={() => act(async () => { await StaffRepo.saveSalary({ staff_id: sheet!.staff_id, month: ym, base: Number(base) || 0, allowance: Number(allow) || 0, deduction: Number(ded) || 0, paid_date: paid ? pdate : '', method, note }); setSheet(null); await reload(); }, 'Saved')} />
      </Sheet>
      <Muted center style={{ marginTop: 8 }}>Total this month: {money(total)}</Muted>
    </Screen>
  );
}
