// Home building blocks (StoneLine layout): hero summary, stat tiles, quick actions, alerts and list cards.
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../ctx/AppContext';
import { METRICS, dashboardMetrics, quickActions } from '../config/engine';
import type { DashboardData } from '../db';
import { Avatar, Card, Empty, HeroCard, IconTile, ListItem, Muted, Pressy, Row, SectionHeader, T, icon, AnimatedNumber } from './kit';
import { MiniBars, Spark } from './motion';
import { C, radius, space, TONES } from '../lib/theme';
import { fmtDate } from '../lib/dates';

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
  const a = Math.abs(n); const f = (x: number) => String(Math.round(x * 10) / 10);
  if (a >= 10000000) return `${cur} ${f(n / 10000000)}Cr`;
  if (a >= 100000) return `${cur} ${f(n / 100000)}L`;
  if (a >= 1000) return `${cur} ${f(n / 1000)}K`;
  return `${cur} ${Math.round(n)}`;
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 12 }}>
      <T v="bodyStrong" color="#FFFFFF" numberOfLines={1} fit>{value}</T>
      <T v="caption" color="rgba(255,255,255,0.82)" numberOfLines={1}>{label}</T>
    </View>
  );
}

/** Top summary. Fees when the fee module is on (money is what an owner opens the app for), otherwise today's attendance. */
export function HeroSummary({ d }: { d: DashboardData }) {
  const { config } = useApp();
  const cur = config.currency || 'Rs';
  const showFees = config.modules.fees;
  const total = d.att.present + d.att.late + d.att.absent + d.att.leave;
  const pct = total ? Math.round(((d.att.present + d.att.late) / total) * 100) : null;
  if (showFees) {
    return (
      <Pressy onPress={() => router.push('/(tabs)/finance')} scale={0.985} haptic={false}>
        <HeroCard>
          <T v="overline" color="rgba(255,255,255,0.8)">Fees collected this month</T>
          <Row style={{ alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 }}>
            <AnimatedNumber value={d.fees.collected} format={(n) => shortMoney(n, cur)} v="display" color="#FFFFFF" />
            <Spark values={d.feeTrend} width={96} height={42} color="#FFFFFF" />
          </Row>
          <T v="label" color="rgba(255,255,255,0.88)" style={{ marginTop: 2 }}>{d.fees.billed > 0 ? `${Math.min(100, Math.round((d.fees.collected / d.fees.billed) * 100))}% of ${shortMoney(d.fees.billed, cur)} billed` : 'Nothing billed yet this month'}</T>
          <Row gap={space.md} style={{ marginTop: space.lg }}>
            <HeroStat label="Pending dues" value={shortMoney(d.fees.duesTotal, cur)} />
            <HeroStat label="Overdue" value={shortMoney(d.fees.overdue, cur)} />
            {config.modules.attendance ? <HeroStat label="Present today" value={pct === null ? '—' : `${pct}%`} /> : <HeroStat label={config.terms.students} value={String(d.studentsActive)} />}
          </Row>
        </HeroCard>
      </Pressy>
    );
  }
  return (
    <Pressy onPress={() => router.push('/(tabs)/attendance')} scale={0.985} haptic={false}>
      <HeroCard>
        <T v="overline" color="rgba(255,255,255,0.8)">Attendance today</T>
        <Row style={{ alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 }}>
          <AnimatedNumber value={pct ?? 0} format={(n) => (pct === null ? '—' : `${Math.round(n)}%`)} v="display" color="#FFFFFF" />
          <MiniBars values={d.weekAtt.map((x) => Math.max(x, 4))} highlight={6} height={44} width={110} />
        </Row>
        <T v="label" color="rgba(255,255,255,0.88)" style={{ marginTop: 2 }}>{d.att.unitsMarked} of {d.att.unitsTotal} registers marked</T>
        <Row gap={space.md} style={{ marginTop: space.lg }}>
          <HeroStat label="Present" value={String(d.att.present + d.att.late)} />
          <HeroStat label="Absent" value={String(d.att.absent)} />
          <HeroStat label={config.terms.students} value={String(d.studentsActive)} />
        </Row>
      </HeroCard>
    </Pressy>
  );
}

function Tile({ label, value, tone, icon: ic, onPress, sub }: { label: string; value: string; tone: string; icon: string; onPress?: () => void; sub?: string }) {
  return (
    <Card onPress={onPress} style={{ flex: 1, gap: 4, padding: space.md, marginBottom: 0 }}>
      <Ionicons name={ic as any} size={20} color={tone} />
      <T v="heading" numberOfLines={1} fit color={tone}>{value}</T>
      <T v="caption" color={C.faint} numberOfLines={1}>{label}</T>
      {sub ? <T v="caption" color={C.faint} numberOfLines={1}>{sub}</T> : null}
    </Card>
  );
}

/** Three metric tiles from the institute's configured metrics (skipping the ones the hero already shows). */
export function StatRow({ d }: { d: DashboardData }) {
  const { config, money } = useApp();
  const hero = config.modules.fees ? new Set(['feeMonth', 'dues']) : new Set(['attendanceToday']);
  const ids = dashboardMetrics(config, 8).filter((m) => !hero.has(m)).slice(0, 3);
  if (!ids.length) return null;
  const toneOf = (t: string) => TONES[t as keyof typeof TONES].fg;
  return (
    <Row gap={space.md} align="stretch">
      {ids.map((id) => { const m = METRICS[id]; return <Tile key={id} icon={m.icon} label={m.label(config.terms, config.structure)} value={metricValue(id, d, money)} tone={toneOf(m.tone)} onPress={m.route ? () => router.push(m.route as any) : undefined} />; })}
    </Row>
  );
}

