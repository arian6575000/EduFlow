import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, RefreshControl } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { dashboardMetrics, dashboardWidgets } from '../../config/engine';
import { loadDashboard } from '../../db';
import { useLoad } from '../../lib/hooks';
import { todayStr } from '../../lib/dates';
import { C } from '../../lib/theme';
import { Credit, Loading, Muted, Row, T } from '../../ui/kit';
import { AttendanceToday, FeeOverview, MetricsGrid, PendingDues, QuickActions, RecentActivity, TodaysClasses, Upcoming } from '../../ui/widgets';

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export default function Home() {
  const { config, session } = useApp();
  const [d, reload] = useLoad(() => loadDashboard(todayStr()), []);
  const [refreshing, setRefreshing] = React.useState(false);
  const widgets = dashboardWidgets(config);
  const render = (id: string) => {
    if (!d) return null;
    switch (id) {
      case 'metrics': return <MetricsGrid key={id} ids={dashboardMetrics(config, 4)} data={d} />;
      case 'quickActions': return <QuickActions key={id} />;
      case 'attendanceToday': return <AttendanceToday key={id} d={d} />;
      case 'feeOverview': return <FeeOverview key={id} d={d} />;
      case 'pendingDues': return <PendingDues key={id} d={d} />;
      case 'upcoming': return <Upcoming key={id} d={d} />;
      case 'todaysClasses': return <TodaysClasses key={id} d={d} />;
      case 'recent': return <RecentActivity key={id} d={d} />;
      default: return null;
    }
  };
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await reload(); setRefreshing(false); }} tintColor={C.primary} colors={[C.primary]} />}>
        <LinearGradient colors={[C.headerFrom, C.headerTo]} style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 20 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Muted style={{ fontWeight: '600' }}>{greeting()}</Muted>
              <T bold size={24} numberOfLines={2}>{config.name || 'Your institute'}</T>
              {session ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, backgroundColor: '#fff', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14 }}><Ionicons name="calendar-outline" size={14} color={C.primary} /><T size={12.5} bold color={C.primary}>{config.terms.session}: {session.name}</T></View> : null}
            </View>
            <Pressable onPress={() => router.push('/settings')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="settings-outline" size={20} color={C.ink} /></Pressable>
          </Row>
        </LinearGradient>
        <View style={{ paddingHorizontal: 16, marginTop: -4 }}>
          {d ? widgets.map(render) : <Loading />}
          <Credit />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
