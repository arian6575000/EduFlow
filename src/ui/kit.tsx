import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Modal, PanResponder, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Text,
  TextInput, TextInputProps, TextStyle, useWindowDimensions, View, ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '../ctx/AppContext';
import { C, elevation, fontFamily, GRAD, MAX_CONTENT, MIN_TOUCH, RADIUS, radius, shadow, shadowSm, shadowStrong, space, STATUS_COLORS, TONES, Tone, type, TypeKey } from '../lib/theme';
import { haptic } from '../lib/haptics';
import { fmtDate } from '../lib/dates';
import { initials } from '../lib/format';
import { CREDIT } from '../lib/brand';
import { Backdrop, FadeIn, Pressy, tap } from './motion';
import { CalendarPicker, fmtTime, TimePickerBody } from './Calendar';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export const icon = (n: string) => n as IconName;
export { FadeIn, Pressy };

// ---------------------------------------------------------------- Text
interface TProps { children?: React.ReactNode; size?: number; bold?: boolean; color?: string; style?: StyleProp<TextStyle>; center?: boolean; numberOfLines?: number; selectable?: boolean; fit?: boolean; v?: TypeKey }
export function T({ children, size, bold, color = C.ink, style, center, numberOfLines, selectable, fit, v }: TProps) {
  const s = v ? type[v] : null;
  return (
    <Text selectable={selectable} numberOfLines={numberOfLines} adjustsFontSizeToFit={fit} minimumFontScale={fit ? 0.65 : undefined} maxFontSizeMultiplier={1.3}
      style={[{ fontFamily: s ? fontFamily[s.family] : bold ? fontFamily.bold : fontFamily.regular, fontSize: s ? s.fontSize : size ?? 15, lineHeight: s?.lineHeight, letterSpacing: s?.tracking, color, textAlign: center ? 'center' : 'left' }, v === 'overline' && { textTransform: 'uppercase' }, style]}>{children}</Text>
  );
}
export const Muted = (p: TProps) => <T size={13} color={C.faint} {...p} />;

// ---------------------------------------------------------------- Layout
export function Row({ children, style, gap = 10, align = 'center', wrap }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; align?: ViewStyle['alignItems']; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: align, gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export function Card({ children, style, onPress, flush }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; flush?: boolean }) {
  const inner = [styles.card, flush && { paddingVertical: 6, paddingHorizontal: 14 }, style];
  if (onPress) return <Pressy onPress={onPress} scale={0.985} style={inner}>{children}</Pressy>;
  return <View style={inner}>{children}</View>;
}

export function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 18, marginBottom: 10, paddingHorizontal: 4 }}>
      <T size={14} bold color={C.ink} style={{ letterSpacing: -0.1 }}>{children}</T>
      {right}
    </Row>
  );
}

export function KV({ k, v, vColor }: { k: string; v: React.ReactNode; vColor?: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line }} gap={12} align="flex-start">
      <T size={13.5} color={C.faint} style={{ flexShrink: 0 }}>{k}</T>
      {typeof v === 'string' || typeof v === 'number' ? <T bold size={14} color={vColor} style={{ flex: 1, textAlign: 'right' }}>{v}</T> : v}
    </Row>
  );
}
export function Divider() { return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.line }} />; }

// ---------------------------------------------------------------- Buttons
interface BProps { label?: string; icon?: IconName; onPress?: () => void; variant?: 'primary' | 'ghost' | 'danger' | 'soft' | 'dark'; small?: boolean; block?: boolean; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle> }
export function Button({ label, icon: ic, onPress, variant = 'primary', small, block, disabled, loading, style }: BProps) {
  const solid = variant === 'primary' || variant === 'dark';
  const fg = solid ? '#fff' : variant === 'danger' ? C.danger : C.primaryDark;
  const bg = variant === 'danger' ? C.dangerSoft : variant === 'soft' ? C.primarySoft : '#fff';
  const h = small ? 40 : 54; const rad = small ? 14 : 18;
  const content = (
    <Row gap={8} style={{ justifyContent: 'center', minHeight: h, paddingHorizontal: small ? 14 : 18 }}>
      {loading ? <ActivityIndicator size="small" color={fg} /> : ic ? <Ionicons name={ic} size={small ? 18 : 21} color={fg} /> : null}
      {label ? <T bold size={small ? 13.5 : 16} color={fg} center numberOfLines={1}>{label}</T> : null}
    </Row>
  );
  return (
    <Pressy disabled={disabled || loading} onPress={onPress} style={[{ borderRadius: rad, opacity: disabled ? 0.5 : 1 }, block && { flex: 1 }, solid && shadowStrong, style]}>
      {solid ? <LinearGradient colors={variant === 'dark' ? ['#2B1D6B', '#5B3FD0'] : GRAD.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: rad }}>{content}</LinearGradient>
        : <View style={{ borderRadius: rad, backgroundColor: bg, borderWidth: variant === 'ghost' ? 1 : 0, borderColor: C.line }}>{content}</View>}
    </Pressy>
  );
}

