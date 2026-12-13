import React, { useState } from 'react';
import { useApp } from '../ctx/AppContext';
import { ExtrasRepo } from '../db';
import type { AnnouncementRow } from '../db/types';
import { useCan } from '../license/LicenseGate';
import { useAction, useLoad } from '../lib/hooks';
import { fmtDate, todayStr } from '../lib/dates';
import { Avatar, Badge, Button, Card, DateField, Empty, FAB, Field, Muted, Row, Screen, Segmented, Sheet, SwitchRow, T } from '../ui/kit';
import { Locked } from '../ui/Locked';
import { Pressable, Share } from 'react-native';

export default function Announcements() {
  const { terms, confirm, config } = useApp(); const can = useCan(); const { act, busy } = useAction();
  const [list, reload] = useLoad(() => ExtrasRepo.announcements(), []);
  const [edit, setEdit] = useState<Partial<AnnouncementRow> | null>(null);
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [aud, setAud] = useState('all'); const [date, setDate] = useState(todayStr()); const [pin, setPin] = useState(false);
  if (!can('extras.manage')) return <Screen title="Announcements" back><Locked what="Announcements" /></Screen>;
  const open = (a?: AnnouncementRow) => { setTitle(a?.title || ''); setBody(a?.body || ''); setAud(a?.audience || 'all'); setDate(a?.date || todayStr()); setPin(!!a?.pinned); setEdit(a || {}); };
  return (
    <Screen title="Announcements" back onRefresh={reload} padBottom={110} fab={<FAB label="New notice" onPress={() => open()} />}>
      {list && list.length ? list.map((a) => (
        <Card key={a.id} onPress={() => open(a)}>
          <Row style={{ justifyContent: 'space-between' }}><T bold size={16} style={{ flex: 1 }}>{a.title}</T>{a.pinned ? <Badge tone="lavender" label="Pinned" /> : null}</Row>
          {a.body ? <T size={14} color="#55516B" style={{ marginTop: 4 }} numberOfLines={4}>{a.body}</T> : null}
          <Row style={{ marginTop: 8, justifyContent: 'space-between' }}><Muted>{fmtDate(a.date, true)} · {a.audience === 'all' ? 'Everyone' : a.audience === 'students' ? terms.students : 'Staff'}</Muted>
            <Pressable onPress={() => Share.share({ message: `${config.name}\n\n${a.title}\n${a.body}` })}><T size={13} bold color="#6B4EE6">Share</T></Pressable></Row>
        </Card>
      )) : list ? <Empty icon="megaphone" title="No announcements" text="Post notices for students and staff." /> : null}
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit notice' : 'New notice'} scroll>
        <Field label="Title" value={title} onChangeText={setTitle} /><Field label="Message" value={body} onChangeText={setBody} multiline />
        <Segmented value={aud} onChange={setAud} items={[['all', 'Everyone'], ['students', terms.students], ['staff', 'Staff']]} />
        <DateField label="Date" value={date} onChange={setDate} /><SwitchRow label="Pin to top" value={pin} onChange={setPin} last />
        <Row style={{ marginTop: 10 }}>{edit?.id ? <Button block variant="danger" label="Delete" onPress={async () => { if (await confirm('Delete this notice?', { danger: true, okLabel: 'Delete' })) await act(async () => { await ExtrasRepo.deleteAnnouncement(edit.id!); setEdit(null); await reload(); }); }} /> : null}<Button block label="Save" loading={busy} onPress={() => act(async () => { await ExtrasRepo.saveAnnouncement({ id: edit?.id, title, body, audience: aud, date, pinned: pin }); setEdit(null); await reload(); })} /></Row>
      </Sheet>
    </Screen>
  );
}
