import React, { useEffect, useState } from 'react';
import { router } from 'expo-router';
import * as Application from 'expo-application';
import { useApp } from '../../ctx/AppContext';
import { SettingsRepo } from '../../db';
import { useLicense } from '../../license/LicenseGate';
import { biometricAvailable, biometricEnabled, hasPin, removePin, setBiometric, setPin, verifyPin } from '../../lib/lock';
import { usePinPrompt } from '../../ui/PinPrompt';
import { Avatar, Card, Credit, KV, ListItem, Muted, Row, Screen, SectionLabel, SwitchRow, T, Button } from '../../ui/kit';
import { fmtDate } from '../../lib/dates';
import { C } from '../../lib/theme';
import { useAction } from '../../lib/hooks';
import { TEMPLATES } from '../../config/templates';

export default function Settings() {
  const { config, toast, t, confirm, reloadConfig } = useApp();
  const lic = useLicense(); const { act } = useAction();
  const [pinOn, setPinOn] = useState(false); const [bio, setBio] = useState(false); const [bioOk, setBioOk] = useState(false);
  const [pinEl, askPin] = usePinPrompt();
  useEffect(() => { (async () => { setPinOn(await hasPin()); setBio(await biometricEnabled()); setBioOk(await biometricAvailable()); })(); }, []);
  const togglePin = async (v: boolean) => {
    if (v) { const a = await askPin(t('newPin')); if (!a) return; await setPin(a); setPinOn(true); toast(t('pinSet'), 'success'); }
    else { const a = await askPin(t('enterPin')); if (!a) return; if (!(await verifyPin(a))) { toast(t('wrongPin'), 'error'); return; } await removePin(); setPinOn(false); setBio(false); }
  };
  const erase = async () => {
    if (!(await confirm('This permanently deletes ALL students, fees, attendance, exams and settings on this phone. Make a backup first.', { danger: true, okLabel: 'Continue' }))) return;
    if (!(await confirm('Last warning: everything will be erased and you will set the institute up again.', { danger: true, okLabel: 'Erase everything' }))) return;
    await act(async () => { await SettingsRepo.eraseAll(); await removePin(); await reloadConfig(); router.replace('/'); });
  };
  const rows = [
    { icon: 'business', title: 'Institute profile', sub: 'Name, logo, receipt, registration numbers', route: '/settings/profile', tone: 'lavender' as const },
    { icon: 'options', title: 'Business type & modules', sub: `${TEMPLATES[config.templateId].name} · switch modules, terminology`, route: '/settings/business', tone: 'mint' as const },
    { icon: 'create', title: 'Admission form', sub: 'Show, hide and add fields', route: '/settings/fields', tone: 'peach' as const },
    { icon: 'checkmark-done', title: 'Attendance & grading', sub: 'Rules, working days, grade scale', route: '/settings/rules', tone: 'sky' as const },
    { icon: 'apps', title: 'Dashboard', sub: 'Widgets and quick actions', route: '/settings/dashboard', tone: 'rose' as const },
  ];
  return (
    <Screen title="Settings" back>
      <Card flush>{rows.map((r, i) => <ListItem key={r.route} last={i === rows.length - 1} onPress={() => router.push(r.route as any)} left={<Avatar icon={r.icon as any} tone={r.tone} size={40} />} title={r.title} sub={r.sub} trail={<Muted>›</Muted>} />)}</Card>
      <SectionLabel>Security</SectionLabel>
      <Card>
        <SwitchRow label="App PIN" sub="Ask for a 4-digit PIN when the app opens" value={pinOn} onChange={togglePin} last={!pinOn || !bioOk} />
        {pinOn && bioOk ? <SwitchRow label="Fingerprint / face unlock" value={bio} onChange={async (v) => { await setBiometric(v); setBio(v); }} last /> : null}
        <Muted style={{ marginTop: 6 }}>The PIN keeps casual eyes out. Backup files are only protected if you give them a password.</Muted>
      </Card>
      <SectionLabel>License</SectionLabel>
      <Card>
        <KV k="Plan" v={lic?.payload.plan_name || '—'} /><KV k="Licensed to" v={lic?.payload.client_name || '—'} />
        <KV k="Valid until" v={lic?.payload.is_lifetime ? 'Lifetime' : lic?.payload.expiry_date ? fmtDate(lic.payload.expiry_date) : lic?.daysLeft != null ? `${lic.daysLeft} day(s) left` : '—'} />
        <KV k="Version" v={Application.nativeApplicationVersion || '1.0.0'} />
      </Card>
      <SectionLabel>Danger zone</SectionLabel>
      <Card><T bold color={C.danger}>Erase all data</T><Muted style={{ marginVertical: 6 }}>Deletes everything on this phone and starts the setup again.</Muted><Button variant="danger" icon="trash" label="Erase everything" onPress={erase} /></Card>
      {pinEl}
      <Credit />
    </Screen>
  );
}