export function IconButton({ icon: ic, onPress, color = C.ink, size = 22, style }: { icon: IconName; onPress?: () => void; color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  return <Pressy onPress={onPress} hitSlop={6} style={[styles.iconBtn, style]}><Ionicons name={ic} size={size} color={color} /></Pressy>;
}

export function FAB({ icon: ic = 'add', label, onPress, tab }: { icon?: IconName; label?: string; onPress: () => void; tab?: boolean }) {
  return (
    <Pressy onPress={onPress} style={[styles.fab, { bottom: tab ? 112 : 24 }, shadowStrong]}>
      <LinearGradient colors={GRAD.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabIn}>
        <Ionicons name={ic} size={22} color="#fff" />
        {label ? <T bold size={14.5} color="#fff">{label}</T> : null}
      </LinearGradient>
    </Pressy>
  );
}

// ---------------------------------------------------------------- Screen
interface ScreenProps {
  title?: string; subtitle?: string; back?: boolean; right?: React.ReactNode; children?: React.ReactNode;
  scroll?: boolean; onRefresh?: () => Promise<void> | void; padBottom?: number; edges?: ('top' | 'bottom')[]; fab?: React.ReactNode; header?: React.ReactNode;
  /** Screen is a tab: leave room for the floating tab bar. */
  tab?: boolean;
}
export function Screen({ title, subtitle, back, right, children, scroll = true, onRefresh, padBottom = 40, edges = ['top'], fab, header, tab }: ScreenProps) {
  const [refreshing, setRefreshing] = useState(false);
  const pb = tab ? Math.max(padBottom, 130) : padBottom;
  const body = scroll ? (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: pb, width: '100%', maxWidth: MAX_CONTENT, alignSelf: 'center' }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await onRefresh(); setRefreshing(false); }} tintColor={C.primary} colors={[C.primary]} /> : undefined}>
      {children}
    </ScrollView>
  ) : <View style={{ flex: 1, padding: 16, paddingTop: 4, width: '100%', maxWidth: MAX_CONTENT, alignSelf: 'center' }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop />
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        {(title || back || header) && (
          <View style={{ paddingHorizontal: 16, paddingTop: 2, paddingBottom: 6, width: '100%', maxWidth: MAX_CONTENT, alignSelf: 'center' }}>
            <Row gap={12} style={{ minHeight: 46 }}>
              {back ? <IconButton icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : null}
              <View style={{ flex: 1 }}>
                {subtitle ? <T v="caption" color={C.faint} numberOfLines={1}>{subtitle}</T> : null}
                <T size={back ? 21 : 26} bold numberOfLines={1} style={{ letterSpacing: -0.5, lineHeight: back ? 27 : 32 }}>{title}</T>
              </View>
              {right}
            </Row>
            {header}
          </View>
        )}
        {/* padding behaviour on both platforms: on Android with edge-to-edge the window no longer resizes, so the keyboard would cover inputs */}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{body}</KeyboardAvoidingView>
      </SafeAreaView>
      {fab}
    </View>
  );
}

export function Loading() {
  const { t } = useApp();
  return <View style={{ paddingVertical: 60, alignItems: 'center' }}><ActivityIndicator color={C.primary} /><Muted style={{ marginTop: 10 }}>{t('loading')}</Muted></View>;
}

/** Shimmering placeholder rows shown while a list loads. */
export function Skeleton({ rows = 4 }: { rows?: number }) {
  const v = useRef(new Animated.Value(0.45)).current;
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(v, { toValue: 0.45, duration: 700, useNativeDriver: true })])); a.start(); return () => a.stop(); }, [v]);
  return <>{Array.from({ length: rows }, (_, i) => <Animated.View key={i} style={[styles.card, { height: 72, opacity: v, backgroundColor: '#fff' }]} />)}</>;
}

