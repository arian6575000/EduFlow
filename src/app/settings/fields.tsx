import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { addCustomField } from '../../config/engine';
import type { FieldDef, FieldType } from '../../config/types';
import { useAction } from '../../lib/hooks';
import { Button, Card, Field, Muted, Row, Screen, SectionLabel, Segmented, Sheet, SwitchRow, T } from '../../ui/kit';
import { C } from '../../lib/theme';

const TYPES: [FieldType, string][] = [['text', 'Text'], ['number', 'Number'], ['date', 'Date'], ['select', 'Choice'], ['switch', 'Yes / No']];
export default function Fields() {
  const { config, saveConfig, confirm } = useApp(); const { act } = useAction();
  const [add, setAdd] = useState(false); const [label, setLabel] = useState(''); const [type, setType] = useState<FieldType>('text'); const [opts, setOpts] = useState('');
  const fields = config.admissionFields;
  const patch = (key: string, p: Partial<FieldDef>) => saveConfig({ ...config, admissionFields: fields.map((f) => (f.key === key ? { ...f, ...p } : f)) });
  const move = (i: number, d: number) => { const a = [...fields]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; saveConfig({ ...config, admissionFields: a }); };
  const create = () => act(async () => {
    if (!label.trim()) throw new Error('Enter a field name');
    const options = type === 'select' ? opts.split(',').map((x) => x.trim()).filter(Boolean) : undefined;
    if (type === 'select' && (options?.length || 0) < 2) throw new Error('Enter at least two choices separated by commas');
    await saveConfig(addCustomField(config, label, type, options)); setAdd(false); setLabel(''); setOpts('');
  }, 'Field added');
  return (
    <Screen title="Admission form" subtitle="Choose what is asked at admission" back padBottom={100}>
      <Card>
        {fields.map((f, i) => (
          <View key={f.key} style={{ borderBottomWidth: i === fields.length - 1 ? 0 : 0.5, borderBottomColor: C.line }}>
            <SwitchRow label={f.label} sub={f.locked ? 'Always shown' : f.custom ? 'Custom field' : f.core ? 'Standard field' : 'Template field'} value={f.enabled} disabled={!!f.locked} onChange={(v) => patch(f.key, { enabled: v })} last />
            <Row gap={16} style={{ paddingBottom: 10, paddingLeft: 2 }}>
              <Pressable onPress={() => patch(f.key, { required: !f.required })} disabled={!f.enabled}><T size={12.5} bold color={f.required ? C.primary : C.faint}>{f.required ? '● Required' : '○ Optional'}</T></Pressable>
              <Pressable onPress={() => move(i, -1)}><T size={12.5} bold color={C.soft}>↑ Up</T></Pressable><Pressable onPress={() => move(i, 1)}><T size={12.5} bold color={C.soft}>↓ Down</T></Pressable>
              {f.custom ? <Pressable onPress={async () => { if (await confirm(`Remove "${f.label}"? Values already saved on students are kept but hidden.`, { danger: true, okLabel: 'Remove' })) saveConfig({ ...config, admissionFields: fields.filter((x) => x.key !== f.key) }); }}><T size={12.5} bold color={C.danger}>Remove</T></Pressable> : null}
            </Row>
          </View>
        ))}
      </Card>
      <Button variant="soft" icon="add" label="Add custom field" onPress={() => setAdd(true)} />
      <Sheet visible={add} onClose={() => setAdd(false)} title="New field" scroll>
        <Field label="Field name" value={label} onChangeText={setLabel} placeholder="e.g. Bus route" />
        <Segmented value={type} onChange={setType} items={TYPES} />
        {type === 'select' ? <Field label="Choices (comma separated)" value={opts} onChangeText={setOpts} placeholder="Route 1, Route 2, Route 3" /> : null}
        <Button label="Add" onPress={create} />
      </Sheet>
      <Muted style={{ marginTop: 10 }}>Name is always required. Hidden fields keep their saved values.</Muted>
    </Screen>
  );
}
