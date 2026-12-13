import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Switch, Text,
  TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useApp } from '../ctx/AppContext';
import { C, shadow, shadowSm, STATUS_COLORS, TONES, Tone } from '../lib/theme';
import { fmtDate, parseYmd, ymd } from '../lib/dates';
import { initials } from '../lib/format';
import { CREDIT } from '../lib/brand';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export const icon = (n: string) => n as IconName;

// ---------------------------------------------------------------- Text
interface TProps { children?: React.ReactNode; size?: number; bold?: boolean; color?: string; style?: StyleProp<TextStyle>; center?: boolean; numberOfLines?: number; selectable?: boolean }
export function T({ children, size = 15, bold, color = C.ink, style, center, numberOfLines, selectable }: TProps) {
  return <Text selectable={selectable} numberOfLines={numberOfLines} style={[{ fontSize: size, color, textAlign: center ? 'center' : 'left', fontWeight: bold ? '700' : '400' }, style]}>{children}</Text>;
}
export const Muted = (p: TProps) => <T size={13} color={C.faint} {...p} />;

// ---------------------------------------------------------------- Layout
export function Row({ children, style, gap = 10, align = 'center', wrap }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; align?: ViewStyle['alignItems']; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: align, gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export function Card({ children, style, onPress, flush }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; flush?: boolean }) {
  const inner = [styles.card, flush && { paddingVertical: 4 }, style];
  if (onPress) return <Pressable onPress={onPress} android_ripple={{ color: 'rgba(107,78,230,0.10)' }} style={({ pressed }) => [inner, pressed && { backgroundColor: C.primarySoft }]}>{children}</Pressable>;
  return <View style={inner}>{children}</View>;
}

export function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 16, marginBottom: 8, paddingHorizontal: 4 }}>
      <T size={13} bold color={C.faint} style={{ letterSpacing: 0.4, textTransform: 'uppercase' }}>{children}</T>
      {right}
    </Row>
  );
}

export function KV({ k, v, vColor }: { k: string; v: React.ReactNode; vColor?: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line }} gap={12} align="flex-start">
      <T size={13.5} color={C.faint} style={{ flexShrink: 0 }}>{k}</T>
      {typeof v === 'string' || typeof v === 'number' ? <T bold size={14} color={vColor} style={{ flex: 1, textAlign: 'right' }}>{v}</T> : v}
    </Row>
  );
}
export function Divider() { return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.line }} />; }

// ---------------------------------------------------------------- Buttons
interface BProps { label?: string; icon?: IconName; onPress?: () => void; variant?: 'primary' | 'ghost' | 'danger' | 'soft'; small?: boolean; block?: boolean; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle> }
export function Button({ label, icon: ic, onPress, variant = 'primary', small, block, disabled, loading, style }: BProps) {
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? C.danger : C.primary;
  const bg = variant === 'primary' ? C.primary : variant === 'danger' ? C.dangerSoft : variant === 'soft' ? C.primarySoft : '#fff';
  return (
    <Pressable disabled={disabled || loading} onPress={onPress} android_ripple={{ color: 'rgba(255,255,255,0.25)' }}
      style={({ pressed }) => [{ borderRadius: small ? 12 : 14, overflow: 'hidden', opacity: disabled ? 0.5 : 1, backgroundColor: pressed && variant === 'primary' ? C.primaryDark : bg, minHeight: small ? 38 : 48, justifyContent: 'center', paddingHorizontal: small ? 14 : 18, borderWidth: variant === 'ghost' ? 1 : 0, borderColor: C.line }, block && { flex: 1 }, style]}>
      <Row gap={8} style={{ justifyContent: 'center' }}>
        {loading ? <ActivityIndicator size="small" color={fg} /> : ic ? <Ionicons name={ic} size={small ? 16 : 19} color={fg} /> : null}
        {label ? <T bold size={small ? 13 : 15} color={fg} center numberOfLines={1}>{label}</T> : null}
      </Row>
    </Pressable>
  );
}

export function IconButton({ icon: ic, onPress, color = C.ink, size = 20, style }: { icon: IconName; onPress?: () => void; color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} android_ripple={{ color: 'rgba(107,78,230,0.15)', radius: 22 }} style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: C.primarySoft }, style]}>
      <Ionicons name={ic} size={size} color={color} />
    </Pressable>
  );
}

export function FAB({ icon: ic = 'add', label, onPress }: { icon?: IconName; label?: string; onPress: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.fab, { bottom: 16 + (insets.bottom > 0 ? 0 : 0) }, pressed && { backgroundColor: C.primaryDark }]}>
      <Ionicons name={ic} size={22} color="#fff" />
      {label ? <T bold size={14} color="#fff">{label}</T> : null}
    </Pressable>
  );
}

