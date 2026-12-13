// First-run wizard: institute details -> business type -> session + modules. Everything it creates comes from the chosen template.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../ctx/AppContext';
import { AcademicsRepo, FeesRepo, SettingsRepo } from '../db';
import { applyTemplate, buildConfig, setModule } from '../config/engine';
import { MODULES, MODULE_ORDER } from '../config/modules';
import { TEMPLATES, TEMPLATE_ORDER } from '../config/templates';
import type { ModuleId, TemplateId } from '../config/types';
import { Button, Card, Credit, DateField, Field, Muted, ProgressBar, Row, Screen, SwitchRow, T, icon } from '../ui/kit';
import { C } from '../lib/theme';
import { todayStr } from '../lib/dates';
import { useAction } from '../lib/hooks';

export default function Setup() {
  const { saveConfig, reloadConfig, toast } = useApp();
  const { busy, act } = useAction();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [address, setAddress] = useState('');
  const [tpl, setTpl] = useState<TemplateId>('school');
  const [modules, setModules] = useState(() => buildConfig('school').modules);
  const [sessionName, setSessionName] = useState(TEMPLATES.school.sessionExample);
  const [start, setStart] = useState(todayStr());

  const pickTemplate = (id: TemplateId) => { setTpl(id); setModules(buildConfig(id).modules); setSessionName(TEMPLATES[id].sessionExample); };
  const next = () => {
    if (step === 0 && !name.trim()) { toast('Enter the institute name', 'error'); return; }
    setStep(step + 1);
  };
  const finish = () => act(async () => {
    if (!sessionName.trim()) throw new Error('Enter a session name');
    const t = TEMPLATES[tpl];
    const base = applyTemplate(buildConfig(tpl, { name: name.trim(), phone: phone.trim(), address: address.trim() }), tpl);
    await saveConfig({ ...base, modules, setupDone: false });
    await SettingsRepo.saveSession({ name: sessionName.trim(), start_date: start, end_date: '', is_current: true });
    await FeesRepo.seedPlans(t.feePlans);
    await saveConfig({ ...base, modules, setupDone: true });
    await reloadConfig();
  });

  const optional = MODULE_ORDER.filter((m) => !MODULES[m].core);
  return (
    <Screen title="Set up your institute" subtitle={`Step ${step + 1} of 3`} scroll padBottom={120}>
      <View style={{ marginBottom: 16 }}><ProgressBar value={((step + 1) / 3) * 100} /></View>

      {step === 0 ? (
        <Card>
          <T bold size={17} style={{ marginBottom: 4 }}>About your institute</T>
          <Muted style={{ marginBottom: 14 }}>Shown on receipts, report cards and certificates. You can change it later.</Muted>
          <Field label="Institute name" required value={name} onChangeText={setName} placeholder="e.g. Bright Future Academy" />
          <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Field label="Address" value={address} onChangeText={setAddress} multiline />
        </Card>
      ) : null}

      {step === 1 ? (
        <>
          <T bold size={17} style={{ marginBottom: 4 }}>What kind of institute is it?</T>
          <Muted style={{ marginBottom: 12 }}>This sets sensible defaults: terminology, modules, fees, attendance, grading, dashboard. Everything stays editable.</Muted>
          {TEMPLATE_ORDER.map((id) => {
            const t = TEMPLATES[id]; const on = tpl === id;
            return (
              <Pressable key={id} onPress={() => pickTemplate(id)}>
                <Card style={{ borderColor: on ? C.primary : C.line, borderWidth: on ? 2 : 1, backgroundColor: on ? C.primarySoft : C.card }}>
                  <Row gap={12}>
                    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: on ? C.primary : C.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={icon(t.icon)} size={22} color={on ? '#fff' : C.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <T bold size={16}>{t.name}</T>
                      <Muted>{t.tagline}</Muted>
                      <Muted style={{ marginTop: 2 }}>{t.terms.parents} → {t.structure.useChildren ? t.terms.children : t.terms.students}</Muted>
                    </View>
                    {on ? <Ionicons name="checkmark-circle" size={22} color={C.primary} /> : null}
                  </Row>
                </Card>
              </Pressable>
            );
          })}
        </>
      ) : null}

      {step === 2 ? (
        <>
          <Card>
            <T bold size={17} style={{ marginBottom: 4 }}>{TEMPLATES[tpl].terms.session}</T>
            <Muted style={{ marginBottom: 12 }}>The current academic period. Students are enrolled into it.</Muted>
            <Field label={`${TEMPLATES[tpl].terms.session} name`} value={sessionName} onChangeText={setSessionName} />
            <DateField label="Starts on" value={start} onChange={setStart} />
          </Card>
          <Card>
            <T bold size={17} style={{ marginBottom: 2 }}>Modules</T>
            <Muted style={{ marginBottom: 6 }}>Switch on only what you will use. Students and Academics are always on.</Muted>
            {optional.map((m: ModuleId, i) => (
              <SwitchRow key={m} label={MODULES[m].label} sub={MODULES[m].description} value={!!modules[m]} onChange={(v) => setModules(setModule(modules, m, v))} last={i === optional.length - 1} />
            ))}
          </Card>
        </>
      ) : null}

      <Row style={{ marginTop: 8 }}>
        {step > 0 ? <Button variant="ghost" label="Back" onPress={() => setStep(step - 1)} block /> : null}
        {step < 2 ? <Button label="Continue" onPress={next} block /> : <Button label="Start using EduFlow" icon="checkmark" onPress={finish} loading={busy} block />}
      </Row>
      <Credit />
    </Screen>
  );
}
