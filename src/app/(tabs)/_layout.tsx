import React from 'react';
import { Tabs } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { visibleTabs } from '../../config/engine';
import FloatingTabBar from '../../ui/FloatingTabBar';

export default function TabsLayout() {
  const { config, terms } = useApp();
  const show = visibleTabs(config);
  return (
    <Tabs tabBar={(p) => <FloatingTabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' } }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="students" options={{ title: terms.students }} />
      <Tabs.Screen name="attendance" options={{ href: show.attendance ? undefined : null, title: 'Attendance' }} />
      <Tabs.Screen name="finance" options={{ href: show.finance ? undefined : null, title: 'Finance' }} />
      <Tabs.Screen name="more" options={{ title: 'More' }} />
    </Tabs>
  );
}
