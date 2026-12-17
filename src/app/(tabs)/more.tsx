import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Card, Credit, FadeIn, IconTile, Pressy, Screen, SectionHeader, T, icon } from '../../ui/kit';
import { C, space } from '../../lib/theme';

interface Item { icon: string; title: string; sub: string; route: string; color: string; show: boolean }
function Group({ items, start }: { items: Item[]; start: number }) {
  return (
    <FadeIn index={start}>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {items.map((i, k) => (
          <Pressy key={i.route} onPress={() => router.push(i.route as any)} scale={0.99} haptic={false} accessibilityLabel={i.title}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingHorizontal: space.lg, paddingVertical: space.sm, borderBottomWidth: k === items.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
            <IconTile icon={icon(i.icon)} color={i.color} size={42} />
            <View style={{ flex: 1 }}><T v="bodyStrong" numberOfLines={1}>{i.title}</T><T v="caption" color={C.faint} numberOfLines={1}>{i.sub}</T></View>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressy>
        ))}
      </Card>
    </FadeIn>
  );
}

export default function More() {
  const { config, terms } = useApp();
  const on = (m: keyof typeof config.modules) => config.modules[m];
  const main: Item[] = ([
    { icon: 'school-outline', title: 'Academics', sub: `${terms.session}s, ${terms.parents.toLowerCase()}, subjects`, route: '/academics', color: '#5A3FD0', show: true },
    { icon: 'calendar-outline', title: 'Timetable', sub: 'Weekly schedule', route: '/academics/timetable', color: '#1B5FB0', show: on('timetable') },
    { icon: 'ribbon-outline', title: `${terms.exam}s`, sub: 'Marks, results and report cards', route: '/exams', color: '#B85C06', show: on('exams') },
    { icon: 'id-card-outline', title: 'Staff', sub: `${terms.teachers}, attendance, salary`, route: '/staff', color: '#0F7A55', show: on('staff') },
    { icon: 'document-text-outline', title: 'Reports', sub: 'View, print, export PDF / CSV', route: '/reports', color: '#5A3FD0', show: on('reports') },
  ] as Item[]).filter((i) => i.show);
  const extras: Item[] = ([
    { icon: 'book-outline', title: 'Homework', sub: 'Assignments by class', route: '/homework', color: '#B85C06', show: on('homework') },
    { icon: 'megaphone-outline', title: 'Announcements', sub: 'Notices for everyone', route: '/announcements', color: '#B02A7A', show: on('announcements') },
    { icon: 'calendar-number-outline', title: 'Events', sub: 'Events and holidays', route: '/events', color: '#1B5FB0', show: on('events') },
    { icon: 'medal-outline', title: 'Certificates', sub: 'Issue and print', route: '/certificates', color: '#B85C06', show: on('certificates') },
    { icon: 'trending-up-outline', title: 'Promotion', sub: `Move ${terms.students.toLowerCase()} up`, route: '/promotion', color: '#0F7A55', show: on('promotion') },
  ] as Item[]).filter((i) => i.show);
  const sys: Item[] = [
    { icon: 'cloud-outline', title: 'Backup & restore', sub: 'Keep your data safe', route: '/backup', color: '#1B5FB0', show: true },
    { icon: 'settings-outline', title: 'Settings', sub: 'Institute, modules, rules, security', route: '/settings', color: '#5A3FD0', show: true },
  ];
  return (
    <Screen tab title="More" subtitle={config.name}>
      <Group items={main} start={0} />
      {extras.length ? <><SectionHeader title="Extras" /><Group items={extras} start={1} /></> : null}
      <SectionHeader title="System" />
      <Group items={sys} start={2} />
      <Credit />
    </Screen>
  );
}
