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
import { Badge, Button, Card, IconButton, KV, Loading, Muted, Pressy, Row, Screen, SectionLabel, Segmented, T, icon } from '../../ui/kit';
import { Ionicons } from '@expo/vector-icons';
import { PhotoAvatar } from '../../ui/PhotoAvatar';
import FeesTab from '../../screens/student/FeesTab';
import AttendanceTab from '../../screens/student/AttendanceTab';
import ResultsTab from '../../screens/student/ResultsTab';
import HistoryTab from '../../screens/student/HistoryTab';
import { C, shadow, shadowStrong, TONES, Tone } from '../../lib/theme';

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
      <View style={{ alignItems: 'center', paddingTop: 4, paddingBottom: 16 }}>
        <View style={{ borderRadius: 34, padding: 4, backgroundColor: '#fff', ...shadowStrong }}><PhotoAvatar photo={s.photo} name={s.name} size={92} tone="lavender" /></View>
        <T bold size={23} style={{ marginTop: 12, letterSpacing: -0.5 }} center>{s.name}</T>
        <Muted center>{s.reg_no}{unitLabel ? ` · ${unitLabel}` : ' · Not enrolled'}</Muted>
        <Row gap={8} style={{ marginTop: 10 }}>
          <Badge status={s.status} label={s.status.replace('_', ' ')} />
          {config.modules.fees ? ((balance ?? 0) > 0 ? <Badge status="overdue" label={`Due ${money(balance ?? 0)}`} /> : <Badge status="paid" label="Fees clear" />) : null}
        </Row>
      </View>
      <Row style={{ marginBottom: 14 }}>
        {s.guardian_phone || s.phone ? <ActionPill icon="call-outline" label="Call" tone="sky" onPress={() => Linking.openURL(`tel:${s.guardian_phone || s.phone}`)} /> : null}
        {s.guardian_phone || s.phone ? <ActionPill icon="logo-whatsapp" label="WhatsApp" tone="mint" onPress={() => Linking.openURL(`https://wa.me/${waNumber(s.guardian_phone || s.phone)}`)} /> : null}
        {config.modules.fees && can('fees.collect') && (balance ?? 0) > 0 ? <ActionPill icon="cash-outline" label="Collect" tone="lavender" onPress={() => router.push(`/fees/collect?studentId=${sid}` as any)} /> : null}
      </Row>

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

function ActionPill({ icon: ic, label, tone, onPress }: { icon: string; label: string; tone: Tone; onPress: () => void }) {
  const tn = TONES[tone];
  return (
    <Pressy onPress={onPress} scale={0.95} style={[{ flex: 1, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 12, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#F1EDFB' }, shadow]}>
      <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: tn.bg, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon(ic)} size={20} color={tn.fg} /></View>
      <T size={12.5} bold>{label}</T>
    </Pressy>
  );
}
