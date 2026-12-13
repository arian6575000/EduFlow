import React from 'react';
import { Avatar, Card, Muted, Row, T } from './kit';
import { View } from 'react-native';

export function Locked({ what }: { what?: string }) {
  return (
    <Card>
      <Row gap={12}>
        <Avatar icon="lock-closed" tone="peach" />
        <View style={{ flex: 1 }}><T bold>{what ? `${what}: ` : ''}Not included in your license</T><Muted>Contact your provider to enable this feature.</Muted></View>
      </Row>
    </Card>
  );
}
