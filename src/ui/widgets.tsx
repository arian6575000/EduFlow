import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../ctx/AppContext';
import { METRICS, dashboardMetrics, quickActions } from '../config/engine';
import type { DashboardData } from '../db';
import { Avatar, Card, Empty, ListItem, Muted, ProgressBar, Row, SectionLabel, T, icon, Pressy, FadeIn } from './kit';
import { MiniBars, Spark } from './motion';
import { C, GRAD, shadow, shadowStrong, TONES } from '../lib/theme';
import { fmtDate } from '../lib/dates';
import { initials } from '../lib/format';

export function metricValue(id: string, d: DashboardData, money: (n: number) => string): string {
  switch (id) {
    case 'students': return String(d.studentsActive);
    case 'attendanceToday': { const t = d.att.present + d.att.late + d.att.absent + d.att.leave; return t ? `${Math.round(((d.att.present + d.att.late) / t) * 100)}%` : '—'; }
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
/** 12,500 -> 12.5K, 420,000 -> 4.2L (lakh) so big money fits a small tile. */
export function shortMoney(n: number, cur: string): string {
  const a = Math.abs(n);
  const f = (x: number) => String(Math.round(x * 10) / 10);
  if (a >= 10000000) return `${cur} ${f(n / 10000000)}Cr`;
  if (a >= 100000) return `${cur} ${f(n / 100000)}L`;
  if (a >= 1000) return `${cur} ${f(n / 1000)}K`;
  return `${cur} ${Math.round(n)}`;
}

// ---------------------------------------------------------------- quick action pills
export function QuickPills() {
  const { config } = useApp();
  const items = quickActions(config);
  if (!items.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 4 }}>
      {items.map((a, i) => {
        const dark = i === 0;
        const inner = (
          <Row gap={8} style={{ height: 44, paddingLeft: 12, paddingRight: 16 }}>
            <Ionicons name={icon(a.icon)} size={20} color={dark ? '#fff' : C.ink} />
            <T bold size={13.5} color={dark ? '#fff' : C.ink}>{a.label}</T>
          </Row>
        );
        return (
          <Pressy key={a.id} onPress={() => router.push(a.route as any)} style={[{ borderRadius: 22 }, dark ? shadowStrong : shadow]}>
            {dark ? <LinearGradient colors={['#2B1D6B', '#5B3FD0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22 }}>{inner}</LinearGradient> : <View style={{ borderRadius: 22, backgroundColor: '#fff', borderWidth: 1, borderColor: '#F1EDFB' }}>{inner}</View>}
          </Pressy>
        );
      })}
    </ScrollView>
  );
}

// ---------------------------------------------------------------- bento tiles
function Chip({ children, bg, fg, ic }: { children: React.ReactNode; bg: string; fg: string; ic?: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: bg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, alignSelf: 'flex-start' }}>{ic ? <Ionicons name={icon(ic)} size={13} color={fg} /> : null}<T size={11} bold color={fg}>{children}</T></View>;
}

export function AttendanceTile({ d }: { d: DashboardData }) {
  const total = d.att.present + d.att.late + d.att.absent + d.att.leave;
  const pct = total ? Math.round(((d.att.present + d.att.late) / total) * 100) : null;
  const diff = d.weekPct !== null && d.prevWeekPct !== null ? d.weekPct - d.prevWeekPct : null;
  return (
    <Pressy onPress={() => router.push('/(tabs)/attendance')} scale={0.985} style={[{ borderRadius: 28 }, shadowStrong]}>
      <LinearGradient colors={GRAD.deep} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 18, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: -40, right: -30, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(242,155,208,0.35)' }} />
        <Row style={{ justifyContent: 'space-between' }}>
          <T size={13.5} bold color="rgba(255,255,255,0.9)">Attendance today</T>
          <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}><T size={11} bold color="#fff">{d.att.unitsMarked} / {d.att.unitsTotal} marked</T></View>
        </Row>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 6 }}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Row gap={2} align="flex-end"><T bold size={56} color="#fff" style={{ letterSpacing: -2.2, lineHeight: 62 }}>{pct === null ? '—' : pct}</T>{pct !== null ? <T bold size={26} color="#fff" style={{ marginBottom: 8 }}>%</T> : null}</Row>
            {diff !== null ? <View style={{ marginTop: 2 }}><Chip bg="rgba(125,227,181,0.22)" fg={diff >= 0 ? '#C6F7E0' : '#FFD6E3'} ic={diff >= 0 ? 'trending-up-outline' : 'trending-down-outline'}>{Math.abs(diff)}% vs last week</Chip></View> : <T size={12} color="rgba(255,255,255,0.8)">{total ? '' : `Not marked yet. Tap to start`}</T>}
            <Row gap={6} style={{ marginTop: 8 }}>
              <Chip bg="rgba(255,255,255,0.18)" fg="#fff">{d.att.present + d.att.late} present</Chip>
              <Chip bg="rgba(255,160,190,0.28)" fg="#FFD6E3">{d.att.absent} absent</Chip>
            </Row>
          </View>
          <MiniBars values={d.weekAtt.map((x) => Math.max(x, 4))} highlight={6} labels={weekLabels()} />
        </Row>
      </LinearGradient>
    </Pressy>
  );
}
function weekLabels() { const n = ['S', 'M', 'T', 'W', 'T', 'F', 'S']; const t = new Date().getDay(); return Array.from({ length: 7 }, (_, i) => n[(t - 6 + i + 14) % 7]).join(''); }

