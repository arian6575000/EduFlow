import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AttendanceRepo, ExamsRepo, StudentsRepo } from '../../db';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { reportCardHtml, ReportCardData } from '../../lib/docs';
import { printDoc, sharePdf } from '../../lib/print';
import { fmtDate } from '../../lib/dates';
import { Badge, Button, Card, KV, Loading, Row, Screen, SectionLabel, T, Muted } from '../../ui/kit';
import { Locked } from '../../ui/Locked';
import { C } from '../../lib/theme';

export default function ReportCard() {
  const { examId, studentId } = useLocalSearchParams<{ examId: string; studentId: string }>();
  const { config, terms } = useApp();
  const can = useCan();
  const { act } = useAction();
  const [d] = useLoad(async () => {
    const exam = await ExamsRepo.get(Number(examId)); const student = await StudentsRepo.get(Number(studentId));
    if (!exam || !student) return null;
    const res = await ExamsRepo.results(exam.id, config.grading);
    const r = res.results.find((x) => x.studentId === student.id); const st = res.students.find((x) => x.id === student.id);
    if (!r) return null;
    const att = config.modules.attendance ? await AttendanceRepo.studentSummary(student.id, exam.start_date.slice(0, 4) + '-01-01', exam.end_date || exam.start_date, config.attendance) : null;
    const card: ReportCardData = { examName: exam.name, unitLabel: exam.unit_label, studentName: student.name, regNo: student.reg_no, rollNo: st?.roll_no || '', guardian: student.guardian_name, classSize: res.students.length,
      subjects: r.subjects.map((s) => ({ name: s.name, max: s.max, pass: s.pass, obtained: s.obtained, absent: s.absent, passed: s.passed })), total: r.total, maxTotal: r.maxTotal, percent: r.percent, grade: r.grade, remark: r.remark, position: r.position, passed: r.passed, complete: r.complete, attendancePercent: att?.percent ?? null };
    return { card, exam };
  }, [examId, studentId]);
  if (!can('exams.results')) return <Screen title="Report card" back><Locked what="Report cards" /></Screen>;
  if (!d) return <Screen title="Report card" back><Loading /></Screen>;
  const c = d.card; const html = () => reportCardHtml(config, c);
  return (
    <Screen title="Report card" subtitle={c.examName} back>
      <Card>
        <T bold size={18}>{c.studentName}</T><Muted>{c.regNo} · {c.unitLabel}</Muted>
        <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <T bold size={30} color={c.complete ? (c.passed ? C.success : C.danger) : C.warning}>{c.percent}%</T>
          <View2 c={c} />
        </Row>
      </Card>
      <SectionLabel>Subjects</SectionLabel>
      <Card>{c.subjects.map((s) => <KV key={s.name} k={`${s.name} (${s.max})`} v={s.absent ? 'Absent' : s.obtained === null ? '—' : String(s.obtained)} vColor={s.passed === false ? C.danger : undefined} />)}
        <KV k="Total" v={`${c.total} / ${c.maxTotal}`} />{c.position ? <KV k="Position" v={`${c.position} of ${c.classSize}`} /> : null}{c.attendancePercent !== null ? <KV k="Attendance" v={`${c.attendancePercent}%`} /> : null}
      </Card>
      {can('print.documents') ? <Row><Button block icon="share-outline" label="Share PDF" onPress={() => act(() => sharePdf(html(), `${c.studentName}-${c.examName}.pdf`))} /><Button block variant="soft" icon="print" label="Print" onPress={() => act(() => printDoc(html()))} /></Row> : null}
    </Screen>
  );
}
function View2({ c }: { c: ReportCardData }) {
  return <Row gap={8}><Badge tone="lavender" label={`Grade ${c.grade}`} />{c.complete ? <Badge status={c.passed ? 'paid' : 'failed'} label={c.passed ? 'PASS' : 'FAIL'} /> : <Badge status="pending" label="Incomplete" />}</Row>;
}