// ---------------------------------------------------------------- Screen
interface ScreenProps {
  title?: string; subtitle?: string; back?: boolean; right?: React.ReactNode; children?: React.ReactNode;
  scroll?: boolean; onRefresh?: () => Promise<void> | void; padBottom?: number; edges?: ('top' | 'bottom')[]; fab?: React.ReactNode; header?: React.ReactNode;
}
export function Screen({ title, subtitle, back, right, children, scroll = true, onRefresh, padBottom = 40, edges = ['top'], fab, header }: ScreenProps) {
  const [refreshing, setRefreshing] = useState(false);
  const body = scroll ? (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: padBottom }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await onRefresh(); setRefreshing(false); }} tintColor={C.primary} colors={[C.primary]} /> : undefined}>
      {children}
    </ScrollView>
  ) : <View style={{ flex: 1, padding: 16, paddingTop: 8 }}>{children}</View>;
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: C.bg }}>
      {(title || back || header) && (
        <LinearGradient colors={[C.headerFrom, C.headerTo]} style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 12 }}>
          <Row gap={10} style={{ minHeight: 46 }}>
            {back ? <IconButton icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : null}
            <View style={{ flex: 1 }}>
              {subtitle ? <Muted style={{ fontWeight: '600' }} numberOfLines={1}>{subtitle}</Muted> : null}
              <T size={22} bold numberOfLines={1}>{title}</T>
            </View>
            {right}
          </Row>
          {header}
        </LinearGradient>
      )}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{body}</KeyboardAvoidingView>
      {fab}
    </SafeAreaView>
  );
}

export function Loading() {
  const { t } = useApp();
  return <View style={{ paddingVertical: 60, alignItems: 'center' }}><ActivityIndicator color={C.primary} /><Muted style={{ marginTop: 10 }}>{t('loading')}</Muted></View>;
}

export function Empty({ icon: ic, title, text, action }: { icon: IconName; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
      <View style={[styles.round(54), { backgroundColor: C.primarySoft }]}><Ionicons name={ic} size={25} color={C.primary} /></View>
      <T bold size={16} center style={{ marginTop: 12 }}>{title}</T>
      {text ? <T size={13.5} color={C.faint} center style={{ marginTop: 4 }}>{text}</T> : null}
      {action ? <View style={{ marginTop: 14 }}>{action}</View> : null}
    </Card>
  );
}

// ---------------------------------------------------------------- Inputs
interface FProps extends Omit<TextInputProps, 'style' | 'onChangeText'> { label?: string; onChangeText?: (v: string) => void; style?: StyleProp<ViewStyle>; hint?: string; required?: boolean; error?: string }
export function Field({ label, style, hint, required, error, multiline, ...rest }: FProps) {
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}{required ? <Text style={{ color: C.danger }}> *</Text> : null}</T> : null}
      <TextInput {...rest} multiline={multiline} placeholderTextColor="#B2AFC4" style={[styles.input, multiline && { minHeight: 84, textAlignVertical: 'top' }, !!error && { borderColor: C.danger }]} />
      {error ? <T size={12} color={C.danger} style={{ marginTop: 4 }}>{error}</T> : hint ? <Muted style={{ marginTop: 4 }}>{hint}</Muted> : null}
    </View>
  );
}
export const NumField = (p: FProps) => <Field keyboardType="decimal-pad" {...p} />;

