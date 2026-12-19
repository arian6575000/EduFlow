// Floating glass tab bar: rounded pill with the main tabs + a separate round "More" (dots) button, as in the approved prototype.
import React, { useState } from 'react';
import { LayoutAnimation, Platform, UIManager, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { C, GRAD } from '../lib/theme';
import { Pressy } from './motion';
import { T } from './kit';

if (Platform.OS === 'android' && (UIManager as any).setLayoutAnimationEnabledExperimental) (UIManager as any).setLayoutAnimationEnabledExperimental(true);

type IonName = React.ComponentProps<typeof Ionicons>['name'];
const ICONS: Record<string, [IonName, IonName]> = {
  index: ['home', 'home-outline'], students: ['people', 'people-outline'], attendance: ['checkmark-done-circle', 'checkmark-done-circle-outline'], finance: ['wallet', 'wallet-outline'],
};
const glass = { backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: '#FFFFFF', shadowColor: '#5B3FD0', shadowOpacity: 0.22, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 10 } as const;

export default function FloatingTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const [barW, setBarW] = useState(0);
  const visible = state.routes.filter((r) => r.name !== 'more' && (descriptors[r.key].options as any).href !== null);
  const more = state.routes.find((r) => r.name === 'more');
  const press = (route: (typeof state.routes)[number], focused: boolean) => {
    if (!focused) { LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity')); navigateToTab(route.key); }
  };
  const moreSize = screenW < 370 ? 60 : 68;
  // the active tab shows its label only when there is room for it, so the bar never overflows on narrow phones
  const showLabel = barW > 0 && barW - 16 - (visible.length - 1) * 44 >= 118;
  const moreFocused = more ? state.routes[state.index]?.key === more.key : false;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12) + 4, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <View onLayout={(e) => setBarW(e.nativeEvent.layout.width)} style={[{ flex: 1, height: moreSize, borderRadius: moreSize / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 }, glass]}>
        {visible.map((route) => {
          const focused = state.routes[state.index]?.key === route.key;
          const [on, off] = ICONS[route.name] || ['ellipse', 'ellipse-outline'];
          const label = (descriptors[route.key].options.title as string) || route.name;
          return (
            <Pressy key={route.key} onPress={() => press(route, focused)} scale={0.92} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: focused }} style={{ height: 52 }}>
              {focused ? (
                <LinearGradient colors={GRAD.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 52, minWidth: 52, borderRadius: 26, paddingHorizontal: showLabel ? 16 : 0, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 7, shadowColor: C.primary, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 }}>
                  <Ionicons name={on} size={24} color="#fff" />{showLabel ? <T bold size={13} color="#fff" numberOfLines={1}>{label}</T> : null}
                </LinearGradient>
              ) : (
                <View style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={off} size={25} color={C.faint} /></View>
              )}
            </Pressy>
          );
        })}
      </View>
      {more ? (
        <Pressy onPress={() => press(more, moreFocused)} scale={0.9} accessibilityRole="button" accessibilityLabel="More" accessibilityState={{ selected: moreFocused }}>
          {moreFocused ? (
            <LinearGradient colors={GRAD.primary} style={[{ width: moreSize, height: moreSize, borderRadius: moreSize / 2, alignItems: 'center', justifyContent: 'center' }, { shadowColor: C.primary, shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 8 }]}><Ionicons name="ellipsis-horizontal" size={28} color="#fff" /></LinearGradient>
          ) : (
            <View style={[{ width: moreSize, height: moreSize, borderRadius: moreSize / 2, alignItems: 'center', justifyContent: 'center' }, glass]}><Ionicons name="ellipsis-horizontal" size={28} color={C.primaryDark} /></View>
          )}
        </Pressy>
      ) : null}
    </View>
  );
}
