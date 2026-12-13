import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { StudentsRepo, SettingsRepo } from '../../db';
import { fmtDate } from '../../lib/dates';
import { useAction, useLoad } from '../../lib/hooks';
import { waNumber } from '../../lib/format';
import { idCardHtml } from '../../lib/docs';
import { sharePdf } from '../../lib/print';
import { photoIO } from '../../lib/photos';
import { useCan } from '../../license/LicenseGate';
import { Badge, Button, Card, IconButton, KV, Loading, Muted, Row, Screen, SectionLabel, Segmented, T } from '../../ui/kit';
import { PhotoAvatar } from '../../ui/PhotoAvatar';
import FeesTab from '../../screens/student/FeesTab';
import AttendanceTab from '../../screens/student/AttendanceTab';
import ResultsTab from '../../screens/student/ResultsTab';
import HistoryTab from '../../screens/student/HistoryTab';
import { C } from '../../lib/theme';

type Tab = 'info' | 'fees' | 'att' | 'results' | 'history';
export default function StudentProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sid = Number(id);
  const { config, terms, money, confirm, session } = useApp();
  const can = useCan();
  const { act } = useAction();
  const [tab, setTab] = useState<Tab>('info');
  const [s, reload] = useLoad(() => StudentsRepo.get(sid), [sid]);
  const [units, reloadUnits] = useLoad(() => StudentsRepo.enrollments(sid), [sid]);
  const [balance, reloadBal] = useLoad(async () => (await StudentsRepo.list({ q: '', status: 'all' })).find((x) => x.id === sid)?.balance ?? 0, [sid]);
  const refresh = () => { reload(); reloadUnits(); reloadBal(); };
  if (!s) return <Screen title="Student" back><Loading /></Screen>;

  const extra = StudentsRepo.extra(s);
  const activeEnr = (units || []).filter((e) => e.status === 'active');
  const unitLabel = activeEnr.map((e) => e.unit_label).join(', ');
  const tabs: [Tab, string][] = [['info', 'Info']];
  if (config.modules.fees) tabs.push(['fees', 'Fees']);
  if (config.modules.attendance) tabs.push(['att', 'Attend.']);
  if (config.modules.exams) tabs.push(['results', 'Results']);
  tabs.push(['history', 'History']);

  const idCard = () => act(async () => {
    const photo = s.photo ? (await photoIO.toDataUrl(s.photo)) || undefined : undefined;
    await sharePdf(idCardHtml(config, { name: s.name, regNo: s.reg_no, unitLabel, guardian: s.guardian_name, phone: s.guardian_phone || s.phone, photoDataUrl: photo, session: session?.name }), `${s.reg_no}-id-card.pdf`);
  });
  const setStatus = async (st: 'active' | 'inactive' | 'passed_out' | 'left', msg: string) => { if (await confirm(msg, { danger: st === 'left' })) await act(async () => { await StudentsRepo.setStatus(sid, st); refresh(); }); };
  const remove = async () => { if (await confirm(`Delete ${s.name} permanently with all fees and attendance?`, { danger: true, okLabel: 'Delete' })) await act(async () => { await StudentsRepo.remove(sid); router.back(); }); };
  const fields = config.admissionFields.filter((f) => f.enabled && f.key !== 'name');

  return (
    <Screen title={s.name} subtitle={s.reg_no} back right={<IconButton icon="create-outline" onPress={() => router.push(`/student/form?id=${sid}` as any)} />}>
      <Card>
        <Row gap={14}>
          <PhotoAvatar photo={s.photo} name={s.name} size={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <Badge status={s.status} label={s.status.replace('_', ' ')} />
            <Muted numberOfLines={2}>{unitLabel || 'Not enrolled'}</Muted>
            {config.modules.fees && (balance ?? 0) > 0 ? <T bold size={13.5} color={C.danger}>Due {money(balance ?? 0)}</T> : null}
          </View>
        </Row>
        <Row style={{ marginTop: 14 }}>
          {s.guardian_phone || s.phone ? <Button block small variant="soft" icon="call" label="Call" onPress={() => Linking.openURL(`tel:${s.guardian_phone || s.phone}`)} /> : null}
          {s.guardian_phone || s.phone ? <Button block small variant="soft" icon="logo-whatsapp" label="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${waNumber(s.guardian_phone || s.phone)}`)} /> : null}
        </Row>
      </Card>

      <Segmented value={tab} onChange={setTab} items={tabs} />

      {tab === 'info' ? (
        <>
          <Card>
            <KV k={terms.admission + ' date'} v={fmtDate(s.admission_date)} />
            {fields.map((f) => {
              const raw = f.core ? String((s as any)[f.key] ?? '') : String(extra[f.key] ?? '');
              if (!raw) return null;
              return <KV key={f.key} k={f.label} v={f.type === 'date' ? fmtDate(raw) : f.type === 'switch' ? 'Yes' : raw} />;
            })}
            {s.notes ? <KV k="Notes" v={s.notes} /> : null}
          </Card>
          <SectionLabel>Actions</SectionLabel>
          <Card>
            <Row wrap>
              {can('print.documents') ? <Button small variant="soft" icon="card" label="ID card" onPress={idCard} /> : null}
              {config.modules.certificates && can('extras.manage') ? <Button small variant="soft" icon="medal" label="Certificate" onPress={() => router.push(`/certificates?studentId=${sid}` as any)} /> : null}
            </Row>
            <View style={{ height: 10 }} />
            <Row wrap>
              {s.status === 'active' ? <Button small variant="ghost" label="Mark inactive" onPress={() => setStatus('inactive', 'Mark as inactive? Active enrollments will end.')} /> : <Button small variant="soft" label="Reactivate" onPress={() => setStatus('active', 'Make this student active again?')} />}
              {s.status === 'active' ? <Button small variant="ghost" label="Passed out" onPress={() => setStatus('passed_out', 'Mark as passed out / graduated?')} /> : null}
              {s.status === 'active' ? <Button small variant="ghost" label="Left" onPress={() => setStatus('left', 'Mark as left the institute?')} /> : null}
              <Button small variant="danger" icon="trash" label="Delete" onPress={remove} />
            </Row>
          </Card>
        </>
      ) : null}
      {tab === 'fees' ? <FeesTab studentId={sid} onChanged={refresh} /> : null}
      {tab === 'att' ? <AttendanceTab studentId={sid} /> : null}
      {tab === 'results' ? <ResultsTab studentId={sid} /> : null}
      {tab === 'history' ? <HistoryTab studentId={sid} active={s.status === 'active'} onChanged={refresh} /> : null}
    </Screen>
  );
}
