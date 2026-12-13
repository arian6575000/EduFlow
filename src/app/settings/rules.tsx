import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import type { GradeBand } from '../../config/types';
import { useAction } from '../../lib/hooks';
import { WEEKDAYS } from '../../lib/dates';
import { Button, Card, Chips, Field, Muted, NumField, Row, Screen, SectionLabel, Segmented, SwitchRow, T } from '../../ui/kit';

export default function Rules() {
  const { config, saveConfig } = useApp(); const { act } = useAction();
  const [att, setAtt] = useState(config.attendance);
  const [pass, setPass] = useState(String(config.grading.passPercent)); const [fos, setFos] = useState(config.grading.failOnSubject);
  const [scale, setScale] = useState<{ min: string; grade: string; gpa: string; remark: string }[]>(config.grading.scale.map((b) => ({ min: String(b.min), grade: b.grade, gpa: String(b.gpa), remark: b.remark })));
  const [min, setMin] = useState(String(att.minPercent));
  const save = () => act(async () => {
    const bands: GradeBand[] = scale.map((b) => ({ min: Number(b.min), grade: b.grade.trim(), gpa: Number(b.gpa) || 0, remark: b.remark.trim() }));
    if (bands.some((b) => !b.grade || !Number.isFinite(b.min) || b.min < 0 || b.min > 100)) throw new Error('Every grade needs a name and a minimum between 0 and 100');
    if (!bands.some((b) => b.min === 0)) throw new Error('One grade must start at 0');
    if (new Set(bands.map((b) => b.min)).size !== bands.length) throw new Error('Two grades have the same minimum');
    const p = Number(pass); if (!(p >= 0 && p <= 100)) throw new Error('Pass percentage must be between 0 and 100');
    const m = Number(min) || 0; if (m < 0 || m > 100) throw new Error('Minimum attendance must be between 0 and 100');
    if (!att.workingDays.length) throw new Error('Choose at least one working day');
    await saveConfig({ ...config, attendance: { ...att, minPercent: m }, grading: { scale: bands.sort((a, b) => b.min - a.min), passPercent: p, failOnSubject: fos } }); router.back();
  }, 'Saved');
  const toggleDay = (d: number) => setAtt((a) => ({ ...a, workingDays: a.workingDays.includes(d) ? a.workingDays.filter((x) => x !== d) : [...a.workingDays, d].sort() }));
  return (
    <Screen title="Attendance & grading" back padBottom={100}>
      <SectionLabel>Attendance</SectionLabel>
      <Card>
        <Segmented value={att.mode} onChange={(v) => setAtt({ ...att, mode: v })} items={[['daily', 'Daily register'], ['session', 'Per class meeting']]} />
        <T size={12.5} bold color="#55516B" style={{ marginBottom: 6 }}>Working days</T>
        <Row wrap gap={8} style={{ marginBottom: 12 }}>{[0, 1, 2, 3, 4, 5, 6].map((d) => { const on = att.workingDays.includes(d); return <Button key={d} small variant={on ? 'primary' : 'ghost'} label={WEEKDAYS[d].slice(0, 3)} onPress={() => toggleDay(d)} />; })}</Row>
        <SwitchRow label="Late counts as present" value={att.lateAsPresent} onChange={(v) => setAtt({ ...att, lateAsPresent: v })} />
        <SwitchRow label="Leave is not counted" sub="Approved leave is left out of the percentage" value={att.leaveExcluded} onChange={(v) => setAtt({ ...att, leaveExcluded: v })} last />
        <NumField label="Warn below (%, 0 = off)" value={min} onChangeText={setMin} style={{ marginTop: 10 }} />
      </Card>
      <SectionLabel>Grading</SectionLabel>
      <Card>
        <NumField label="Pass percentage" value={pass} onChangeText={setPass} />
        <SwitchRow label="Fail if any subject is failed" value={fos} onChange={setFos} last />
      </Card>
      <SectionLabel>Grade scale</SectionLabel>
      <Card>
        {scale.map((b, i) => (
          <Row key={i} gap={8} align="flex-end">
            <View style={{ flex: 1 }}><NumField label={i === 0 ? 'From %' : undefined} value={b.min} onChangeText={(v) => setScale((s) => s.map((x, k) => (k === i ? { ...x, min: v } : x)))} /></View>
            <View style={{ flex: 1 }}><Field label={i === 0 ? 'Grade' : undefined} value={b.grade} onChangeText={(v) => setScale((s) => s.map((x, k) => (k === i ? { ...x, grade: v } : x)))} /></View>
            <View style={{ flex: 1 }}><NumField label={i === 0 ? 'GPA' : undefined} value={b.gpa} onChangeText={(v) => setScale((s) => s.map((x, k) => (k === i ? { ...x, gpa: v } : x)))} /></View>
            <View style={{ flex: 1.4 }}><Field label={i === 0 ? 'Remark' : undefined} value={b.remark} onChangeText={(v) => setScale((s) => s.map((x, k) => (k === i ? { ...x, remark: v } : x)))} /></View>
          </Row>
        ))}
        <Row><Button small variant="soft" icon="add" label="Add grade" onPress={() => setScale((s) => [...s, { min: '', grade: '', gpa: '0', remark: '' }])} />{scale.length > 2 ? <Button small variant="ghost" label="Remove last" onPress={() => setScale((s) => s.slice(0, -1))} /> : null}</Row>
        <Muted style={{ marginTop: 8 }}>Marks at or above "From %" get that grade. One grade must start at 0.</Muted>
      </Card>
      <Button label="Save" icon="checkmark" onPress={save} />
    </Screen>
  );
}
