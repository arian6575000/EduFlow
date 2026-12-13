import React from 'react';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Avatar, Card, Credit, ListItem, Muted, Screen, SectionLabel } from '../../ui/kit';

export default function More() {
  const { config, terms } = useApp();
  const on = (m: keyof typeof config.modules) => config.modules[m];
  type Tn = 'lavender' | 'mint' | 'peach' | 'sky' | 'rose';
  const items = ([
    { icon: 'school', title: 'Academics', sub: `${terms.session}s, ${config.structure.useChildren ? terms.parents.toLowerCase() + ', ' + terms.children.toLowerCase() : terms.parents.toLowerCase()}, subjects`, route: '/academics', tone: 'lavender', show: true },
    { icon: 'calendar', title: 'Timetable', sub: 'Weekly schedule', route: '/academics/timetable', tone: 'sky', show: on('timetable') },
    { icon: 'ribbon', title: `${terms.exam}s`, sub: 'Marks, results, report cards', route: '/exams', tone: 'peach', show: on('exams') },
    { icon: 'id-card', title: 'Staff', sub: `${terms.teachers}, attendance, salary`, route: '/staff', tone: 'mint', show: on('staff') },
    { icon: 'book', title: 'Homework', sub: 'Assignments by class', route: '/homework', tone: 'peach', show: on('homework') },
    { icon: 'megaphone', title: 'Announcements', sub: 'Notices for students and staff', route: '/announcements', tone: 'rose', show: on('announcements') },
    { icon: 'calendar-number', title: 'Events', sub: 'Events, holidays, activities', route: '/events', tone: 'sky', show: on('events') },
    { icon: 'medal', title: 'Certificates', sub: 'Issue and print', route: '/certificates', tone: 'peach', show: on('certificates') },
    { icon: 'trending-up', title: 'Promotion', sub: `Move ${terms.students.toLowerCase()} to the next ${terms.parent.toLowerCase()}`, route: '/promotion', tone: 'mint', show: on('promotion') },
    { icon: 'document-text', title: 'Reports', sub: 'View, print, export', route: '/reports', tone: 'lavender', show: on('reports') },
  ] as { icon: string; title: string; sub: string; route: string; tone: Tn; show: boolean }[]).filter((i) => i.show);
  const sys = [
    { icon: 'cloud', title: 'Backup & restore', sub: 'Keep your data safe', route: '/backup', tone: 'sky' as const },
    { icon: 'settings', title: 'Settings', sub: 'Institute, modules, admission form, rules', route: '/settings', tone: 'lavender' as const },
  ];
  return (
    <Screen title="More" subtitle={config.name}>
      <Card flush>{items.map((i, k) => <ListItem key={i.route} last={k === items.length - 1} onPress={() => router.push(i.route as any)} left={<Avatar icon={i.icon as any} tone={i.tone} size={40} />} title={i.title} sub={i.sub} trail={<Muted>›</Muted>} />)}</Card>
      <SectionLabel>System</SectionLabel>
      <Card flush>{sys.map((i, k) => <ListItem key={i.route} last={k === sys.length - 1} onPress={() => router.push(i.route as any)} left={<Avatar icon={i.icon as any} tone={i.tone} size={40} />} title={i.title} sub={i.sub} trail={<Muted>›</Muted>} />)}</Card>
      <Credit />
    </Screen>
  );
}
