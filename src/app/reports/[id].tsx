import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, ExamsRepo } from '../../db';
import { REPORTS } from '../../config/modules';
import { buildReport, ReportParams } from '../../services/reportBuilders';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { addMonthsYm, monthRange, thisMonth, todayStr } from '../../lib/dates';
import { TableReport, tableReportHtml, toCsv } from '../../lib/docs';
import { printDoc, shareCsv, sharePdf } from '../../lib/print';
import { Button, Card, Chips, DateField, Muted, Option, Row, Screen, SectionLabel, SelectField, T } from '../../ui/kit';
import { C } from '../../lib/theme';

const NEEDS: Record<string, ('range' | 'month' | 'unit' | 'unitReq' | 'exam' | 'status')[]> = {
  fee_collection: ['range'], dues: ['unit'], attendance_monthly: ['unitReq', 'month'], student_list: ['unit', 'status'], admissions: ['range'], income_expense: ['range'], exam_results: ['exam'], staff_salary: ['month'],
};
export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { config, terms, money } = useApp();
  const can = useCan(); const { act, busy } = useAction();
  const def = REPORTS[id]; const needs = NEEDS[id] || [];
  const [m0, m1] = monthRange(thisMonth());
  const [from, setFrom] = useState(m0); const [to, setTo] = useState(m1); const [ym, setYm] = useState(thisMonth()); const [unit, setUnit] = useState(''); const [exam, setExam] = useState(''); const [status, setStatus] = useState('active');
  const [report, setReport] = useState<TableReport | null>(null);
  const [units] = useLoad(() => AcademicsRepo.listUnits({ activeOnly: true }), []);
  const [exams] = useLoad(() => ExamsRepo.list(), []);
  const unitOpts: Option[] = [...(needs.includes('unit') ? [{ value: '', label: `All ${terms.parents.toLowerCase()}` }] : []), ...(units || []).map((u) => ({ value: String(u.id), label: u.label }))];
  const examOpts: Option[] = (exams || []).map((x) => ({ value: String(x.id), label: x.name, sub: x.unit_label }));
  const params = (): ReportParams => ({ from, to, ym, unitId: unit ? Number(unit) : 0, examId: exam ? Number(exam) : 0, status });
  const run = () => act(async () => { setReport(await buildReport(id, config, params(), money)); });
  const exportCsv = () => act(() => shareCsv(`${id}-${todayStr()}.csv`, toCsv(report!.columns.map((c) => c.label), [...report!.rows, ...(report!.totals ? [report!.totals] : [])])));
  const html = () => tableReportHtml(config, report!);
  if (!def) return <Screen title="Report" back><Muted>Unknown report</Muted></Screen>;
  const months = [0, 1, 2, 3, 4, 5].map((i) => addMonthsYm(thisMonth(), -i));
  return (
    <Screen title={def.label} subtitle={def.description} back>
      <Card>
        {needs.includes('range') ? <Row gap={10}><DateField label="From" value={from} onChange={setFrom} /><DateField label="To" value={to} onChange={setTo} /></Row> : null}
        {needs.includes('month') ? <><T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>Month</T><Chips value={ym} onChange={setYm} items={months.map((m) => [m, m] as [string, string])} /></> : null}
        {needs.includes('unit') || needs.includes('unitReq') ? <SelectField label={terms.parent} value={unit} options={unitOpts} onChange={setUnit} searchable required={needs.includes('unitReq')} /> : null}
        {needs.includes('exam') ? <SelectField label={terms.exam} value={exam} options={examOpts} onChange={setExam} searchable required /> : null}
        {needs.includes('status') ? <Chips value={status} onChange={setStatus} items={[['active', 'Active'], ['inactive', 'Inactive'], ['passed_out', 'Passed out'], ['all', 'All']]} /> : null}
        <Button label="Generate" icon="document-text" onPress={run} loading={busy} />
      </Card>
      {report ? (
        <>
          <SectionLabel>{report.title}{report.subtitle ? ` · ${report.subtitle}` : ''}</SectionLabel>
          {report.summary?.length ? <Card>{report.summary.map(([k, v]) => <Row key={k} style={{ justifyContent: 'space-between' }}><Muted>{k}</Muted><T bold size={13.5}>{v}</T></Row>)}</Card> : null}
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <ScrollView horizontal showsHorizontalScrollIndicator>
              <View>
                <Row gap={0} style={{ backgroundColor: C.primarySoft }}>{report.columns.map((c, i) => <View key={i} style={{ width: i === 0 ? 120 : 110, padding: 10 }}><T bold size={12} color={C.primary} style={{ textAlign: c.right ? 'right' : 'left' }}>{c.label}</T></View>)}</Row>
                {report.rows.slice(0, 80).map((r, ri) => <Row key={ri} gap={0} style={{ borderBottomWidth: 0.5, borderBottomColor: C.line }}>{r.map((v, i) => <View key={i} style={{ width: i === 0 ? 120 : 110, padding: 10 }}><T size={12.5} numberOfLines={2} style={{ textAlign: report.columns[i]?.right ? 'right' : 'left' }}>{String(v)}</T></View>)}</Row>)}
                {report.totals ? <Row gap={0} style={{ backgroundColor: '#FBFAFF' }}>{report.totals.map((v, i) => <View key={i} style={{ width: i === 0 ? 120 : 110, padding: 10 }}><T bold size={12.5} style={{ textAlign: report.columns[i]?.right ? 'right' : 'left' }}>{String(v)}</T></View>)}</Row> : null}
              </View>
            </ScrollView>
            {!report.rows.length ? <Muted center style={{ padding: 16 }}>No records</Muted> : null}
          </Card>
          {report.rows.length > 80 ? <Muted center style={{ marginBottom: 10 }}>Showing 80 of {report.rows.length} rows. Export for the full report.</Muted> : null}
          {can('print.documents') ? <Row><Button block icon="share-outline" label="PDF" onPress={() => act(() => sharePdf(html(), `${id}.pdf`))} /><Button block variant="soft" icon="grid" label="CSV" onPress={exportCsv} /><Button block variant="soft" icon="print" label="Print" onPress={() => act(() => printDoc(html()))} /></Row> : null}
        </>
      ) : null}
    </Screen>
  );
}