export function FeeTile({ d, style }: { d: DashboardData; style?: any }) {
  const { config } = useApp();
  const cur = config.currency || 'Rs';
  const [prev, now] = [d.feeTrend[4] || 0, d.feeTrend[5] || 0];
  const growth = prev > 0 ? Math.round(((now - prev) / prev) * 100) : null;
  const p = d.fees.billed > 0 ? Math.min(100, Math.round((d.fees.collected / d.fees.billed) * 100)) : 0;
  return (
    <Pressy onPress={() => router.push('/(tabs)/finance')} scale={0.985} style={[{ flex: 1 }, style]}>
      <View style={[tile, { flex: 1, minHeight: 196, backgroundColor: '#fff' }]}>
        <T size={12.5} bold color={C.faint}>Fees collected</T>
        <T bold size={26} style={{ letterSpacing: -0.9, marginTop: 2 }} numberOfLines={1} fit>{shortMoney(d.fees.collected, cur)}</T>
        {growth !== null ? <View style={{ marginTop: 4 }}><Chip bg={growth >= 0 ? '#DDF7EA' : '#FFE3EC'} fg={growth >= 0 ? '#0F6B4D' : '#B8325A'} ic={growth >= 0 ? 'trending-up-outline' : 'trending-down-outline'}>{Math.abs(growth)}% vs last month</Chip></View> : <Muted style={{ marginTop: 4 }}>This month</Muted>}
        <View style={{ flex: 1, justifyContent: 'flex-end', marginTop: 6, marginHorizontal: -4 }}><Spark values={d.feeTrend} width={140} height={52} /></View>
        <View style={{ marginTop: 8 }}><ProgressBar value={p} color={C.success} height={6} /></View>
        <T size={11} color={C.faint} style={{ marginTop: 4 }}>{p}% of billed</T>
      </View>
    </Pressy>
  );
}

