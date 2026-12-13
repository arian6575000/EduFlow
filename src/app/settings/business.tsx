import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../ctx/AppContext';
import { applyTemplate, setModule } from '../../config/engine';
import { MODULE_ORDER, MODULES } from '../../config/modules';
import { TEMPLATES, TEMPLATE_ORDER } from '../../config/templates';
import type { Terms } from '../../config/types';
import { useAction } from '../../lib/hooks';
import { Button, Card, Field, Muted, Row, Screen, SectionLabel, SwitchRow, T } from '../../ui/kit';
import { C } from '../../lib/theme';

export default function Business() {
  const { config, saveConfig, confirm, toast } = useApp(); const { act } = useAction();
  const [terms, setTerms] = useState<Terms>(config.terms); const [struct, setStruct] = useState(config.structure.useChildren);
  const changeTemplate = async (id: typeof config.templateId) => {
    if (id === config.templateId) return;
    if (!(await confirm(`Switch to ${TEMPLATES[id].name}? Terminology, modules, admission fields, grading and dashboard are reset to its defaults (custom fields are kept). Your records are not touched.`, { okLabel: 'Switch' }))) return;
    await act(async () => { await saveConfig(applyTemplate(config, id)); }, 'Business type changed');
  };
  const toggle = async (m: (typeof MODULE_ORDER)[number], v: boolean) => {
    const next = setModule(config.modules, m, v);
    const turned = MODULE_ORDER.filter((x) => config.modules[x] !== next[x] && x !== m && !next[x]);
    if (!v && turned.length && !(await confirm(`This also turns off: ${turned.map((x) => MODULES[x].label).join(', ')}. Data is kept.`))) return;
    await saveConfig({ ...config, modules: next });
  };
  const saveTerms = () => act(async () => { await saveConfig({ ...config, terms, structure: { ...config.structure, useChildren: struct } }); }, 'Saved');
  const labelFields: [keyof Terms, string][] = [['student', 'Student (singular)'], ['students', 'Students (plural)'], ['parent', 'Top level (singular)'], ['parents', 'Top level (plural)'], ['child', 'Second level (singular)'], ['children', 'Second level (plural)'], ['teacher', 'Teacher (singular)'], ['teachers', 'Teachers (plural)'], ['session', 'Session'], ['exam', 'Exam'], ['roll', 'Roll number']];
  return (
    <Screen title="Business type & modules" back padBottom={80}>
      <SectionLabel>Business type</SectionLabel>
      {TEMPLATE_ORDER.map((id) => { const t = TEMPLATES[id]; const on = id === config.templateId; return (
        <Pressable key={id} onPress={() => changeTemplate(id)}>
          <Card style={{ borderColor: on ? C.primary : C.line, borderWidth: on ? 2 : 1, backgroundColor: on ? C.primarySoft : C.card, paddingVertical: 12 }}>
            <Row gap={12}><Ionicons name={t.icon as any} size={22} color={C.primary} /><View style={{ flex: 1 }}><T bold>{t.name}</T><Muted numberOfLines={1}>{t.tagline}</Muted></View>{on ? <Ionicons name="checkmark-circle" size={20} color={C.primary} /> : null}</Row>
          </Card>
        </Pressable>); })}
      <SectionLabel>Modules</SectionLabel>
      <Card>{MODULE_ORDER.map((m, i) => <SwitchRow key={m} label={MODULES[m].label} sub={MODULES[m].core ? 'Always on' : MODULES[m].description} value={!!config.modules[m]} disabled={MODULES[m].core} onChange={(v) => toggle(m, v)} last={i === MODULE_ORDER.length - 1} />)}</Card>
      <SectionLabel>Terminology</SectionLabel>
      <Card>
        <SwitchRow label="Use a second level" sub={`e.g. ${config.structure.childExamples.slice(0, 2).join(' / ')} inside each ${terms.parent.toLowerCase()}`} value={struct} onChange={setStruct} last />
        {labelFields.map(([k, l]) => <Field key={k} label={l} value={terms[k]} onChangeText={(v) => setTerms((p) => ({ ...p, [k]: v }))} style={{ marginTop: 8 }} />)}
        <Button label="Save terminology" onPress={() => { if (labelFields.some(([k]) => !terms[k].trim())) { toast('No label can be empty', 'error'); return; } saveTerms(); }} />
      </Card>
    </Screen>
  );
}
