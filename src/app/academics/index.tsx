import React from 'react';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Avatar, Card, ListItem, Muted, Screen } from '../../ui/kit';

export default function AcademicsHub() {
  const { config, terms } = useApp();
  const rows = [
    { icon: 'calendar', title: `${terms.session}s`, sub: 'Academic periods', route: '/academics/sessions', tone: 'lavender' as const },
    { icon: 'albums', title: config.structure.useChildren ? `${terms.parents} & ${terms.children}` : terms.parents, sub: 'Structure, teachers, capacity, default fee plan', route: '/academics/units', tone: 'mint' as const },
    { icon: 'book', title: 'Subjects', sub: 'Subject list for exams and timetable', route: '/academics/subjects', tone: 'peach' as const },
    ...(config.modules.timetable ? [{ icon: 'time', title: 'Timetable', sub: 'Weekly schedule', route: '/academics/timetable', tone: 'sky' as const }] : []),
    ...(config.modules.promotion ? [{ icon: 'trending-up', title: 'Promotion', sub: `Move ${terms.students.toLowerCase()} to the next ${terms.parent.toLowerCase()}`, route: '/promotion', tone: 'rose' as const }] : []),
  ];
  return (
    <Screen title="Academics" subtitle="Organise how your institute teaches" back>
      <Card flush>{rows.map((r, i) => <ListItem key={r.route} last={i === rows.length - 1} onPress={() => router.push(r.route as any)} left={<Avatar icon={r.icon as any} tone={r.tone} size={40} />} title={r.title} sub={r.sub} trail={<Muted>›</Muted>} />)}</Card>
    </Screen>
  );
}