export function DuesTile({ d }: { d: DashboardData }) {
  const { config } = useApp();
  return (
    <Pressy onPress={() => router.push('/fees/dues')} scale={0.985} style={{ flex: 1 }}>
      <LinearGradient colors={['#FFE3EC', '#FFD0E0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[tile, { flex: 1, borderColor: '#FFD0E0' }]}>
        <Row style={{ justifyContent: 'space-between' }}><T size={12.5} bold color="#7A2142">Pending dues</T><Ionicons name="arrow-up-outline" size={16} color="#B8325A" style={{ transform: [{ rotate: '45deg' }] }} /></Row>
        <T bold size={22} color="#5E1631" style={{ letterSpacing: -0.6, marginTop: 3 }} numberOfLines={1} fit>{shortMoney(d.fees.duesTotal, config.currency || 'Rs')}</T>
        <T size={11} bold color="#7A2142">{d.fees.duesStudents} {config.terms.students.toLowerCase()} owe fees</T>
      </LinearGradient>
    </Pressy>
  );
}

export function MetricTile({ id, d }: { id: string; d: DashboardData }) {
  const { config, money } = useApp();
  const m = METRICS[id];
  if (!m) return null;
  const tn = TONES[m.tone];
  const showAvatars = id === 'students' && d.studentPeek.length > 0;
  return (
    <Pressy onPress={m.route ? () => router.push(m.route as any) : undefined} scale={0.985} style={{ flex: 1 }}>
      <View style={[tile, { flex: 1, backgroundColor: '#fff' }]}>
        <Row style={{ justifyContent: 'space-between' }}><T size={12.5} bold color={C.faint} numberOfLines={1} style={{ flex: 1 }}>{m.label(config.terms, config.structure)}</T></Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <T bold size={22} numberOfLines={1} fit style={{ letterSpacing: -0.5, flexShrink: 1 }}>{metricValue(id, d, money)}</T>
          {showAvatars ? (
            <Row gap={0}>
              {d.studentPeek.slice(0, 3).map((s, i) => <View key={s.id} style={{ marginLeft: i ? -9 : 0, borderWidth: 2, borderColor: '#fff', borderRadius: 14 }}><Avatar text={initials(s.name)} size={24} tone={(['lavender', 'rose', 'sky'] as const)[i % 3]} /></View>)}
              {d.studentsActive > 3 ? <View style={{ marginLeft: -9, borderWidth: 2, borderColor: '#fff', borderRadius: 14, backgroundColor: C.ink, width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><T size={9} bold color="#fff">+{Math.min(99, d.studentsActive - 3)}</T></View> : null}
            </Row>
          ) : <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: tn.bg, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon(m.icon)} size={16} color={tn.fg} /></View>}
        </Row>
      </View>
    </Pressy>
  );
}

const tile = { borderRadius: 28, padding: 16, borderWidth: 1, borderColor: '#F1EDFB', overflow: 'hidden' as const, ...shadow };

/** The Home A bento arrangement, driven by the institute's configuration (widgets, metrics, modules). */
export function Bento({ d, widgets }: { d: DashboardData; widgets: string[] }) {
  const { config } = useApp();
  const has = (w: string) => widgets.includes(w);
  const used = new Set(['feeMonth', 'dues', 'attendanceToday']);
  const extra = dashboardMetrics(config, 8).filter((m) => !used.has(m));
  const showMetrics = has('metrics');
  const tiles: React.ReactNode[] = [];
  let i = 0;
  if (has('attendanceToday')) tiles.push(<FadeIn key="att" index={i++}><AttendanceTile d={d} /></FadeIn>);
  const hasFee = has('feeOverview'); const hasDues = has('pendingDues');
  const small: React.ReactNode[] = [];
  if (hasDues) small.push(<DuesTile key="dues" d={d} />);
  if (showMetrics && extra[0]) small.push(<MetricTile key="m0" id={extra[0]} d={d} />);
  if (hasFee && small.length) tiles.push(<FadeIn key="row" index={i++}><View style={{ flexDirection: 'row', gap: 10 }}><FeeTile d={d} /><View style={{ flex: 1, gap: 10 }}>{small}</View></View></FadeIn>);
  else if (hasFee) tiles.push(<FadeIn key="fee" index={i++}><View style={{ flexDirection: 'row' }}><FeeTile d={d} /></View></FadeIn>);
  else if (small.length) tiles.push(<FadeIn key="row" index={i++}><View style={{ flexDirection: 'row', gap: 10 }}>{small.map((s, k) => <View key={k} style={{ flex: 1 }}>{s}</View>)}</View></FadeIn>);
  if (showMetrics && extra.length > (hasDues || hasFee ? 1 : 0)) {
    const rest = extra.slice(hasDues || hasFee ? 1 : 0, (hasDues || hasFee ? 1 : 0) + 2);
    tiles.push(<FadeIn key="mrow" index={i++}><View style={{ flexDirection: 'row', gap: 10 }}>{rest.map((m) => <MetricTile key={m} id={m} d={d} />)}</View></FadeIn>);
  }
  return <View style={{ gap: 10 }}>{tiles}</View>;
}

// ---------------------------------------------------------------- list cards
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
        {items.length ? items.map((x, i) => <ListItem key={x.key} last={i === items.length - 1} onPress={() => router.push(x.route as any)} left={<Avatar icon={icon(x.ic)} tone={x.tone} size={40} />} title={x.title} sub={x.sub} trail={<Muted>{fmtDate(x.date, true)}</Muted>} />)
          : <Muted style={{ paddingVertical: 16 }} center>Nothing scheduled</Muted>}
      </Card>
    </>
  );
}

export function TodaysClasses({ d }: { d: DashboardData }) {
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <T bold size={15.5}>Today's classes</T>
        <Pressable onPress={() => router.push('/academics/timetable')} hitSlop={8}><Row gap={2}><T size={13} bold color={C.primaryDark}>Timetable</T><Ionicons name="chevron-forward-outline" size={14} color={C.primaryDark} /></Row></Pressable>
      </Row>
      {d.todaysClasses.length ? d.todaysClasses.slice(0, 4).map((x, i) => (
        <Row key={x.id} gap={12} style={{ marginTop: 12 }}>
          <View style={{ width: 6, height: 38, borderRadius: 3, backgroundColor: i % 2 ? '#F29BD0' : C.primary2 }} />
          <View style={{ flex: 1 }}>
            <T bold size={14.5} numberOfLines={1}>{x.subject_name || x.unit_label}</T>
            <Muted numberOfLines={1}>{[x.subject_name ? x.unit_label : '', x.staff_name, x.room, x.start_time].filter(Boolean).join(' · ')}</Muted>
          </View>
          {i === 0 ? <View style={{ backgroundColor: '#DDF7EA', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.success }} /><T size={11} bold color="#0F6B4D">Next</T></View> : null}
        </Row>
      )) : <Muted style={{ paddingVertical: 14 }} center>No classes scheduled today</Muted>}
    </Card>
  );
}

const KIND_ICON: Record<string, string> = { admission: 'person-add', payment: 'cash', attendance: 'checkmark-done', exam: 'ribbon', staff: 'id-card', salary: 'wallet', expense: 'trending-down', income: 'trending-up', announcement: 'megaphone', event: 'calendar-number', certificate: 'medal', homework: 'book', enrollment: 'school', fees: 'receipt', promotion: 'trending-up' };
export function RecentActivity({ d }: { d: DashboardData }) {
  return (
    <>
      <SectionLabel>Recent activity</SectionLabel>
      <Card flush>
        {d.recent.length ? d.recent.map((x, i) => (
          <ListItem key={x.id} last={i === d.recent.length - 1} left={<Avatar icon={icon(KIND_ICON[x.kind] || 'ellipse')} size={36} />} title={<T size={14} numberOfLines={2}>{x.text}</T>} sub={new Date(x.ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} />
        )) : <Empty icon="time" title="Nothing yet" text="Admissions, payments and other activity will appear here." />}
      </Card>
    </>
  );
}
