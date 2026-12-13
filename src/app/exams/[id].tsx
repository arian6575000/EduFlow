import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, ExamsRepo } from '../../db';
import { validateMark } from '../../services/exams';
import { useCan } from '../../license/LicenseGate';
import { useAction, useLoad } from '../../lib/hooks';
import { fmtDate } from '../../lib/dates';
import { tableReportHtml } from '../../lib/docs';
import { sharePdf } from '../../lib/print';
import { Badge, Button, Card, CheckRow, DateField, Empty, IconButton, ListItem, Loading, Muted, NumField, Option, Row, Screen, SectionLabel, Segmented, SelectField, Sheet, SwitchRow, T } from '../../ui/kit';
import { Locked } from '../../ui/Locked';
import { C } from '../../lib/theme';

type Tab = 'marks' | 'results' | 'setup';
export default function ExamDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eid = Number(id);
  const { config, terms, confirm, toast } = useApp();
  const can = useCan();
  const { act, busy } = useAction();
  const [tab, setTab] = useState<Tab>('marks');
  const [exam] = useLoad(() => ExamsRepo.get(eid), [eid]);
  const [res, reloadRes] = useLoad(() => ExamsRepo.results(eid, config.grading), [eid, config.grading]);
  const [allSubjects] = useLoad(() => AcademicsRepo.listSubjects(), []);
  const [subSheet, setSubSheet] = useState(false);
  const [rows, setRows] = useState<Record<number, { on: boolean; max: string; pass: string; date: string }>>({});
  const [curSub, setCurSub] = useState('');
  const [vals, setVals] = useState<Record<number, string>>({}); const [absent, setAbsent] = useState<Record<number, boolean>>({}); const [errs, setErrs] = useState<Record<number, string>>({});
  const [dirty, setDirty] = useState(false);

  const subs = res?.subjects || [];
  useEffect(() => { if (!curSub && subs.length) setCurSub(String(subs[0].id)); if (curSub && !subs.find((s) => String(s.id) === curSub)) setCurSub(subs[0] ? String(subs[0].id) : ''); }, [subs, curSub]);
  const cur = subs.find((s) => String(s.id) === curSub);
  useEffect(() => {
    (async () => {
      if (!cur) { setVals({}); setAbsent({}); return; }
      const m = await ExamsRepo.marksFor(cur.id); const v: Record<number, string> = {}; const a: Record<number, boolean> = {};
      m.forEach((x, sid) => { if (x.absent) a[sid] = true; else if (x.obtained !== null) v[sid] = String(x.obtained); });
      setVals(v); setAbsent(a); setErrs({}); setDirty(false);
    })();
  }, [cur?.id]);

  if (!can('exams.results')) return <Screen title="Exam" back><Locked what="Examinations" /></Screen>;
  if (!exam || !res) return <Screen title="Exam" back><Loading /></Screen>;

  const openSetup = () => {
    const r: Record<number, { on: boolean; max: string; pass: string; date: string }> = {};
    for (const s of allSubjects || []) { const ex = subs.find((x) => x.subject_id === s.id); r[s.id] = { on: !!ex, max: String(ex?.max_marks ?? 100), pass: String(ex?.pass_marks ?? Math.round(((ex?.max_marks ?? 100) * config.grading.passPercent) / 100)), date: ex?.exam_date || '' }; }
    setRows(r); setSubSheet(true);
  };
  const saveSetup = () => act(async () => {
    const chosen = Object.entries(rows).filter(([, v]) => v.on).map(([k, v]) => ({ subject_id: Number(k), max_marks: Number(v.max), pass_marks: Number(v.pass), exam_date: v.date }));
    if (!chosen.length) throw new Error('Choose at least one subject');
    const removed = subs.filter((s) => !chosen.find((c) => c.subject_id === s.subject_id));
    if (removed.length && !(await confirm(`Removing ${removed.map((r) => r.name).join(', ')} deletes the marks entered for it.`, { danger: true, okLabel: 'Remove' }))) return;
    await ExamsRepo.setSubjects(eid, chosen); setSubSheet(false); await reloadRes();
  }, 'Subjects saved');

  const saveMarks = () => act(async () => {
    if (!cur) return;
    const e: Record<number, string> = {}; const entries: { student_id: number; obtained: number | null; absent: boolean }[] = [];
    for (const s of res.students) {
      if (absent[s.id]) { entries.push({ student_id: s.id, obtained: null, absent: true }); continue; }
      const v = validateMark(vals[s.id] || '', cur.max_marks);
      if (!v.ok) { e[s.id] = v.error; continue; }
      entries.push({ student_id: s.id, obtained: v.value, absent: false });
    }
    setErrs(e);
    if (Object.keys(e).length) throw new Error('Fix the highlighted marks');
    await ExamsRepo.saveMarks(cur.id, entries); setDirty(false); await reloadRes();
  }, 'Marks saved');

  const stuById = new Map(res.students.map((s) => [s.id, s]));
  const ranked = [...res.results].sort((a, b) => (a.position ?? 9999) - (b.position ?? 9999) || (stuById.get(a.studentId)?.name || '').localeCompare(stuById.get(b.studentId)?.name || ''));
  const done = res.results.filter((r) => r.complete).length;
  const passed = res.results.filter((r) => r.passed).length;
  const pdf = () => act(() => sharePdf(tableReportHtml(config, { title: `${exam.name} · Result sheet`, subtitle: exam.unit_label, columns: [{ label: '#', right: true }, { label: terms.student }, ...subs.map((s) => ({ label: `${s.name} (${s.max_marks})`, right: true })), { label: 'Total', right: true }, { label: '%', right: true }, { label: 'Grade' }, { label: 'Result' }],
    rows: ranked.map((r) => [r.position ?? '', stuById.get(r.studentId)?.name || '', ...r.subjects.map((x) => (x.absent ? 'Abs' : x.obtained ?? '—')), `${r.total}/${r.maxTotal}`, r.percent, r.grade, r.complete ? (r.passed ? 'Pass' : 'Fail') : 'Incomplete']), summary: [['Students', String(res.students.length)], ['Passed', String(passed)], ['Date', fmtDate(exam.start_date)]] }), `${exam.name}-results.pdf`));

  return (
    <Screen title={exam.name} subtitle={`${exam.unit_label} · ${fmtDate(exam.start_date, true)}`} back padBottom={130}
      right={<Row gap={6}>{can('print.documents') && subs.length ? <IconButton icon="share-outline" onPress={pdf} /> : null}<IconButton icon="trash-outline" color={C.danger} onPress={async () => { if (await confirm('Delete this exam with all its marks?', { danger: true, okLabel: 'Delete' })) await act(async () => { await ExamsRepo.remove(eid); router.back(); }); }} /></Row>}>
      <Segmented value={tab} onChange={setTab} items={[['marks', 'Marks'], ['results', 'Results'], ['setup', 'Subjects']]} />

      {tab === 'setup' ? (
        <>
          <Card flush>{subs.length ? subs.map((s, i) => <ListItem key={s.id} last={i === subs.length - 1} title={s.name} sub={`Max ${s.max_marks} · pass ${s.pass_marks}${s.exam_date ? ' · ' + fmtDate(s.exam_date, true) : ''}`} />) : <Muted style={{ padding: 16 }} center>No subjects yet</Muted>}</Card>
          <Button icon="create" label="Choose subjects & marks" onPress={openSetup} />
          {!(allSubjects || []).length ? <Muted style={{ marginTop: 10 }} center>Add subjects first in Academics → Subjects.</Muted> : null}
        </>
      ) : null}

      {tab === 'marks' ? (
        !subs.length ? <Empty icon="book" title="Add subjects first" text="Choose the subjects and their maximum marks." action={<Button label="Choose subjects" onPress={() => { setTab('setup'); openSetup(); }} />} /> :
        !res.students.length ? <Empty icon="people" title={`No ${terms.students.toLowerCase()}`} text="Nobody is enrolled in this class / batch." /> : (
          <>
            <SelectField value={curSub} options={subs.map((s) => ({ value: String(s.id), label: s.name, sub: `Max ${s.max_marks} · pass ${s.pass_marks}` }))} onChange={(v) => { if (dirty) toast('Unsaved marks were discarded'); setCurSub(v); }} />
            <Card flush>
              {res.students.map((s, i) => (
                <View key={s.id} style={{ paddingVertical: 8, borderBottomWidth: i === res.students.length - 1 ? 0 : 0.5, borderBottomColor: C.line }}>
                  <Row gap={10}>
                    <View style={{ flex: 1 }}><T bold size={14.5} numberOfLines={1}>{s.name}</T><Muted>{s.roll_no ? `${terms.roll} ${s.roll_no} · ` : ''}{s.reg_no}</Muted></View>
                    <Pressable onPress={() => { setAbsent((a) => ({ ...a, [s.id]: !a[s.id] })); setDirty(true); }} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: absent[s.id] ? C.danger : C.dangerSoft }}><T size={12} bold color={absent[s.id] ? '#fff' : C.danger}>Absent</T></Pressable>
                    <TextInput value={absent[s.id] ? '' : vals[s.id] ?? ''} editable={!absent[s.id]} onChangeText={(v) => { setVals((p) => ({ ...p, [s.id]: v })); setDirty(true); }} keyboardType="decimal-pad" placeholder={`/${cur?.max_marks}`} placeholderTextColor="#B2AFC4"
                      style={{ width: 82, textAlign: 'center', fontSize: 16, fontWeight: '700', paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: errs[s.id] ? C.danger : '#E4E0F2', backgroundColor: absent[s.id] ? '#F3F1F9' : '#fff', color: C.ink }} />
                  </Row>
                  {errs[s.id] ? <T size={12} color={C.danger} style={{ textAlign: 'right', marginTop: 2 }}>{errs[s.id]}</T> : null}
                </View>
              ))}
            </Card>
            <Button label={dirty ? 'Save marks' : 'Saved'} icon="checkmark" onPress={saveMarks} loading={busy} disabled={!dirty} />
          </>
        )
      ) : null}

      {tab === 'results' ? (
        !subs.length ? <Empty icon="ribbon" title="No results yet" /> : (
          <>
            <Card><Row style={{ justifyContent: 'space-around' }}>
              <View style={{ alignItems: 'center' }}><T bold size={20}>{res.students.length}</T><Muted>{terms.students}</Muted></View>
              <View style={{ alignItems: 'center' }}><T bold size={20} color={C.success}>{passed}</T><Muted>Passed</Muted></View>
              <View style={{ alignItems: 'center' }}><T bold size={20} color={C.danger}>{done - passed}</T><Muted>Failed</Muted></View>
              <View style={{ alignItems: 'center' }}><T bold size={20} color={C.warning}>{res.students.length - done}</T><Muted>Incomplete</Muted></View>
            </Row></Card>
            <Card flush>
              {ranked.map((r, i) => { const s = stuById.get(r.studentId)!; return (
                <ListItem key={r.studentId} last={i === ranked.length - 1} onPress={() => router.push(`/exams/report?examId=${eid}&studentId=${r.studentId}` as any)}
                  left={<View style={{ width: 30, alignItems: 'center' }}><T bold size={15} color={C.primary}>{r.position ?? '–'}</T></View>} title={s.name} sub={`${r.total}/${r.maxTotal}${r.failedSubjects.length ? ' · failed ' + r.failedSubjects.join(', ') : ''}`}
                  trail={<View style={{ alignItems: 'flex-end', gap: 3 }}><T bold size={14}>{r.percent}% · {r.grade}</T>{r.complete ? <Badge status={r.passed ? 'paid' : 'failed'} label={r.passed ? 'Pass' : 'Fail'} /> : <Badge status="pending" label="Incomplete" />}</View>} />
              ); })}
            </Card>
          </>
        )
      ) : null}

      <Sheet visible={subSheet} onClose={() => setSubSheet(false)} title="Subjects & marks" scroll>
        {(allSubjects || []).filter((s) => s.active || rows[s.id]?.on).map((s) => {
          const r = rows[s.id]; if (!r) return null;
          return (
            <View key={s.id} style={{ borderBottomWidth: 0.5, borderBottomColor: C.line, paddingBottom: 6, marginBottom: 6 }}>
              <CheckRow label={s.name} value={r.on} onChange={(v) => setRows((p) => ({ ...p, [s.id]: { ...p[s.id], on: v } }))} />
              {r.on ? <Row gap={8}><View style={{ flex: 1 }}><NumField label="Max" value={r.max} onChangeText={(v) => setRows((p) => ({ ...p, [s.id]: { ...p[s.id], max: v } }))} /></View><View style={{ flex: 1 }}><NumField label="Pass" value={r.pass} onChangeText={(v) => setRows((p) => ({ ...p, [s.id]: { ...p[s.id], pass: v } }))} /></View><DateField label="Date" value={r.date} onChange={(v) => setRows((p) => ({ ...p, [s.id]: { ...p[s.id], date: v } }))} clearable /></Row> : null}
            </View>
          );
        })}
        <Button label="Save subjects" loading={busy} onPress={saveSetup} />
      </Sheet>
    </Screen>
  );
}