export function Segmented<V extends string>({ items, value, onChange }: { items: [V, string][]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={[styles.segmented, { flexDirection: 'row' }]}>
      {items.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} style={[styles.segBtn, v === value && styles.segActive]}>
          <T size={13} bold={v === value} color={v === value ? C.primary : C.soft} center numberOfLines={1}>{label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Chips<V extends string>({ items, value, onChange }: { items: [V, string][]; value: V; onChange: (v: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}>
      {items.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} style={[styles.chip, v === value && styles.chipOn]}>
          <T size={13.5} bold color={v === value ? '#fff' : C.soft}>{label}</T>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }) {
  return (
    <Row style={styles.search} gap={8}>
      <Ionicons name="search" size={18} color={C.faint} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#B2AFC4" style={{ flex: 1, fontSize: 15, paddingVertical: 11, color: C.ink }} />
      {value ? <Pressable hitSlop={10} onPress={() => onChangeText('')}><Ionicons name="close-circle" size={18} color={C.faint} /></Pressable> : null}
    </Row>
  );
}

export function CheckRow({ label, value, onChange, sub }: { label: string; value: boolean; onChange: (v: boolean) => void; sub?: string }) {
  return (
    <Pressable onPress={() => onChange(!value)}>
      <Row gap={12} style={{ paddingVertical: 11 }}>
        <View style={[styles.check, value && { backgroundColor: C.primary, borderColor: C.primary }]}>{value ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}</View>
        <View style={{ flex: 1 }}><T bold size={14}>{label}</T>{sub ? <Muted>{sub}</Muted> : null}</View>
      </Row>
    </Pressable>
  );
}

export function SwitchRow({ label, sub, value, onChange, disabled, last }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; last?: boolean }) {
  return (
    <Row gap={12} style={{ paddingVertical: 11, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: C.line, opacity: disabled ? 0.55 : 1 }}>
      <View style={{ flex: 1 }}><T bold size={14.5}>{label}</T>{sub ? <Muted>{sub}</Muted> : null}</View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: C.primary2, false: '#D9D5E8' }} thumbColor={value ? C.primary : '#F4F3F8'} />
    </Row>
  );
}

