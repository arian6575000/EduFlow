import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../ctx/AppContext';
import { METRICS, quickActions } from '../config/engine';
import type { DashboardData } from '../db';
import { Avatar, Card, Empty, ListItem, Muted, ProgressBar, Row, SectionLabel, StatCard, T, icon } from './kit';
import { C, TONES } from '../lib/theme';
import { fmtDate } from '../lib/dates';
import { pct } from '../lib/format';

export function metricValue(id: string, d: DashboardData, money: (n: number) => string): string {
  switch (id) {
    case 'students': return String(d.studentsActive);
    case 'attendanceToday': { const t = d.att.present + d.att.late + d.att.absent + d.att.leave; return t ? pct(Math.round(((d.att.present + d.att.late) / t) * 100)) : '—'; }
    case 'feeMonth': return money(d.fees.collected);
    case 'dues': return money(d.fees.duesTotal);
    case 'units': return String(d.unitsActive);
    case 'classesToday': return String(d.todaysClasses.length);
    case 'upcomingExams': return String(d.upcomingExams.length);
    case 'staff': return String(d.staffCount);
    case 'expensesMonth': return money(d.expensesMonth);
    case 'admissionsMonth': return String(d.admissionsMonth);
    default: return '—';
  }
}

export function MetricsGrid({ ids, data }: { ids: string[]; data: DashboardData }) {
  const { config, money } = useApp();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
      {ids.map((id) => { const m = METRICS[id]; return <StatCard key={id} icon={icon(m.icon)} tone={m.tone} value={metricValue(id, data, money)} label={m.label(config.terms, config.structure)} onPress={m.route ? () => router.push(m.route as any) : undefined} />; })}
    </View>
  );
}

