import React from 'react';
import { Image, View } from 'react-native';
import { Avatar } from './kit';
import { photoUri } from '../lib/photos';
import type { Tone } from '../lib/theme';

export function PhotoAvatar({ photo, name, size = 44, tone }: { photo?: string; name?: string; size?: number; tone?: Tone }) {
  if (photo) {
    let uri = '';
    try { uri = photoUri(photo); } catch { uri = ''; }
    if (uri) return <View style={{ width: size, height: size, borderRadius: size * 0.34, overflow: 'hidden' }}><Image source={{ uri }} style={{ width: size, height: size }} /></View>;
  }
  return <Avatar name={name} size={size} tone={tone} />;
}