export function Empty({ icon: ic, title, text, action }: { icon: IconName; title: string; text?: string; action?: React.ReactNode }) {
  const f = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(f, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(f, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true })])); a.start(); return () => a.stop(); }, [f]);
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.xl }}>
      <View style={{ width: 132, height: 132, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: 132, height: 132, borderRadius: 66, backgroundColor: C.primarySoft, opacity: 0.55 }} />
        <View style={{ position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: C.primarySoft }} />
        <Animated.View style={{ transform: [{ translateY: f.interpolate({ inputRange: [0, 1], outputRange: [3, -5] }) }] }}>
          <View style={[{ width: 60, height: 60, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }, elevation.mid]}><Ionicons name={ic} size={30} color={C.primary} /></View>
        </Animated.View>
        <View style={{ position: 'absolute', top: 14, right: 18, width: 10, height: 10, borderRadius: 5, backgroundColor: '#F29BD0' }} />
        <View style={{ position: 'absolute', bottom: 18, left: 14, width: 8, height: 8, borderRadius: 4, backgroundColor: '#7CC4FF' }} />
      </View>
      <T v="heading" center style={{ marginTop: space.lg }}>{title}</T>
      {text ? <T v="body" color={C.faint} center style={{ marginTop: 6, maxWidth: 300 }}>{text}</T> : null}
      {action ? <View style={{ marginTop: space.xl }}>{action}</View> : null}
    </View>
  );
}
export const EmptyState = Empty;

// ---------------------------------------------------------------- Inputs
interface FProps extends Omit<TextInputProps, 'style' | 'onChangeText'> { label?: string; onChangeText?: (v: string) => void; style?: StyleProp<ViewStyle>; hint?: string; required?: boolean; error?: string }
export function Field({ label, style, hint, required, error, multiline, onFocus, onBlur, ...rest }: FProps) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}{required ? <Text style={{ color: C.danger }}> *</Text> : null}</T> : null}
      <TextInput {...rest} multiline={multiline} placeholderTextColor="#8E89AA" onFocus={(e) => { setFocus(true); onFocus?.(e); }} onBlur={(e) => { setFocus(false); onBlur?.(e); }}
        style={[styles.input, multiline && { minHeight: 90, textAlignVertical: 'top' }, focus && styles.inputFocus, !!error && { borderColor: C.danger }]} />
      {error ? <T size={12} color={C.danger} style={{ marginTop: 4 }}>{error}</T> : hint ? <Muted style={{ marginTop: 4 }}>{hint}</Muted> : null}
    </View>
  );
}
export const NumField = (p: FProps) => <Field keyboardType="decimal-pad" {...p} />;

export function Segmented<V extends string>({ items, value, onChange }: { items: [V, string][]; value: V; onChange: (v: V) => void }) {
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const idx = Math.max(0, items.findIndex(([k]) => k === value));
  const seg = w / items.length;
  useEffect(() => { Animated.spring(x, { toValue: idx * seg, speed: 22, bounciness: 3, useNativeDriver: true }).start(); }, [idx, seg, x]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width - 8)} style={[styles.segmented, { flexDirection: 'row' }]} accessibilityRole="tablist">
      {w > 0 ? <Animated.View style={{ position: 'absolute', top: 4, left: 4, width: seg, bottom: 4, borderRadius: 14, backgroundColor: '#fff', ...elevation.low, transform: [{ translateX: x }] }} /> : null}
      {items.map(([v, label]) => (
        <Pressable key={v} onPress={() => { if (v !== value) { haptic.tap(); onChange(v); } }} accessibilityRole="tab" accessibilityState={{ selected: v === value }} style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
          <T v="label" color={v === value ? C.primaryDark : C.faint} center numberOfLines={1} style={v === value ? { fontFamily: fontFamily.semibold } : undefined}>{label}</T>
        </Pressable>
      ))}
    </View>
  );
}

/** Animated on/off switch (replaces the platform Switch so it matches the theme on every phone). */
export function Toggle({ value, onChange, label, disabled }: { value: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => { Animated.spring(x, { toValue: value ? 1 : 0, speed: 24, bounciness: 4, useNativeDriver: true }).start(); }, [value, x]);
  return (
    <Pressable disabled={disabled} onPress={() => { haptic.tap(); onChange(!value); }} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} hitSlop={8}
      style={{ width: 52, height: 32, borderRadius: 16, backgroundColor: value ? C.primary : '#CBC4E3', padding: 3, justifyContent: 'center' }}>
      <Animated.View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }], ...elevation.low }} />
    </Pressable>
  );
}