export function QuickActions() {
  const { config } = useApp();
  const items = quickActions(config);
  const tones = ['lavender', 'mint', 'peach', 'sky', 'rose', 'lavender'] as const;
  return (
    <>
      <SectionLabel>Quick actions</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 4 }}>
        {items.map((a, i) => {
          const tn = TONES[tones[i % tones.length]];
          return (
            <Pressable key={a.id} onPress={() => router.push(a.route as any)} style={({ pressed }) => ({ flexBasis: '31%', flexGrow: 1, backgroundColor: pressed ? C.primarySoft : '#fff', borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', gap: 8 })}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: tn.bg, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon(a.icon)} size={20} color={tn.fg} /></View>
              <T size={12} bold center numberOfLines={2}>{a.label}</T>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

export function AttendanceToday({ d }: { d: DashboardData }) {
  const { config } = useApp();
  const total = d.att.present + d.att.late + d.att.absent + d.att.leave;
  const here = d.att.present + d.att.late;
  const p = total ? Math.round((here / total) * 100) : 0;
  return (
    <>
      <SectionLabel right={<Pressable onPress={() => router.push('/(tabs)/attendance')}><T size={13} bold color={C.primary}>Mark</T></Pressable>}>Today's attendance</SectionLabel>
      <Card onPress={() => router.push('/(tabs)/attendance')}>
        {total ? (
          <>
            <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><T bold size={22}>{p}%</T><Muted>{d.att.unitsMarked} of {d.att.unitsTotal} {config.structure.useChildren ? config.terms.children.toLowerCase() : config.terms.parents.toLowerCase()} marked</Muted></Row>
            <ProgressBar value={p} color={C.success} />
            <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
              {([['Present', d.att.present, 'mint'], ['Late', d.att.late, 'peach'], ['Absent', d.att.absent, 'rose'], ['Leave', d.att.leave, 'sky']] as const).map(([l, n, tone]) => (
                <View key={l} style={{ alignItems: 'center', flex: 1 }}><T bold size={18} color={TONES[tone].fg}>{n}</T><Muted>{l}</Muted></View>
              ))}
            </Row>
          </>
        ) : <Row gap={12}><Avatar icon="checkmark-done" tone="mint" /><View style={{ flex: 1 }}><T bold>Not marked yet</T><Muted>Tap to take today's attendance</Muted></View></Row>}
      </Card>
    </>
  );
}

export function FeeOverview({ d }: { d: DashboardData }) {
  const { money } = useApp();
  const p = d.fees.billed > 0 ? Math.min(100, Math.round((d.fees.collected / d.fees.billed) * 100)) : 0;
  return (
    <>
      <SectionLabel right={<Pressable onPress={() => router.push('/fees/receipts')}><T size={13} bold color={C.primary}>Receipts</T></Pressable>}>Fee collection</SectionLabel>
      <Card onPress={() => router.push('/(tabs)/finance')}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View><Muted>Collected this month</Muted><T bold size={24}>{money(d.fees.collected)}</T></View>
          <View style={{ alignItems: 'flex-end' }}><Muted>Billed</Muted><T bold size={15} color={C.soft}>{money(d.fees.billed)}</T></View>
        </Row>
        <View style={{ marginTop: 10 }}><ProgressBar value={p} /></View>
        <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
          <Muted>{p}% of this month's fees</Muted>
          <T size={13} bold color={d.fees.duesTotal > 0 ? C.danger : C.success}>{d.fees.duesTotal > 0 ? `${money(d.fees.duesTotal)} pending` : 'No pending dues'}</T>
        </Row>
      </Card>
    </>
  );
}

export function PendingDues({ d }: { d: DashboardData }) {
  const { money } = useApp();
  return (
    <>
      <SectionLabel right={<Pressable onPress={() => router.push('/fees/dues')}><T size={13} bold color={C.primary}>See all</T></Pressable>}>Pending dues</SectionLabel>
      <Card flush>
        {d.topDues.length ? d.topDues.map((x, i) => (
          <ListItem key={x.student_id} last={i === d.topDues.length - 1} onPress={() => router.push(`/fees/collect?studentId=${x.student_id}` as any)}
            left={<Avatar name={x.name} tone="rose" size={38} />} title={x.name} sub={x.overdue > 0 ? `${money(x.overdue)} overdue` : 'Not yet due'}
            trail={<T bold size={14} color={C.danger}>{money(x.due)}</T>} />
        )) : <Muted style={{ paddingVertical: 14 }} center>Nothing pending</Muted>}
      </Card>
    </>
  );
}

export function Upcoming({ d }: { d: DashboardData }) {
  const { config } = useApp();
  const items = [
    ...d.upcomingExams.map((x) => ({ key: `x${x.id}`, title: x.name, sub: x.unit_label, date: x.start_date, ic: 'ribbon', tone: 'lavender' as const, route: `/exams/${x.id}` })),
    ...(config.modules.events ? d.upcomingEvents.map((x) => ({ key: `e${x.id}`, title: x.title, sub: x.kind, date: x.date, ic: 'calendar-number', tone: 'peach' as const, route: '/events' })) : []),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  return (
    <>
      <SectionLabel>Upcoming</SectionLabel>
      <Card flush>
        {items.length ? items.map((x, i) => <ListItem key={x.key} last={i === items.length - 1} onPress={() => router.push(x.route as any)} left={<Avatar icon={icon(x.ic)} tone={x.tone} size={38} />} title={x.title} sub={x.sub} trail={<Muted>{fmtDate(x.date, true)}</Muted>} />)
          : <Muted style={{ paddingVertical: 14 }} center>Nothing scheduled</Muted>}
      </Card>
    </>
  );
}

export function TodaysClasses({ d }: { d: DashboardData }) {
  return (
    <>
      <SectionLabel right={<Pressable onPress={() => router.push('/academics/timetable')}><T size={13} bold color={C.primary}>Timetable</T></Pressable>}>Today's classes</SectionLabel>
      <Card flush>
        {d.todaysClasses.length ? d.todaysClasses.map((x, i) => (
          <ListItem key={x.id} last={i === d.todaysClasses.length - 1} left={<View style={{ width: 52 }}><T bold size={13} color={C.primary}>{x.start_time}</T>{x.end_time ? <Muted>{x.end_time}</Muted> : null}</View>}
            title={x.subject_name || x.unit_label} sub={[x.subject_name ? x.unit_label : '', x.staff_name, x.room].filter(Boolean).join(' · ')} />
        )) : <Muted style={{ paddingVertical: 14 }} center>No classes scheduled today</Muted>}
      </Card>
    </>
  );
}

const KIND_ICON: Record<string, string> = { admission: 'person-add', payment: 'cash', attendance: 'checkmark-done', exam: 'ribbon', staff: 'id-card', salary: 'wallet', expense: 'trending-down', income: 'trending-up', announcement: 'megaphone', event: 'calendar-number', certificate: 'medal', homework: 'book', enrollment: 'school', fees: 'receipt', promotion: 'trending-up' };
export function RecentActivity({ d }: { d: DashboardData }) {
  return (
    <>
      <SectionLabel>Recent activity</SectionLabel>
      <Card flush>
        {d.recent.length ? d.recent.map((x, i) => (
          <ListItem key={x.id} last={i === d.recent.length - 1} left={<Avatar icon={icon(KIND_ICON[x.kind] || 'ellipse')} size={34} />} title={<T size={14} numberOfLines={2}>{x.text}</T>} sub={new Date(x.ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} />
        )) : <Empty icon="time" title="Nothing yet" text="Admissions, payments and other activity will appear here." />}
      </Card>
    </>
  );
}
