import React from 'react';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { availableReports } from '../../config/engine';
import { Avatar, Card, ListItem, Muted, Screen } from '../../ui/kit';

export default function Reports() {
  const { config } = useApp();
  const list = availableReports(config);
  return (
    <Screen title="Reports" subtitle="View, print or export as PDF / CSV" back>
      <Card flush>{list.map((r, i) => <ListItem key={r.id} last={i === list.length - 1} onPress={() => router.push(`/reports/${r.id}` as any)} left={<Avatar icon={r.icon as any} size={40} />} title={r.label} sub={r.description} trail={<Muted>›</Muted>} />)}</Card>
    </Screen>
  );
}