export function Chips<V extends string>({ items, value, onChange }: { items: [V, string][]; value: V; onChange: (v: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}>
      {items.map(([v, label]) => (
        <Pressy key={v} onPress={() => onChange(v)} scale={0.94} style={[styles.chip, v === value && styles.chipOn]}>
          <T size={13.5} bold color={v === value ? '#fff' : C.soft}>{label}</T>
        </Pressy>
      ))}
    </ScrollView>
  );
}

export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }) {
  return (
    <Row style={styles.search} gap={10}>
      <Ionicons name="search-outline" size={20} color={C.faint} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#A9A5C0" style={{ flex: 1, fontSize: 15, paddingVertical: 13, color: C.ink }} />
      {value ? <Pressable hitSlop={10} onPress={() => onChangeText('')}><Ionicons name="close-circle" size={19} color={C.muted} /></Pressable> : null}
    </Row>
  );
}

export function CheckRow({ label, value, onChange, sub }: { label: string; value: boolean; onChange: (v: boolean) => void; sub?: string }) {
  return (
    <Pressable onPress={() => { tap(); onChange(!value); }}>
      <Row gap={12} style={{ paddingVertical: 11 }}>
        <View style={[styles.check, value && { backgroundColor: C.primary, borderColor: C.primary }]}>{value ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}</View>
        <View style={{ flex: 1 }}><T bold size={14.5}>{label}</T>{sub ? <Muted>{sub}</Muted> : null}</View>
      </Row>
    </Pressable>
  );
}

export function SwitchRow({ label, sub, value, onChange, disabled, last }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; last?: boolean }) {
  return (
    <Row gap={12} style={{ paddingVertical: 12, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: C.line, opacity: disabled ? 0.55 : 1 }}>
      <View style={{ flex: 1 }}><T bold size={14.5}>{label}</T>{sub ? <Muted>{sub}</Muted> : null}</View>
      <Toggle value={value} onChange={onChange} disabled={disabled} label={label} />
    </Row>
  );
}

// ---------------------------------------------------------------- Date + time (custom, themed)
function PickerShell({ label, text, placeholder, icon: ic, onOpen, onClear, required, hasValue }: { label?: string; text: string; placeholder: string; icon: IconName; onOpen: () => void; onClear?: () => void; required?: boolean; hasValue: boolean }) {
  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}{required ? <Text style={{ color: C.danger }}> *</Text> : null}</T> : null}
      <Pressy onPress={onOpen} haptic={false} scale={0.985} style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 }]}>
        <Ionicons name={ic} size={20} color={C.primary} />
        <T size={15} color={hasValue ? C.ink : '#A9A5C0'} style={{ flex: 1 }} numberOfLines={1}>{hasValue ? text : placeholder}</T>
        {onClear && hasValue ? <Pressable hitSlop={10} onPress={onClear}><Ionicons name="close-circle" size={19} color={C.muted} /></Pressable> : null}
      </Pressy>
    </View>
  );
}

export function DateField({ label, value, onChange, clearable, required }: { label?: string; value: string; onChange: (v: string) => void; clearable?: boolean; required?: boolean }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PickerShell label={label} text={fmtDate(value, true)} placeholder={t('pickDate')} icon="calendar-outline" hasValue={!!value} onOpen={() => setOpen(true)} onClear={clearable ? () => onChange('') : undefined} required={required} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={label || t('pickDate')}>
        <CalendarPicker value={value} onPick={(v) => { onChange(v); setOpen(false); }} />
        <Row style={{ marginTop: 10 }}>
          <Button block small variant="soft" label="Today" onPress={() => { const d = new Date(); onChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); setOpen(false); }} />
          {clearable ? <Button block small variant="ghost" label="Clear" onPress={() => { onChange(''); setOpen(false); }} /> : null}
        </Row>
      </Sheet>
    </>
  );
}

