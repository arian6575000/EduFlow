import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AttendanceRepo, ExamsRepo, StudentsRepo } from '../../db';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { reportCardHtml, ReportCardData } from '../../lib/docs';
import { printDoc, sharePdf } from '../../lib/print';
import { fmtDate } from '../../lib/dates';
import { Button, Card, HeroCard, Loading, ProgressBar, Row, Screen, SectionHeader, T } from '../../ui/kit';
import { Ring } from '../../ui/motion';
import { View } from 'react-native';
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
  const subjectPct = (x: { obtained: number | null; max: number; absent: boolean }) => (x.absent || x.obtained === null ? 0 : Math.round((x.obtained / x.max) * 100));
  const tone = !c.complete ? C.warning : c.passed ? C.success : C.danger;
  return (
    <Screen title="Report card" subtitle={c.examName} back>
      <HeroCard>
        <Row gap={16}>
          <Ring value={c.percent} size={98} stroke={10} color="#FFFFFF" track="rgba(255,255,255,0.25)"><T v="title" color="#fff">{Math.round(c.percent)}%</T></Ring>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="heading" color="#fff" numberOfLines={2}>{c.studentName}</T>
            <T v="caption" color="rgba(255,255,255,0.82)" numberOfLines={2}>{c.regNo} · {c.unitLabel}</T>
            <Row gap={6} wrap style={{ marginTop: 8 }}>
              <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}><T v="caption" color="#fff">Grade {c.grade}</T></View>
              <View style={{ backgroundColor: c.complete ? (c.passed ? 'rgba(125,227,181,0.3)' : 'rgba(255,160,190,0.35)') : 'rgba(255,200,120,0.35)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}><T v="caption" color="#fff">{c.complete ? (c.passed ? 'PASS' : 'FAIL') : 'Incomplete'}</T></View>
            </Row>
          </View>
        </Row>
        <Row gap={10} style={{ marginTop: 16 }}>
          <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 14, padding: 10 }}><T v="bodyStrong" color="#fff">{c.total}/{c.maxTotal}</T><T v="caption" color="rgba(255,255,255,0.82)">Total marks</T></View>
          <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 14, padding: 10 }}><T v="bodyStrong" color="#fff">{c.position ? `${c.position} of ${c.classSize}` : '—'}</T><T v="caption" color="rgba(255,255,255,0.82)">Position</T></View>
          {c.attendancePercent !== null ? <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 14, padding: 10 }}><T v="bodyStrong" color="#fff">{c.attendancePercent}%</T><T v="caption" color="rgba(255,255,255,0.82)">Attendance</T></View> : null}
        </Row>
      </HeroCard>
      <SectionHeader title="Subject-wise result" />
      <Card>
        {c.subjects.map((s, i) => (
          <View key={s.name} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{s.name}</T>
              <T v="bodyStrong" color={s.passed === false ? C.danger : C.ink}>{s.absent ? 'Absent' : s.obtained === null ? '—' : `${s.obtained}`}<T v="caption" color={C.faint}> / {s.max}</T></T>
            </Row>
            <View style={{ marginTop: 6 }}><ProgressBar value={subjectPct(s)} color={s.passed === false ? C.danger : s.passed ? C.success : C.primary} height={6} /></View>
            <T v="caption" color={C.faint} style={{ marginTop: 3 }}>Pass mark {s.pass}{s.passed === null ? '' : s.passed ? ' · Passed' : ' · Failed'}</T>
          </View>
        ))}
      </Card>
      {can('print.documents') ? <Row><Button block icon="share-outline" label="Share PDF" onPress={() => act(() => sharePdf(html(), `${c.studentName}-${c.examName}.pdf`))} /><Button block variant="soft" icon="print" label="Print" onPress={() => act(() => printDoc(html()))} /></Row> : null}
      <View style={{ height: 1, backgroundColor: tone, opacity: 0 }} />
    </Screen>
  );
}
