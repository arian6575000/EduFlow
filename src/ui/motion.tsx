import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C } from '../lib/theme';
import { splitPressyStyle } from '../lib/pressyStyle';

export const tap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };

/** Pressable that gently shrinks while pressed (native driver, cheap on budget phones). */
export function Pressy({ children, style, scale = 0.97, haptic = true, onPress, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; scale?: number; haptic?: boolean; children?: React.ReactNode }) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x: number) => Animated.spring(v, { toValue: x, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  const { outer, inner } = splitPressyStyle((StyleSheet.flatten(style) || {}) as Record<string, any>);
  return (
    <Pressable {...rest} style={outer} onPressIn={() => to(scale)} onPressOut={() => to(1)} onPress={(e) => { if (haptic) tap(); onPress?.(e); }}>
      <Animated.View style={[inner, { flexGrow: 1, transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Fade + rise on mount. Use `index` to stagger lists (capped so long lists do not feel slow). */
export function FadeIn({ children, index = 0, style }: { children: React.ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 380, delay: Math.min(index, 8) * 45, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [v, index]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{children}</Animated.View>;
}

/** Soft lavender / pink / blue glow behind every screen (radial gradients, no blur needed). */
export function Backdrop() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="a" cx="0%" cy="0%" rx="85%" ry="38%"><Stop offset="0" stopColor="#D3C3FF" stopOpacity="0.95" /><Stop offset="1" stopColor="#D3C3FF" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="b" cx="100%" cy="16%" rx="70%" ry="30%"><Stop offset="0" stopColor="#FFD3EA" stopOpacity="0.85" /><Stop offset="1" stopColor="#FFD3EA" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="c" cx="5%" cy="100%" rx="90%" ry="38%"><Stop offset="0" stopColor="#C4E0FF" stopOpacity="0.9" /><Stop offset="1" stopColor="#C4E0FF" stopOpacity="0" /></RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#a)" /><Rect width="100%" height="100%" fill="url(#b)" /><Rect width="100%" height="100%" fill="url(#c)" />
      </Svg>
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
/** Circular progress ring that animates from empty to `value` (0-100). */
export function Ring({ value, size = 84, stroke = 10, color = C.primary, track = '#E6DFFB', children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: Math.max(0, Math.min(100, value)), duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [v, value]);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${c}`} strokeDashoffset={v.interpolate({ inputRange: [0, 100], outputRange: [c, 0] }) as any} />
      </Svg>
      {children}
    </View>
  );
}

/** Smooth line chart with a soft fill under it. */
export function Spark({ values, width = 130, height = 48, color = C.success }: { values: number[]; width?: number; height?: number; color?: string }) {
  const pts = values.length > 1 ? values : [0, ...values, 0];
  const max = Math.max(...pts, 1), min = Math.min(...pts, 0);
  const x = (i: number) => (i / (pts.length - 1)) * (width - 8) + 2;
  const y = (v: number) => height - 6 - ((v - min) / (max - min || 1)) * (height - 14);
  let d = `M${x(0)} ${y(pts[0])}`;
  for (let i = 1; i < pts.length; i++) { const cx = (x(i - 1) + x(i)) / 2; d += ` C${cx} ${y(pts[i - 1])} ${cx} ${y(pts[i])} ${x(i)} ${y(pts[i])}`; }
  const last = pts.length - 1;
  return (
    <Svg width={width} height={height}>
      <Defs><SvgGrad id="sg" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity="0.3" /><Stop offset="1" stopColor={color} stopOpacity="0" /></SvgGrad></Defs>
      <Path d={`${d} L${x(last)} ${height} L${x(0)} ${height} Z`} fill="url(#sg)" />
      <Path d={d} stroke={color} strokeWidth={3.2} strokeLinecap="round" fill="none" />
      <Circle cx={x(last)} cy={y(pts[last])} r={4.5} fill={color} />
    </Svg>
  );
}

/** Mini bars that grow in. The highlighted bar uses the accent colour. */
export function MiniBars({ values, highlight, height = 84, width = 132, labels }: { values: number[]; highlight: number; height?: number; width?: number; labels?: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 700, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [v]);
  const max = Math.max(...values, 1);
  return (
    <View style={{ width }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 6 }}>
        {values.map((n, i) => (
          <Animated.View key={i} style={{ flex: 1, borderRadius: 7, backgroundColor: i === highlight ? '#7DE3B5' : 'rgba(255,255,255,0.28)', height: v.interpolate({ inputRange: [0, 1], outputRange: [4, Math.max(8, (n / max) * height)] }) }} />
        ))}
      </View>
      {labels ? <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>{labels.split('').map((l, i) => <View key={i} style={{ flex: 1 }}><Text style={{ textAlign: 'center', fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.78)' }}>{l}</Text></View>)}</View> : null}
    </View>
  );
}