/** Time of day, stored as 24-hour "HH:MM". */
export function TimeField({ label, value, onChange, required, clearable }: { label?: string; value: string; onChange: (v: string) => void; required?: boolean; clearable?: boolean }) {
  const [open, setOpen] = useState(false);
  const [tmp, setTmp] = useState(value || '09:00');
  return (
    <>
      <PickerShell label={label} text={fmtTime(value)} placeholder="Select time" icon="time-outline" hasValue={!!fmtTime(value)} onOpen={() => { setTmp(value || '09:00'); setOpen(true); }} onClear={clearable ? () => onChange('') : undefined} required={required} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={label || 'Select time'} scroll>
        <TimePickerBody value={tmp} onChange={setTmp} />
        <Button style={{ marginTop: 16 }} label="Set time" icon="checkmark" onPress={() => { onChange(tmp); setOpen(false); }} />
      </Sheet>
    </>
  );
}

export interface Option { value: string; label: string; sub?: string; group?: string }
export function SelectField({ label, value, options, onChange, placeholder, searchable, footer, required, disabled }: {
  label?: string; value: string; options: Option[]; onChange: (v: string) => void; placeholder?: string; searchable?: boolean; footer?: React.ReactNode; required?: boolean; disabled?: boolean;
}) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const cur = options.find((o) => o.value === value);
  const list = useMemo(() => (q.trim() ? options.filter((o) => `${o.label} ${o.sub || ''}`.toLowerCase().includes(q.trim().toLowerCase())) : options), [options, q]);
  let lastGroup: string | undefined;
  return (
    <View style={{ marginBottom: 14, flex: 1, opacity: disabled ? 0.6 : 1 }}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}{required ? <Text style={{ color: C.danger }}> *</Text> : null}</T> : null}
      <Pressy disabled={disabled} haptic={false} scale={0.985} onPress={() => { setQ(''); setOpen(true); }} style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 13 }]}>
        <T size={15} color={cur ? C.ink : '#A9A5C0'} style={{ flex: 1 }} numberOfLines={1}>{cur ? cur.label : placeholder || t('select')}</T>
        <Ionicons name="chevron-down" size={19} color={C.primary} />
      </Pressy>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label} scroll>
        {searchable ? <SearchBar value={q} onChangeText={setQ} placeholder={t('search')} /> : null}
        {list.map((o) => {
          const header = o.group && o.group !== lastGroup ? <Muted key={`g-${o.group}`} style={{ fontWeight: '700', paddingTop: 12, paddingBottom: 2 }}>{o.group}</Muted> : null;
          lastGroup = o.group;
          const on = o.value === value;
          return (
            <React.Fragment key={o.value}>
              {header}
              <Pressy haptic={false} scale={0.99} onPress={() => { onChange(o.value); setOpen(false); }} style={[{ paddingVertical: 13, paddingHorizontal: 14, borderRadius: 16, marginTop: 6, borderWidth: 1, borderColor: on ? C.primary : C.line, backgroundColor: on ? C.primarySoft : '#fff' }]}>
                <Row gap={8} style={{ justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}><T size={15} bold={on} color={on ? C.primaryDark : C.ink}>{o.label}</T>{o.sub ? <Muted>{o.sub}</Muted> : null}</View>
                  {on ? <Ionicons name="checkmark-circle" size={20} color={C.primary} /> : null}
                </Row>
              </Pressy>
            </React.Fragment>
          );
        })}
        {!list.length ? <Muted style={{ paddingVertical: 20 }} center>{t('noMatches')}</Muted> : null}
        {footer}
      </Sheet>
    </View>
  );
}

// ---------------------------------------------------------------- Sheet
export function Sheet({ visible, onClose, title, children, footer, tall }: { visible: boolean; onClose: () => void; title?: string; children?: React.ReactNode; scroll?: boolean; footer?: React.ReactNode; tall?: boolean }) {
  const insets = useSafeAreaInsets();
  const H = useWindowDimensions().height;
  const y = useRef(new Animated.Value(H)).current;
  const [mounted, setMounted] = useState(visible);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (visible) { setMounted(true); y.setValue(H); Animated.timing(y, { toValue: 0, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }
    else if (mounted) Animated.timing(y, { toValue: H, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setMounted(false));
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (g.dy > 0) y.setValue(g.dy); },
    onPanResponderRelease: (_, g) => { if (g.dy > 110 || g.vy > 0.9) close.current(); else Animated.spring(y, { toValue: 0, speed: 20, bounciness: 4, useNativeDriver: true }).start(); },
  })).current;
  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      {/* padding behaviour lifts the whole sheet above the keyboard (Android edge-to-edge does not resize the window) */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(27,21,56,0.45)', opacity: y.interpolate({ inputRange: [0, H], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
        </Animated.View>
        <Animated.View accessibilityViewIsModal style={[{ width: '100%', maxWidth: 640, alignSelf: 'center', maxHeight: tall ? H * 0.94 : H * 0.88, backgroundColor: '#FFFFFF', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, transform: [{ translateY: y }] }, elevation.high]}>
          <View {...pan.panHandlers} style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 6 }}>
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: '#CBC4E3' }} />
            {title ? <T v="heading" style={{ marginTop: space.md }}>{title}</T> : null}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: footer ? space.md : insets.bottom + space.lg }}>{children}</ScrollView>
          {footer ? <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: insets.bottom + space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line }}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Credit({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ alignItems: 'center', paddingVertical: 14 }, style]}><Text selectable style={{ fontFamily: fontFamily.regular, fontSize: 11.5, color: C.faint, letterSpacing: 0.3 }}>{`Developed by ${CREDIT}`}</Text></View>;
}

