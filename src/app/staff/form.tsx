import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { StaffRepo } from '../../db';
import { useAction } from '../../lib/hooks';
import { todayStr } from '../../lib/dates';
import { Button, Card, DateField, Field, NumField, Row, Screen, Segmented, SwitchRow } from '../../ui/kit';

export default function StaffForm() {
  const { id } = useLocalSearchParams<{ id?: string }>(); const eid = id ? Number(id) : 0;
  const { terms } = useApp(); const { act, busy } = useAction();
  const [f, setF] = useState({ name: '', role: 'teacher', phone: '', cnic: '', address: '', join_date: todayStr(), salary: '', responsibilities: '', status: 'active' });
  useEffect(() => { if (eid) StaffRepo.get(eid).then((s) => s && setF({ name: s.name, role: s.role, phone: s.phone, cnic: s.cnic, address: s.address, join_date: s.join_date, salary: s.salary ? String(s.salary) : '', responsibilities: s.responsibilities, status: s.status })); }, [eid]);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Screen title={eid ? 'Edit staff' : 'New staff'} back padBottom={100}>
      <Card>
        <Field label="Full name" required value={f.name} onChangeText={set('name')} />
        <Segmented value={f.role} onChange={set('role')} items={[['teacher', terms.teacher], ['admin', 'Admin'], ['accountant', 'Accounts'], ['support', 'Support']]} />
        <Field label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <Field label="CNIC" value={f.cnic} onChangeText={set('cnic')} />
        <Field label="Address" value={f.address} onChangeText={set('address')} multiline />
        <Row gap={10}><DateField label="Joined" value={f.join_date} onChange={set('join_date')} clearable /><View style={{ flex: 1 }}><NumField label="Monthly salary" value={f.salary} onChangeText={set('salary')} /></View></Row>
        <Field label="Responsibilities" value={f.responsibilities} onChangeText={set('responsibilities')} multiline placeholder="e.g. Class teacher of Class 5, accounts" />
        {eid ? <SwitchRow label="Active" value={f.status === 'active'} onChange={(v) => set('status')(v ? 'active' : 'inactive')} last /> : null}
      </Card>
      <Button label="Save" icon="checkmark" loading={busy} onPress={() => act(async () => { await StaffRepo.save({ id: eid || undefined, name: f.name, role: f.role, phone: f.phone, cnic: f.cnic, address: f.address, join_date: f.join_date, salary: Number(f.salary) || 0, responsibilities: f.responsibilities, status: f.status }); router.back(); })} />
    </Screen>
  );
}
