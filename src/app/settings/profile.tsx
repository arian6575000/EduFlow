import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { pickLogoDataUrl } from '../../lib/photos';
import { useAction } from '../../lib/hooks';
import { Button, Card, Field, Muted, Row, Screen, SectionLabel } from '../../ui/kit';

export default function Profile() {
  const { config, saveConfig, toast } = useApp(); const { act, busy } = useAction();
  const [f, setF] = useState({ name: config.name, phone: config.phone, address: config.address, currency: config.currency, regPrefix: config.regPrefix, receiptPrefix: config.receiptPrefix, receiptFooter: config.receiptFooter });
  const [logo, setLogo] = useState(config.logo);
  const [extra, setExtra] = useState<Record<string, string>>(config.extra);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const pick = async () => { try { const d = await pickLogoDataUrl(); if (d) setLogo(d); } catch (e: any) { toast(e?.message === 'logoTooBig' ? 'Logo is too large (max 1.5MB)' : String(e?.message || e), 'error'); } };
  const save = () => act(async () => {
    if (!f.name.trim()) throw new Error('Institute name is required');
    if (!/^[A-Za-z0-9]{1,8}$/.test(f.regPrefix) || !/^[A-Za-z0-9]{1,8}$/.test(f.receiptPrefix)) throw new Error('Prefixes: letters and digits only, up to 8 characters');
    await saveConfig({ ...config, ...f, name: f.name.trim(), logo, extra }); router.back();
  }, 'Saved');
  return (
    <Screen title="Institute profile" back padBottom={100}>
      <Card>
        <Row gap={14} style={{ marginBottom: 14 }}>{logo ? <Image source={{ uri: logo }} style={{ width: 64, height: 64, borderRadius: 14 }} /> : <View style={{ width: 64, height: 64, borderRadius: 14, backgroundColor: '#EEE9FD' }} />}
          <View style={{ flex: 1, gap: 8 }}><Button small variant="soft" icon="image" label="Choose logo" onPress={pick} />{logo ? <Button small variant="ghost" label="Remove" onPress={() => setLogo('')} /> : null}</View></Row>
        <Field label="Institute name" required value={f.name} onChangeText={set('name')} /><Field label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" /><Field label="Address" value={f.address} onChangeText={set('address')} multiline />
      </Card>
      <SectionLabel>Numbers & receipts</SectionLabel>
      <Card>
        <Field label="Currency symbol" value={f.currency} onChangeText={set('currency')} />
        <Row gap={10}><View style={{ flex: 1 }}><Field label="Registration prefix" value={f.regPrefix} onChangeText={set('regPrefix')} autoCapitalize="characters" hint="e.g. STU-0001" /></View><View style={{ flex: 1 }}><Field label="Receipt prefix" value={f.receiptPrefix} onChangeText={set('receiptPrefix')} autoCapitalize="characters" hint="e.g. RC-00001" /></View></Row>
        <Field label="Receipt footer" value={f.receiptFooter} onChangeText={set('receiptFooter')} multiline />
      </Card>
      {Object.keys(extra).length ? (<><SectionLabel>Business settings</SectionLabel><Card>{Object.keys(extra).map((k) => <Field key={k} label={k.replace(/^./, (c) => c.toUpperCase())} value={extra[k]} onChangeText={(v) => setExtra((p) => ({ ...p, [k]: v }))} />)}<Muted>Used on printed documents where relevant.</Muted></Card></>) : null}
      <Button label="Save" icon="checkmark" onPress={save} loading={busy} />
    </Screen>
  );
}