// ---------------------------------------------------------------- Display bits
export function Badge({ status, label, tone }: { status?: string; label: string; tone?: Tone }) {
  const c = tone ? { fg: TONES[tone].fg, bg: TONES[tone].bg } : STATUS_COLORS[status || 'open'] || STATUS_COLORS.inactive;
  return <View style={{ backgroundColor: c.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 11, alignSelf: 'flex-start' }}><T size={11.5} bold color={c.fg}>{label}</T></View>;
}

export function Avatar({ text, name, icon: ic, size = 44, tone = 'lavender' }: { text?: string; name?: string; icon?: IconName; size?: number; tone?: Tone }) {
  const tn = TONES[tone];
  return (
    <View style={[styles.round(size), { backgroundColor: tn.bg, borderRadius: size * 0.36 }]}>
      {ic ? <Ionicons name={ic} size={Math.round(size * 0.48)} color={tn.fg} /> : <Text allowFontScaling={false} style={{ color: tn.fg, fontFamily: fontFamily.bold, fontSize: size * 0.38 }}>{text ?? initials(name)}</Text>}
    </View>
  );
}

/** Standalone rounded list row card (use inside a loop for separate cards). */
export function ListItem({ title, sub, sub2, left, trail, onPress, last }: { title: React.ReactNode; sub?: React.ReactNode; sub2?: React.ReactNode; left?: React.ReactNode; trail?: React.ReactNode; onPress?: () => void; last?: boolean }) {
  const inner = (
    <Row gap={12} style={{ paddingVertical: 12, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: C.line }}>
      {left}
      <View style={{ flex: 1 }}>
        {typeof title === 'string' ? <T bold size={15} numberOfLines={1}>{title}</T> : title}
        {sub ? (typeof sub === 'string' ? <Muted numberOfLines={1}>{sub}</Muted> : sub) : null}
        {sub2 ? (typeof sub2 === 'string' ? <Muted numberOfLines={1}>{sub2}</Muted> : sub2) : null}
      </View>
      {trail ? <View style={{ alignItems: 'flex-end' }}>{trail}</View> : null}
    </Row>
  );
  return onPress ? <Pressy onPress={onPress} scale={0.985} haptic={false}>{inner}</Pressy> : inner;
}

export function StatCard({ icon: ic, tone, value, label, onPress }: { icon: IconName; tone: Tone; value: string | number; label: string; onPress?: () => void }) {
  const tn = TONES[tone];
  return (
    <Card onPress={onPress} style={{ flexBasis: '47%', flexGrow: 1, marginBottom: 0 }}>
      <View style={[styles.round(40), { backgroundColor: tn.bg, borderRadius: 14 }]}><Ionicons name={ic} size={20} color={tn.fg} /></View>
      <T bold size={24} style={{ marginTop: 12, letterSpacing: -0.6 }} numberOfLines={1}>{String(value)}</T>
      <Muted numberOfLines={1}>{label}</Muted>
    </Card>
  );
}

export function Hero({ label, value, hint, danger }: { label: string; value: string; hint?: string; danger?: boolean }) {
  return (
    <LinearGradient colors={danger ? ['#FFE3EC', '#FFD0E0'] : GRAD.deep} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: RADIUS.tile, padding: 20, marginBottom: 12 }, shadow]}>
      <T size={13} bold color={danger ? '#7A2142' : 'rgba(255,255,255,0.85)'}>{label}</T>
      <T bold size={34} color={danger ? '#5E1631' : '#fff'} style={{ marginTop: 2, letterSpacing: -1 }}>{value}</T>
      {hint ? <T size={12.5} color={danger ? '#7A2142' : 'rgba(255,255,255,0.8)'} style={{ marginTop: 4 }}>{hint}</T> : null}
    </LinearGradient>
  );
}

