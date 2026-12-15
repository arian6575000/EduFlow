import React from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../../ctx/AppContext';
import { dashboardWidgets } from '../../config/engine';
import { loadDashboard } from '../../db';
import { useLoad } from '../../lib/hooks';
import { todayStr } from '../../lib/dates';
import { C, GRAD, shadowSm } from '../../lib/theme';
import { Credit, FadeIn, Muted, Row, Skeleton, T } from '../../ui/kit';
import { Backdrop } from '../../ui/motion';
import { Bento, QuickPills, RecentActivity, TodaysClasses, Upcoming } from '../../ui/widgets';

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const monogram = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => Array.from(w)[0]?.toUpperCase() || '').join('') || 'E';

export default function Home() {
  const { config, session } = useApp();
  const [d, reload] = useLoad(() => loadDashboard(todayStr()), []);
  const [refreshing, setRefreshing] = React.useState(false);
  const widgets = dashboardWidgets(config);
  const list = widgets.filter((w) => w === 'todaysClasses' || w === 'upcoming' || w === 'recent');
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await reload(); setRefreshing(false); }} tintColor={C.primary} colors={[C.primary]} />}>
          <Row gap={12} style={{ paddingTop: 10, paddingBottom: 14 }}>
            <LinearGradient colors={GRAD.avatar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 48, height: 48, borderRadius: 18, alignItems: 'center', justifyContent: 'center', ...shadowSm }}>
              <T bold size={17} color="#fff">{monogram(config.name)}</T>
            </LinearGradient>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Muted style={{ fontWeight: '600' }}>{greeting()}{session ? ` · ${session.name}` : ''}</Muted>
              <T bold size={20} numberOfLines={1} style={{ letterSpacing: -0.4 }}>{config.name || 'Your institute'}</T>
            </View>
            {config.modules.announcements ? (
              <Pressable onPress={() => router.push('/announcements')} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F1EDFB', ...shadowSm }} accessibilityLabel="Announcements">
                <Ionicons name="notifications-outline" size={22} color={C.ink} />
              </Pressable>
            ) : null}
          </Row>
          <QuickPills />
          <View style={{ height: 12 }} />
          {d ? (
            <>
              <Bento d={d} widgets={widgets} />
              {list.map((w, i) => (
                <FadeIn key={w} index={i + 4} style={{ marginTop: 12 }}>
                  {w === 'todaysClasses' ? <TodaysClasses d={d} /> : w === 'upcoming' ? <Upcoming d={d} /> : <RecentActivity d={d} />}
                </FadeIn>
              ))}
            </>
          ) : <Skeleton rows={3} />}
          <Credit />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
