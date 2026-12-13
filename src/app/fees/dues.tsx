import React, { useState } from 'react';
import { Linking } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, FeesRepo } from '../../db';
import { useCan } from '../../license/LicenseGate';
import { useLoad } from '../../lib/hooks';
import { fmtDate, todayStr } from '../../lib/dates';
import { waNumber } from '../../lib/format';
import { tableReportHtml } from '../../lib/docs';
import { sharePdf } from '../../lib/print';
import { Avatar, Card, Empty, IconButton, ListItem, Muted, Option, Row, Screen, SearchBar, SelectField, T } from '../../ui/kit';
import { C } from '../../lib/theme';

export default function Dues() {
  const { config, terms, money, toast } = useApp();
  const can = useCan();
  const [q, setQ] = useState(''); const [unit, setUnit] = useState('');
  const today = todayStr();
  const [list, reload] = useLoad(() => FeesRepo.dues({ today, q, unitId: unit ? Number(unit) : undefined }), [q, unit]);
  const [units] = useLoad(() => AcademicsRepo.listUnits({ activeOnly: true }), []);
  const opts: Option[] = [{ value: '', label: `All ${terms.parents.toLowerCase()}` }, ...(units || []).map((u) => ({ value: String(u.id), label: u.label }))];
  const total = (list || []).reduce((a, d) => a + d.due, 0);
  const remind = (d: { name: string; due: number; guardian_phone: string; phone: string }) => {
    const num = waNumber(d.guardian_phone || d.phone); if (!num) { toast('No phone number saved', 'error'); return; }
    const text = `Assalam o Alaikum. Fee reminder from ${config.name}: ${d.name} has ${money(d.due)} pending. Please clear the dues. Thank you.`;
    Linking.openURL(`https://wa.me/${num}?text=${encodeURIComponent(text)}`);
  };
  const pdf = () => sharePdf(tableReportHtml(config, { title: 'Outstanding dues', subtitle: fmtDate(today), columns: [{ label: terms.student }, { label: 'Reg no' }, { label: terms.parent }, { label: 'Overdue', right: true }, { label: 'Total due', right: true }], rows: (list || []).map((d) => [d.name, d.reg_no, d.unit_labels || '', money(d.overdue), money(d.due)]), totals: ['Total', '', '', '', money(total)] }), 'dues.pdf').catch((e) => toast(String(e.message), 'error'));
  return (
    <Screen title="Pending dues" subtitle={list ? `${list.length} ${terms.students.toLowerCase()} · ${money(total)}` : undefined} back onRefresh={reload} right={can('print.documents') ? <IconButton icon="share-outline" onPress={pdf} /> : undefined}>
      <SearchBar value={q} onChangeText={setQ} placeholder="Search name or reg no" />
      {(units || []).length > 1 ? <SelectField value={unit} options={opts} onChange={setUnit} searchable /> : null}
      {list && list.length ? (
        <Card flush>
          {list.map((d, i) => (
            <ListItem key={d.student_id} last={i === list.length - 1} onPress={() => router.push(`/fees/collect?studentId=${d.student_id}` as any)} left={<Avatar name={d.name} tone="rose" size={40} />} title={d.name}
              sub={`${d.reg_no}${d.unit_labels ? ' · ' + d.unit_labels : ''}`} sub2={d.overdue > 0 ? <T size={12} bold color={C.danger}>{money(d.overdue)} overdue since {fmtDate(d.oldest, true)}</T> : <Muted>Not yet due</Muted>}
              trail={<Row gap={6}><T bold size={14.5} color={C.danger}>{money(d.due)}</T>{(d.guardian_phone || d.phone) ? <IconButton icon="logo-whatsapp" color={C.success} size={18} onPress={() => remind(d)} style={{ width: 34, height: 34 }} /> : null}</Row>} />
          ))}
        </Card>
      ) : list ? <Empty icon="checkmark-circle" title="No pending dues" text="Everyone is paid up." /> : null}
    </Screen>
  );
}