export function ProgressBar({ value, color = C.primary, height = 8 }: { value: number; color?: string; height?: number }) {
  const w = Math.max(0, Math.min(100, value));
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: w, duration: 700, useNativeDriver: false }).start(); }, [v, w]);
  return <View style={{ height, borderRadius: height, backgroundColor: C.primarySoft, overflow: 'hidden' }}><Animated.View style={{ width: v.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), height, borderRadius: height, backgroundColor: color }} /></View>;
}

export const Grid = ({ children }: { children?: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>{children}</View>;

// ---------------------------------------------------------------- styles
const styles = {
  card: { backgroundColor: C.card, borderRadius: RADIUS.card, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#F1EDFB', ...shadow } as ViewStyle,
  iconBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F1EDFB', alignItems: 'center', justifyContent: 'center', ...shadowSm } as ViewStyle,
  input: { backgroundColor: '#fff', borderRadius: RADIUS.input, borderWidth: 1.5, borderColor: '#E8E3F7', paddingHorizontal: 15, paddingVertical: 13, fontSize: 15.5, color: C.ink, fontFamily: fontFamily.regular } as TextStyle,
  inputFocus: { borderColor: C.primary, backgroundColor: '#FCFBFF' } as TextStyle,
  segmented: { backgroundColor: '#E9E4FA', borderRadius: 18, padding: 4, marginBottom: 12 } as ViewStyle,
  segBtn: { flex: 1, paddingVertical: 11, borderRadius: 14, justifyContent: 'center' } as ViewStyle,
  segActive: { backgroundColor: '#fff', ...shadowSm } as ViewStyle,
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EDE9F8' } as ViewStyle,
  chipOn: { backgroundColor: C.primary, borderColor: C.primary } as ViewStyle,
  search: { backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, marginBottom: 12, borderWidth: 1, borderColor: '#EDE9F8', ...shadowSm } as ViewStyle,
  check: { width: 26, height: 26, borderRadius: 9, borderWidth: 2, borderColor: '#CFCAE3', alignItems: 'center', justifyContent: 'center' } as ViewStyle,
  overlay: { flex: 1, backgroundColor: 'rgba(27,21,56,0.45)' } as ViewStyle,
  sheet: { backgroundColor: '#F8F6FF', borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, padding: 18, paddingTop: 10 } as ViewStyle,
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: 'rgba(27,21,56,0.18)', marginBottom: 12 } as ViewStyle,
  fab: { position: 'absolute', right: 18, borderRadius: 28 } as ViewStyle,
  fabIn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, height: 56, borderRadius: 28 } as ViewStyle,
  round: (s: number): ViewStyle => ({ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }),
};


// ---------------------------------------------------------------- StoneLine-style building blocks
export function IconTile({ icon: ic, color, size = 40 }: { icon: IconName; color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: color + '24', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={ic} size={size * 0.5} color={color} /></View>;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xxl, marginBottom: space.md }}>
      <T v="heading">{title}</T>
      {action ? <Pressy onPress={onAction} haptic={false} hitSlop={10} style={{ minHeight: MIN_TOUCH, justifyContent: 'center' }}><T v="label" color={C.primary}>{action}</T></Pressy> : null}
    </View>
  );
}

/** Small summary tile: icon, big value, label. Three of them sit in a row on Home. */
export function StatTile({ label, value, tone, icon: ic, onPress, sub }: { label: string; value: string; tone?: string; icon?: IconName; onPress?: () => void; sub?: string }) {
  return (
    <Card onPress={onPress} style={{ flex: 1, gap: 4, padding: space.md, marginBottom: 0 }}>
      {ic ? <Ionicons name={ic} size={20} color={tone ?? C.primary} /> : null}
      <T v="heading" numberOfLines={1} fit color={tone}>{value}</T>
      <T v="caption" color={C.faint} numberOfLines={1}>{label}</T>
      {sub ? <T v="caption" color={C.faint} numberOfLines={1}>{sub}</T> : null}
    </Card>
  );
}