/** Round-square icon shortcuts in one scrolling row. */
export function QuickRow() {
  const { config } = useApp();
  const items = quickActions(config);
  if (!items.length) return null;
  const colors = [C.primary, '#1B5FB0', '#B02A7A', '#B85C06', '#0F7A55', '#7C3AED'];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.lg, paddingVertical: space.xl, paddingHorizontal: space.lg }}>
      {items.map((a, i) => (
        <Pressy key={a.id} onPress={() => router.push(a.route as any)} accessibilityLabel={a.label} style={{ alignItems: 'center', gap: 8, width: 68 }}>
          <View style={{ width: 56, height: 56, borderRadius: 20, backgroundColor: colors[i % colors.length] + '1F', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon(a.icon)} size={26} color={colors[i % colors.length]} /></View>
          <T v="caption" color={C.faint} numberOfLines={1}>{a.label}</T>
        </Pressy>
      ))}
    </ScrollView>
  );
}

/** Things that need attention today: unmarked registers, overdue fees. */
export function Alerts({ d }: { d: DashboardData }) {
  const { config, money } = useApp();
  const items: { key: string; ic: string; title: string; sub: string; route: string; tone: 'warning' | 'danger' }[] = [];
  if (config.modules.attendance && d.att.unitsTotal > d.att.unitsMarked) items.push({ key: 'att', ic: 'checkmark-done-circle', title: `${d.att.unitsTotal - d.att.unitsMarked} register${d.att.unitsTotal - d.att.unitsMarked === 1 ? '' : 's'} not marked today`, sub: 'Tap to take attendance', route: '/(tabs)/attendance', tone: 'warning' });
  if (config.modules.fees && d.fees.overdue > 0) items.push({ key: 'due', ic: 'alert-circle', title: `${money(d.fees.overdue)} overdue`, sub: `${d.fees.duesStudents} ${config.terms.students.toLowerCase()} owe fees`, route: '/fees/dues', tone: 'danger' });
  if (!items.length) return null;
  return (
    <View style={{ gap: space.sm }}>
      {items.map((x) => {
        const bg = x.tone === 'warning' ? C.warningSoft : C.dangerSoft; const fg = x.tone === 'warning' ? '#8A4108' : '#9E2340';
        return (
          <Card key={x.key} onPress={() => router.push(x.route as any)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: bg, padding: space.md, marginBottom: 0 }}>
            <Ionicons name={icon(x.ic)} size={24} color={fg} />
            <View style={{ flex: 1 }}><T v="bodyStrong" color={fg}>{x.title}</T><T v="caption" color={fg} numberOfLines={1}>{x.sub}</T></View>
            <Ionicons name="chevron-forward" size={18} color={fg} />
          </Card>
        );
      })}
    </View>
  );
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
      <SectionHeader title="Upcoming" />
      <Card flush>
        {items.length ? items.map((x, i) => <ListItem key={x.key} last={i === items.length - 1} onPress={() => router.push(x.route as any)} left={<Avatar icon={icon(x.ic)} tone={x.tone} size={40} />} title={x.title} sub={x.sub} trail={<Muted>{fmtDate(x.date, true)}</Muted>} />)
          : <Muted style={{ paddingVertical: 16 }} center>Nothing scheduled</Muted>}
      </Card>
    </>
  );
}

export function TodaysClasses({ d }: { d: DashboardData }) {
  return (
    <>
      <SectionHeader title="Today's classes" action="Timetable" onAction={() => router.push('/academics/timetable')} />
      <Card>
        {d.todaysClasses.length ? d.todaysClasses.slice(0, 4).map((x, i) => (
          <Row key={x.id} gap={12} style={{ marginTop: i ? 12 : 0 }}>
            <View style={{ width: 6, height: 38, borderRadius: 3, backgroundColor: i % 2 ? '#F29BD0' : C.primary2 }} />
            <View style={{ flex: 1 }}>
              <T v="bodyStrong" numberOfLines={1}>{x.subject_name || x.unit_label}</T>
              <Muted numberOfLines={1}>{[x.subject_name ? x.unit_label : '', x.staff_name, x.room, x.start_time].filter(Boolean).join(' · ')}</Muted>
            </View>
          </Row>
        )) : <Muted style={{ paddingVertical: 14 }} center>No classes scheduled today</Muted>}
      </Card>
    </>
  );
}

const KIND_ICON: Record<string, string> = { admission: 'person-add', payment: 'cash', attendance: 'checkmark-done', exam: 'ribbon', staff: 'id-card', salary: 'wallet', expense: 'trending-down', income: 'trending-up', announcement: 'megaphone', event: 'calendar-number', certificate: 'medal', homework: 'book', enrollment: 'school', fees: 'receipt', promotion: 'trending-up' };
export function RecentActivity({ d }: { d: DashboardData }) {
  return (
    <>
      <SectionHeader title="Recent activity" />
      <Card flush>
        {d.recent.length ? d.recent.map((x, i) => (
          <ListItem key={x.id} last={i === d.recent.length - 1} left={<IconTile icon={icon(KIND_ICON[x.kind] || 'ellipse')} color={C.primary} size={36} />} title={<T v="body" numberOfLines={2}>{x.text}</T>} sub={new Date(x.ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} />
        )) : <Empty icon="time" title="Nothing yet" text="Admissions, payments and other activity will appear here." />}
      </Card>
    </>
  );
}
export { Pressable };
