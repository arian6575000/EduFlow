import React from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { METRICS, WIDGETS } from '../../config/engine';
import { ACTIONS } from '../../config/modules';
import { Card, Muted, Row, Screen, SectionLabel, SwitchRow, T } from '../../ui/kit';
import { C } from '../../lib/theme';

export default function DashboardSettings() {
  const { config, saveConfig, terms } = useApp();
  const widgetIds = [...config.widgetOrder, ...Object.keys(WIDGETS).filter((w) => !config.widgetOrder.includes(w))];
  const avail = (w: string) => WIDGETS[w].requires.every((m) => config.modules[m]);
  const move = (i: number, d: number) => { const a = [...widgetIds]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; saveConfig({ ...config, widgetOrder: a }); };
  const toggleAction = (id: string) => saveConfig({ ...config, quickActions: config.quickActions.includes(id) ? config.quickActions.filter((x) => x !== id) : [...config.quickActions, id] });
  const toggleMetric = (id: string) => saveConfig({ ...config, metrics: config.metrics.includes(id) ? config.metrics.filter((x) => x !== id) : [...config.metrics, id] });
  return (
    <Screen title="Dashboard" subtitle="Choose what Home shows" back>
      <SectionLabel>Widgets</SectionLabel>
      <Card>
        {widgetIds.map((w, i) => (
          <View key={w} style={{ borderBottomWidth: i === widgetIds.length - 1 ? 0 : 0.5, borderBottomColor: C.line }}>
            <SwitchRow label={WIDGETS[w].label} sub={avail(w) ? WIDGETS[w].description : 'Needs a module that is switched off'} value={config.widgets[w] !== false && avail(w)} disabled={!avail(w)} onChange={(v) => saveConfig({ ...config, widgets: { ...config.widgets, [w]: v } })} last />
            <Row gap={16} style={{ paddingBottom: 8 }}><Pressable onPress={() => move(i, -1)}><T size={12.5} bold color={C.soft}>↑ Up</T></Pressable><Pressable onPress={() => move(i, 1)}><T size={12.5} bold color={C.soft}>↓ Down</T></Pressable></Row>
          </View>
        ))}
      </Card>
      <SectionLabel>Key numbers (first four are shown)</SectionLabel>
      <Card>{Object.values(METRICS).map((m, i, a) => <SwitchRow key={m.id} label={m.label(terms, config.structure)} sub={m.requires.every((x) => config.modules[x]) ? undefined : 'Needs a module that is switched off'} value={config.metrics.includes(m.id)} disabled={!m.requires.every((x) => config.modules[x])} onChange={() => toggleMetric(m.id)} last={i === a.length - 1} />)}</Card>
      <SectionLabel>Quick actions</SectionLabel>
      <Card>{Object.values(ACTIONS).map((a, i, arr) => <SwitchRow key={a.id} label={a.label} sub={config.modules[a.module] ? undefined : 'Needs a module that is switched off'} value={config.quickActions.includes(a.id)} disabled={!config.modules[a.module]} onChange={() => toggleAction(a.id)} last={i === arr.length - 1} />)}</Card>
      <Muted>Changes apply immediately.</Muted>
    </Screen>
  );
}
