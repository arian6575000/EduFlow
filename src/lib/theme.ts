import { Platform } from 'react-native';
export * from './palette';
import { C } from './palette';

// Soft lavender shadows. Only put them on views with an opaque background.
export const shadow = Platform.select({
  android: { shadowColor: '#5B3FD0', elevation: 3 },
  default: { shadowColor: '#5B3FD0', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
}) as { shadowColor: string; elevation?: number; shadowOpacity?: number; shadowRadius?: number; shadowOffset?: { width: number; height: number } };
export const shadowSm = Platform.select({
  android: { shadowColor: '#5B3FD0', elevation: 1 },
  default: { shadowColor: '#5B3FD0', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
}) as typeof shadow;
export const shadowStrong = Platform.select({
  android: { shadowColor: '#5B3FD0', elevation: 8 },
  default: { shadowColor: '#5B3FD0', shadowOpacity: 0.32, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
}) as typeof shadow;
