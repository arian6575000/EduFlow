import React, { useState } from 'react';
import { useApp } from '../ctx/AppContext';
import { useCan } from '../license/LicenseGate';
import { exportBackup, pickBackupFile, restoreBackup, isEncryptedBackup, decryptBackup, validateBackup } from '../lib/backup';
import { useAction } from '../lib/hooks';
import { fmtDate } from '../lib/dates';
import { Button, Card, Field, KV, Muted, Row, Screen, SectionLabel, Segmented, Sheet, T } from '../ui/kit';
import { Locked } from '../ui/Locked';
import { C } from '../lib/theme';

export default function Backup() {
  const { config, reloadConfig, t, toast, confirm } = useApp();
  const can = useCan(); const { act, busy } = useAction();
  const [exportSheet, setExportSheet] = useState(false); const [mode, setMode] = useState<'plain' | 'enc'>('enc'); const [pw, setPw] = useState('');
  const [pending, setPending] = useState<any>(null); const [pwAsk, setPwAsk] = useState(false); const [pw2, setPw2] = useState('');
  const [preview, setPreview] = useState<{ payload: any; counts: Record<string, number>; at: string } | null>(null);
  if (!can('backup.export')) return <Screen title="Backup & restore" back><Locked what="Backup" /></Screen>;

  const doExport = () => act(async () => {
    if (mode === 'enc' && pw.length < 4) throw new Error('Use a password of at least 4 characters');
    await exportBackup(mode === 'enc' ? pw : undefined); setExportSheet(false); setPw('');
  }, 'Backup ready');
  const choose = () => act(async () => {
    const j = await pickBackupFile(); if (!j) return;
    if (isEncryptedBackup(j)) { setPending(j); setPw2(''); setPwAsk(true); return; }
    showPreview(j);
  });
  const showPreview = (payload: any) => { const v = validateBackup(payload); if (!v.ok) { toast(v.error, 'error'); return; } setPreview({ payload, counts: v.counts, at: v.exportedAt }); };
  const unlock = () => act(async () => { let p; try { p = JSON.parse(decryptBackup(pending, pw2)); } catch { throw new Error(t('wrongBackupPassword')); } setPwAsk(false); setPending(null); showPreview(p); });
  const restore = async () => {
    if (!preview) return;
    if (!(await confirm('This REPLACES everything on this phone with the backup. Make a backup of the current data first if you may need it.', { danger: true, okLabel: 'Replace all data' }))) return;
    await act(async () => { await restoreBackup(preview.payload); setPreview(null); await reloadConfig(); }, 'Backup restored');
  };
  const c = preview?.counts;
  return (
    <Screen title="Backup & restore" subtitle="Your data lives only on this phone" back>
      <Card><KV k="Last backup" v={config.lastBackupAt ? new Date(config.lastBackupAt).toLocaleString() : 'Never'} vColor={config.lastBackupAt ? undefined : C.danger} />
        <Muted style={{ marginTop: 8 }}>Save the file to Google Drive or WhatsApp yourself regularly. If the phone is lost, the backup is the only copy.</Muted></Card>
      <SectionLabel>Backup</SectionLabel>
      <Button icon="cloud-upload" label="Create backup" onPress={() => setExportSheet(true)} />
      <SectionLabel>Restore</SectionLabel>
      <Button variant="soft" icon="cloud-download" label="Restore from file" onPress={choose} loading={busy} />
      <Muted style={{ marginTop: 8 }}>The file is checked first. Nothing changes unless it is valid, and a failed restore leaves your current data untouched.</Muted>

      <Sheet visible={exportSheet} onClose={() => setExportSheet(false)} title="Create backup">
        <Segmented value={mode} onChange={setMode} items={[['enc', t('encBackup')], ['plain', t('plainBackup')]]} />
        {mode === 'enc' ? <Field label={t('backupPassword')} value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" hint="Remember it: without the password the backup cannot be opened." /> : <Muted style={{ marginBottom: 10 }}>Anyone with the file can read student data.</Muted>}
        <Button label="Create & share" loading={busy} onPress={doExport} />
      </Sheet>
      <Sheet visible={pwAsk} onClose={() => setPwAsk(false)} title={t('enterBackupPassword')}>
        <Field label={t('backupPassword')} value={pw2} onChangeText={setPw2} secureTextEntry autoCapitalize="none" /><Button label="Open" loading={busy} onPress={unlock} />
      </Sheet>
      <Sheet visible={!!preview} onClose={() => setPreview(null)} title="Backup found" scroll>
        {preview && c ? <>
          <Muted style={{ marginBottom: 8 }}>Made on {preview.at ? fmtDate(preview.at.slice(0, 10)) : 'unknown date'}</Muted>
          <KV k="Students" v={String(c.students || 0)} /><KV k="Enrollments" v={String(c.enrollments || 0)} /><KV k="Receipts" v={String(c.payments || 0)} /><KV k="Attendance records" v={String(c.attendance || 0)} /><KV k="Exams" v={String(c.exams || 0)} /><KV k="Staff" v={String(c.staff || 0)} />
          <T size={13} color={C.danger} style={{ marginVertical: 10 }}>Restoring replaces all data currently on this phone.</T>
          <Row><Button block variant="ghost" label="Cancel" onPress={() => setPreview(null)} /><Button block variant="danger" label="Restore" loading={busy} onPress={restore} /></Row>
        </> : null}
      </Sheet>
    </Screen>
  );
}
