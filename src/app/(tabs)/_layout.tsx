import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../ctx/AppContext';
import { visibleTabs } from '../../config/engine';
import { C } from '../../lib/theme';

type IonName = React.ComponentProps<typeof Ionicons>['name'];
export default function TabsLayout() {
  const { config, terms } = useApp();
  const insets = useSafeAreaInsets();
  const show = visibleTabs(config);
  const ic = (name: IonName, outline: IonName) => ({ color, focused }: { color: any; focused: boolean }) => <Ionicons name={focused ? name : outline} size={23} color={color} />;
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: C.primary, tabBarInactiveTintColor: C.faint,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: C.line, height: 58 + insets.bottom, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 6), ...(Platform.OS === 'android' ? { elevation: 8 } : {}) },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ic('home', 'home-outline') }} />
      <Tabs.Screen name="students" options={{ title: terms.students, tabBarIcon: ic('people', 'people-outline') }} />
      <Tabs.Screen name="attendance" options={{ href: show.attendance ? undefined : null, title: 'Attendance', tabBarIcon: ic('checkmark-done-circle', 'checkmark-done-circle-outline') }} />
      <Tabs.Screen name="finance" options={{ href: show.finance ? undefined : null, title: 'Finance', tabBarIcon: ic('wallet', 'wallet-outline') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: ic('grid', 'grid-outline') }} />
    </Tabs>
  );
}
