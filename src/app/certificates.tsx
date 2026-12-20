import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../ctx/AppContext';
import { ExtrasRepo, StudentsRepo } from '../db';
import { useCan } from '../license/LicenseGate';
import { useAction, useLoad } from '../lib/hooks';
import { fmtDate, todayStr } from '../lib/dates';
import { certificateHtml } from '../lib/docs';
import { printDoc, sharePdf } from '../lib/print';
import { Avatar, Button, Card, Chips, DateField, Empty, FAB, Field, ListItem, Option, Row, Screen, SelectField, Sheet } from '../ui/kit';
import { Locked } from '../ui/Locked';
import { CertificatePreview } from '../ui/CertificatePreview';

export default function Certificates() {
  const { studentId } = useLocalSearchParams<{ studentId?: string }>();
  const { config, confirm } = useApp(); const can = useCan(); const { act, busy } = useAction();
  const [list, reload] = useLoad(() => ExtrasRepo.certificates(), []);
  const [students] = useLoad(() => StudentsRepo.list({ status: 'all' }), []);
  const [open, setOpen] = useState(false);
  const [sid, setSid] = useState(studentId || ''); const [kind, setKind] = useState(config.certificateKinds[0] || 'Certificate'); const [title, setTitle] = useState(''); const [date, setDate] = useState(todayStr()); const [note, setNote] = useState('');
  const [view, setView] = useState<any>(null);
  useEffect(() => { if (studentId) setOpen(true); }, [studentId]);
  if (!can('extras.manage')) return <Screen title="Certificates" back><Locked what="Certificates" /></Screen>;
  const opts: Option[] = (students || []).map((s) => ({ value: String(s.id), label: s.name, sub: `${s.reg_no}${s.unit_labels ? ' · ' + s.unit_labels : ''}` }));
  const html = async (c: { id?: number; serial: string; kind: string; title: string; student_id: number; issue_date: string; note: string }) => {
    const s = await StudentsRepo.get(c.student_id); const enr = (await StudentsRepo.enrollments(c.student_id))[0];
    return certificateHtml(config, { serial: c.serial, kind: c.kind, title: c.title, studentName: s?.name || '', regNo: s?.reg_no || '', unitLabel: enr?.unit_label || '', date: c.issue_date, note: c.note });
  };
  const issue = () => act(async () => {
    if (!sid) throw new Error('Choose a student');
    const id = await ExtrasRepo.issueCertificate({ student_id: Number(sid), kind, title, issue_date: date, note });
    setOpen(false); await reload();
    const c = (await ExtrasRepo.certificates()).find((x) => x.id === id);
    if (c && can('print.documents')) await sharePdf(await html(c), `${c.serial}.pdf`);
  }, 'Certificate issued');
  return (
    <Screen title="Certificates" back onRefresh={reload} padBottom={110} fab={<FAB label="Issue" onPress={() => { setTitle(''); setNote(''); setOpen(true); }} />}>
      {list && list.length ? <Card flush>{list.map((c, i) => <ListItem key={c.id} last={i === list.length - 1} onPress={() => setView(c)} left={<Avatar icon="medal" tone="peach" size={40} />} title={c.student_name} sub={`${c.kind} · ${c.serial}`} trail={<Row>{null}</Row>} sub2={fmtDate(c.issue_date, true)} />)}</Card>
        : list ? <Empty icon="medal" title="No certificates" text="Issue completion, merit or leaving certificates." /> : null}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Issue certificate" scroll>
        <SelectField label="Student" value={sid} options={opts} onChange={setSid} searchable required />
        <Chips value={kind} onChange={setKind} items={config.certificateKinds.map((k) => [k, k] as [string, string])} />
        <Field label="Certificate type" value={kind} onChangeText={setKind} />
        <Field label="Statement (optional)" value={title} onChangeText={setTitle} multiline placeholder="e.g. has successfully completed the course of MS Office" />
        <DateField label="Issue date" value={date} onChange={setDate} /><Field label="Note" value={note} onChangeText={setNote} />
        {sid ? (() => { const st = (students || []).find((x) => String(x.id) === sid); return st ? <View style={{ marginBottom: 14 }}><CertificatePreview org={config.name} kind={kind} name={st.name} regNo={st.reg_no} unitLabel={st.unit_labels} statement={title} date={date} /></View> : null; })() : null}
        <Button label={can('print.documents') ? 'Issue & share PDF' : 'Issue'} icon="medal" loading={busy} onPress={issue} />
      </Sheet>
      <Sheet visible={!!view} onClose={() => setView(null)} title={view?.serial}>
        {view ? <>
          <View style={{ marginBottom: 14 }}><CertificatePreview org={config.name} kind={view.kind} name={view.student_name} regNo={view.reg_no} statement={view.title} date={view.issue_date} serial={view.serial} /></View>
          <Row>{can('print.documents') ? <Button block icon="share-outline" label="Share PDF" onPress={() => act(async () => sharePdf(await html(view), `${view.serial}.pdf`))} /> : null}{can('print.documents') ? <Button block variant="soft" icon="print" label="Print" onPress={() => act(async () => printDoc(await html(view)))} /> : null}</Row>
          <Button style={{ marginTop: 10 }} variant="danger" label="Delete record" onPress={async () => { if (await confirm('Delete this certificate record?', { danger: true, okLabel: 'Delete' })) await act(async () => { await ExtrasRepo.deleteCertificate(view.id); setView(null); await reload(); }); }} />
        </> : null}
      </Sheet>
    </Screen>
  );
}
