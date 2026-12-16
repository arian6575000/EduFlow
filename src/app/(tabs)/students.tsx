import React, { useMemo, useState } from 'react';
import { Linking, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { AcademicsRepo, StudentsRepo } from '../../db';
import { useLoad } from '../../lib/hooks';
import { waNumber } from '../../lib/format';
import { Badge, Button, Card, Chips, Empty, FAB, FadeIn, Option, Row, Screen, SearchBar, SelectField, Skeleton, SwipeRow, T } from '../../ui/kit';
import { PhotoAvatar } from '../../ui/PhotoAvatar';
import { C, space, TONES } from '../../lib/theme';

const TONE_ORDER = ['lavender', 'mint', 'sky', 'rose', 'peach'] as const;

export default function Students() {
  const { terms, money, toast } = useApp();
  const [q, setQ] = useState(''); const [status, setStatus] = useState('active'); const [unit, setUnit] = useState('');
  const [list, reload] = useLoad(() => StudentsRepo.list({ q, status, unitId: unit ? Number(unit) : undefined }), [q, status, unit]);
  const [units] = useLoad(() => AcademicsRepo.listUnits({ activeOnly: true }), []);
  const unitOptions: Option[] = useMemo(() => [{ value: '', label: `All ${terms.parents.toLowerCase()}` }, ...(units || []).map((u) => ({ value: String(u.id), label: u.label, sub: `${u.student_count} ${terms.students.toLowerCase()}` }))], [units, terms]);
  const phoneOf = (s: { guardian_phone: string; phone: string }) => s.guardian_phone || s.phone;
  return (
    <Screen tab title={terms.students} subtitle={list ? `${list.length} shown · swipe a row to call or WhatsApp` : undefined} onRefresh={reload}
      fab={<FAB tab label="Admit" icon="person-add-outline" onPress={() => router.push('/student/form')} />}>
      <SearchBar value={q} onChangeText={setQ} placeholder="Search name, reg no, phone…" />
      <Chips value={status} onChange={setStatus} items={[['active', 'Active'], ['inactive', 'Inactive'], ['passed_out', 'Passed out'], ['left', 'Left'], ['all', 'All']]} />
      {(units || []).length > 1 ? <SelectField value={unit} options={unitOptions} onChange={setUnit} searchable placeholder={`All ${terms.parents.toLowerCase()}`} /> : null}
      {list && list.length ? list.map((s, i) => {
        const tone = TONE_ORDER[s.id % TONE_ORDER.length]; const tn = TONES[tone]; const ph = phoneOf(s);
        return (
          <FadeIn key={s.id} index={i}>
            <SwipeRow onRight={ph ? () => Linking.openURL(`tel:${ph}`) : () => toast('No phone number saved', 'error')} onLeft={ph ? () => Linking.openURL(`https://wa.me/${waNumber(ph)}`) : () => toast('No phone number saved', 'error')}>
              <Card onPress={() => router.push(`/student/${s.id}` as any)} style={{ marginBottom: 10, padding: space.md }}>
                <Row gap={12}>
                  <PhotoAvatar photo={s.photo} name={s.name} size={50} tone={tone} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <T v="bodyStrong" numberOfLines={1}>{s.name}</T>
                    <T v="caption" color={C.faint} numberOfLines={1}>{s.reg_no}{s.unit_labels ? ` · ${s.unit_labels}` : ''}</T>
                  </View>
                  {s.balance > 0 ? <Badge status="overdue" label={money(s.balance)} /> : s.status !== 'active' ? <Badge status={s.status} label={s.status.replace('_', ' ')} /> : <View style={{ backgroundColor: tn.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 11 }}><T v="caption" color={tn.fg}>Paid up</T></View>}
                </Row>
              </Card>
            </SwipeRow>
          </FadeIn>
        );
      }) : list ? (
        <Empty icon="people-outline" title={q ? 'No match' : `No ${terms.students.toLowerCase()} yet`} text={q ? 'Try a different search.' : `Admit your first ${terms.student.toLowerCase()} to get started.`}
          action={!q ? <Button label={`New ${terms.admission.toLowerCase()}`} icon="person-add-outline" onPress={() => router.push('/student/form')} /> : undefined} />
      ) : <Skeleton rows={5} />}
    </Screen>
  );
}
