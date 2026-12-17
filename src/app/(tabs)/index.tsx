import React from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { dashboardWidgets } from '../../config/engine';
import { loadDashboard } from '../../db';
import { useLoad } from '../../lib/hooks';
import { todayStr } from '../../lib/dates';
import { C, radius, space, TAB_SPACE } from '../../lib/theme';
import { Credit, Empty, FadeIn, IconButton, Screen, Skeleton, T } from '../../ui/kit';
import { Alerts, HeroSummary, QuickRow, RecentActivity, StatRow, TodaysClasses, Upcoming } from '../../ui/widgets';

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export default function Home() {
  const { config, session } = useApp();
  const [d, reload] = useLoad(() => loadDashboard(todayStr()), []);
  const [refreshing, setRefreshing] = React.useState(false);
  const widgets = dashboardWidgets(config);
  const list = widgets.filter((w) => w === 'todaysClasses' || w === 'upcoming' || w === 'recent');
  const empty = !!d && d.studentsActive === 0;
  return (
    <Screen tab title={`${greeting()}\n${config.name || 'Your institute'}`} subtitle={session ? `${config.terms.session} ${session.name}` : undefined}
      right={config.modules.announcements ? <IconButton icon="notifications-outline" onPress={() => router.push('/announcements')} /> : undefined}
      onRefresh={async () => { await reload(); }} padBottom={TAB_SPACE + 24}>
      {!d ? (
        <View style={{ gap: space.lg }}><Skeleton rows={1} /><View style={{ flexDirection: 'row', gap: space.md }} /><Skeleton rows={2} /></View>
      ) : empty ? (
        <FadeIn>
          <Empty icon="people-outline" title={`Welcome to ${config.name || 'EduFlow'}`} text={`Admit your first ${config.terms.student.toLowerCase()} to see fees, attendance and reports here.`} />
          <QuickRow />
        </FadeIn>
      ) : (
        <>
          <FadeIn><HeroSummary d={d} /></FadeIn>
          <FadeIn index={1} style={{ marginTop: space.md }}><StatRow d={d} /></FadeIn>
          <FadeIn index={2}><QuickRow /></FadeIn>
          <FadeIn index={3}><Alerts d={d} /></FadeIn>
          {list.map((w, i) => (
            <FadeIn key={w} index={i + 4}>{w === 'todaysClasses' ? <TodaysClasses d={d} /> : w === 'upcoming' ? <Upcoming d={d} /> : <RecentActivity d={d} />}</FadeIn>
          ))}
        </>
      )}
      <Credit style={{ marginTop: space.xxl }} />
      <View style={{ height: 1, backgroundColor: 'transparent', borderRadius: radius.sm, borderColor: C.line }} />
    </Screen>
  );
}