/** Gradient hero surface with soft decorative circles. */
export function HeroCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={['#2B1D6B', '#5B3FD0', '#7C5FEA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: radius.xl, padding: space.xl, overflow: 'hidden' }, elevation.mid, style]}>
      <View pointerEvents="none" style={{ position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.09)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: 30, bottom: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(242,155,208,0.18)' }} />
      {children}
    </LinearGradient>
  );
}

/** Counts up to `value` whenever it changes. */
export function AnimatedNumber({ value, format = (n: number) => String(Math.round(n)), v = 'title', color, duration = 800, style }: { value: number; format?: (n: number) => string; v?: TypeKey; color?: string; duration?: number; style?: StyleProp<TextStyle> }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const a = new Animated.Value(0);
    const id = a.addListener(({ value: p }) => setShown(from.current + (value - from.current) * p));
    Animated.timing(a, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(({ finished }) => { if (finished) { from.current = value; setShown(value); } });
    return () => { a.removeListener(id); from.current = value; };
  }, [value, duration]);
  return <T v={v} color={color} style={[{ fontVariant: ['tabular-nums'] }, style]}>{format(shown)}</T>;
}

/** Compact - / value / + control. */
export function Stepper({ value, onChange, min, max, label }: { value: number; onChange: (v: number) => void; min: number; max: number; label: string }) {
  return (
    <View accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEEAF8', borderRadius: radius.pill }}>
      <IconButton icon="remove" size={20} onPress={() => onChange(Math.max(min, value - 1))} style={{ backgroundColor: 'transparent', borderWidth: 0, elevation: 0, shadowOpacity: 0 }} />
      <T v="bodyStrong" center style={{ minWidth: 28, fontVariant: ['tabular-nums'] }}>{value}</T>
      <IconButton icon="add" size={20} onPress={() => onChange(Math.min(max, value + 1))} style={{ backgroundColor: 'transparent', borderWidth: 0, elevation: 0, shadowOpacity: 0 }} />
    </View>
  );
}

/** Swipe right -> onRight, swipe left -> onLeft. Past the threshold the action fires with haptics. */
export function SwipeRow({ children, onRight, onLeft, rightLabel = 'Call', leftLabel = 'WhatsApp', rightIcon = 'call', leftIcon = 'logo-whatsapp', rightColor = '#1B5FB0', leftColor = '#0F7A55' }: {
  children: React.ReactNode; onRight?: () => void; onLeft?: () => void; rightLabel?: string; leftLabel?: string; rightIcon?: IconName; leftIcon?: IconName; rightColor?: string; leftColor?: string;
}) {
  const x = useRef(new Animated.Value(0)).current;
  const armed = useRef(false);
  const cb = useRef({ onRight, onLeft }); cb.current = { onRight, onLeft };
  const TH = 88;
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderMove: (_, g) => {
      const dx = (g.dx > 0 && !cb.current.onRight) || (g.dx < 0 && !cb.current.onLeft) ? g.dx * 0.15 : g.dx;
      x.setValue(Math.max(-140, Math.min(140, dx)));
      const now = Math.abs(dx) > TH; if (now && !armed.current) haptic.light(); armed.current = now;
    },
    onPanResponderRelease: (_, g) => {
      const fire = Math.abs(g.dx) > TH; const right = g.dx > 0;
      Animated.spring(x, { toValue: 0, speed: 20, bounciness: 6, useNativeDriver: true }).start(); armed.current = false;
      if (fire) { haptic.medium(); (right ? cb.current.onRight : cb.current.onLeft)?.(); }
    },
    onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
  })).current;
  const layer = (side: 'l' | 'r', color: string, ic: IconName, label: string) => (
    <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, marginBottom: 10, borderRadius: 24, backgroundColor: color, justifyContent: 'center', alignItems: side === 'l' ? 'flex-start' : 'flex-end', paddingHorizontal: space.xl, opacity: x.interpolate({ inputRange: side === 'l' ? [0, 30] : [-30, 0], outputRange: side === 'l' ? [0, 1] : [1, 0], extrapolate: 'clamp' }) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{side === 'r' ? <T v="label" color="#fff">{label}</T> : null}<Ionicons name={ic} size={22} color="#fff" />{side === 'l' ? <T v="label" color="#fff">{label}</T> : null}</View>
    </Animated.View>
  );
  return (
    <View>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>{layer('l', rightColor, rightIcon, rightLabel)}{layer('r', leftColor, leftIcon, leftLabel)}</View>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>
    </View>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) { return <Skeleton rows={rows} />; }