// ---------------------------------------------------------------- Date + Select
export function DateField({ label, value, onChange, clearable, required }: { label?: string; value: string; onChange: (v: string) => void; clearable?: boolean; required?: boolean }) {
  const { t } = useApp();
  const [iosOpen, setIosOpen] = useState(false);
  const [tmp, setTmp] = useState<Date>(value ? parseYmd(value) : new Date());
  const open = () => {
    const cur = value ? parseYmd(value) : new Date();
    if (Platform.OS === 'android') DateTimePickerAndroid.open({ value: cur, mode: 'date', onChange: (e, d) => { if (e.type === 'set' && d) onChange(ymd(d)); } });
    else { setTmp(cur); setIosOpen(true); }
  };
  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}{required ? <Text style={{ color: C.danger }}> *</Text> : null}</T> : null}
      <Pressable onPress={open} style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }]}>
        <Ionicons name="calendar-outline" size={18} color={C.faint} />
        <T size={15} color={value ? C.ink : '#B2AFC4'} style={{ flex: 1 }}>{value ? fmtDate(value, true) : t('pickDate')}</T>
        {clearable && value ? <Pressable hitSlop={10} onPress={() => onChange('')}><Ionicons name="close-circle" size={18} color={C.faint} /></Pressable> : null}
      </Pressable>
      {Platform.OS === 'ios' && (
        <Sheet visible={iosOpen} onClose={() => setIosOpen(false)} title={label}>
          <DateTimePicker value={tmp} mode="date" display="inline" onChange={(_e, d) => d && setTmp(d)} />
          <Row style={{ marginTop: 8 }}><Button block label={t('done')} onPress={() => { onChange(ymd(tmp)); setIosOpen(false); }} /></Row>
        </Sheet>
      )}
    </View>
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
      <Pressable disabled={disabled} onPress={() => { setQ(''); setOpen(true); }} style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }]}>
        <T size={15} color={cur ? C.ink : '#B2AFC4'} style={{ flex: 1 }} numberOfLines={1}>{cur ? cur.label : placeholder || t('select')}</T>
        <Ionicons name="chevron-down" size={18} color={C.faint} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label} scroll>
        {searchable ? <SearchBar value={q} onChangeText={setQ} placeholder={t('search')} /> : null}
        {list.map((o) => {
          const header = o.group && o.group !== lastGroup ? <Muted key={`g-${o.group}`} style={{ fontWeight: '700', paddingTop: 12, paddingBottom: 2 }}>{o.group}</Muted> : null;
          lastGroup = o.group;
          return (
            <React.Fragment key={o.value}>
              {header}
              <Pressable onPress={() => { onChange(o.value); setOpen(false); }} style={{ paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line }}>
                <Row gap={8} style={{ justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <T size={15} bold={o.value === value} color={o.value === value ? C.primary : C.ink}>{o.label}</T>
                    {o.sub ? <Muted>{o.sub}</Muted> : null}
                  </View>
                  {o.value === value ? <Ionicons name="checkmark" size={18} color={C.primary} /> : null}
                </Row>
              </Pressable>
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
export function Sheet({ visible, onClose, title, children, scroll }: { visible: boolean; onClose: () => void; title?: string; children?: React.ReactNode; scroll?: boolean }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.overlay} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          {title ? <T bold size={18} center style={{ marginBottom: 10 }}>{title}</T> : null}
          {scroll ? <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 520 }}>{children}</ScrollView> : children}
          <View style={{ height: 14 }} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Credit({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ alignItems: 'center', paddingVertical: 14 }, style]}><Text selectable style={{ fontSize: 11.5, color: C.faint, letterSpacing: 0.3 }}>{`Developed by ${CREDIT}`}</Text></View>;
}

// ---------------------------------------------------------------- Display bits
export function Badge({ status, label, tone }: { status?: string; label: string; tone?: Tone }) {
  const c = tone ? { fg: TONES[tone].fg, bg: TONES[tone].bg } : STATUS_COLORS[status || 'open'] || STATUS_COLORS.inactive;
  return <View style={{ backgroundColor: c.bg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, alignSelf: 'flex-start' }}><T size={11.5} bold color={c.fg}>{label}</T></View>;
}

export function Avatar({ text, name, icon: ic, size = 44, tone = 'lavender' }: { text?: string; name?: string; icon?: IconName; size?: number; tone?: Tone }) {
  const tn = TONES[tone];
  return (
    <View style={[styles.round(size), { backgroundColor: tn.bg, borderRadius: size * 0.34 }]}>
      {ic ? <Ionicons name={ic} size={size * 0.46} color={tn.fg} /> : <Text style={{ color: tn.fg, fontWeight: '800', fontSize: size * 0.36 }}>{text ?? initials(name)}</Text>}
    </View>
  );
}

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
  return onPress ? <Pressable onPress={onPress} android_ripple={{ color: 'rgba(107,78,230,0.08)' }}>{inner}</Pressable> : inner;
}

export function StatCard({ icon: ic, tone, value, label, onPress }: { icon: IconName; tone: Tone; value: string | number; label: string; onPress?: () => void }) {
  const tn = TONES[tone];
  return (
    <Card onPress={onPress} style={{ flexBasis: '47%', flexGrow: 1, marginBottom: 0 }}>
      <View style={[styles.round(34), { backgroundColor: tn.bg, borderRadius: 11 }]}><Ionicons name={ic} size={18} color={tn.fg} /></View>
      <T bold size={24} style={{ marginTop: 10 }} numberOfLines={1}>{String(value)}</T>
      <Muted numberOfLines={1}>{label}</Muted>
    </Card>
  );
}

export function Hero({ label, value, hint, danger }: { label: string; value: string; hint?: string; danger?: boolean }) {
  return (
    <Card style={{ paddingVertical: 18 }}>
      <Muted style={{ fontWeight: '600' }}>{label}</Muted>
      <T bold size={30} color={danger ? C.danger : C.ink} style={{ marginTop: 2 }}>{value}</T>
      {hint ? <Muted style={{ marginTop: 4 }}>{hint}</Muted> : null}
    </Card>
  );
}

export function ProgressBar({ value, color = C.primary, height = 8 }: { value: number; color?: string; height?: number }) {
  const w = Math.max(0, Math.min(100, value));
  return <View style={{ height, borderRadius: height, backgroundColor: C.primarySoft, overflow: 'hidden' }}><View style={{ width: `${w}%`, height, borderRadius: height, backgroundColor: color }} /></View>;
}

export const Grid = ({ children }: { children?: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>{children}</View>;

// ---------------------------------------------------------------- styles
const styles = {
  card: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.line, ...shadow } as ViewStyle,
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, alignItems: 'center', justifyContent: 'center', ...shadowSm } as ViewStyle,
  input: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#E4E0F2', paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.ink } as TextStyle,
  segmented: { backgroundColor: '#EFEBFA', borderRadius: 14, padding: 3, marginBottom: 12 } as ViewStyle,
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 11, justifyContent: 'center' } as ViewStyle,
  segActive: { backgroundColor: '#fff', ...shadowSm } as ViewStyle,
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: C.line } as ViewStyle,
  chipOn: { backgroundColor: C.primary, borderColor: C.primary } as ViewStyle,
  search: { backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 14, marginBottom: 12, borderWidth: 1, borderColor: C.line } as ViewStyle,
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: '#CFCAE3', alignItems: 'center', justifyContent: 'center' } as ViewStyle,
  overlay: { flex: 1, backgroundColor: 'rgba(25,18,60,0.45)' } as ViewStyle,
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#F9F8FE', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingTop: 10 } as ViewStyle,
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(31,27,51,0.18)', marginBottom: 12 } as ViewStyle,
  fab: { position: 'absolute', right: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.primary, paddingHorizontal: 18, height: 52, borderRadius: 26, elevation: 3, shadowColor: '#3B2D8A', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } } as ViewStyle,
  round: (s: number): ViewStyle => ({ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }),
};
