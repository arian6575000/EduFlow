import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { SettingsRepo } from '../db';
import type { SessionRow } from '../db/types';
import { buildConfig } from '../config/engine';
import type { InstituteConfig, Terms } from '../config/types';
import { translate } from '../lib/i18n';
import { C } from '../lib/theme';

type ToastType = 'default' | 'success' | 'error';
interface Ctx {
  config: InstituteConfig;
  terms: Terms;
  session: SessionRow | null;
  ready: boolean;
  money: (n: number | string | null | undefined) => string;
  t: (key: string) => string;
  saveConfig: (c: InstituteConfig) => Promise<void>;
  reloadConfig: () => Promise<void>;
  toast: (msg: string, type?: ToastType) => void;
  confirm: (message: string, opts?: { title?: string; danger?: boolean; okLabel?: string }) => Promise<boolean>;
}
const AppCtx = createContext<Ctx>(null as any);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<InstituteConfig>(() => buildConfig('custom'));
  const [session, setSession] = useState<SessionRow | null>(null);
  const [ready, setReady] = useState(false);

  const reloadConfig = useCallback(async () => {
    setConfig(await SettingsRepo.getConfig());
    setSession(await SettingsRepo.currentSession());
    setReady(true);
  }, []);
  useEffect(() => { reloadConfig().catch(() => setReady(true)); }, [reloadConfig]);

  const saveConfig = useCallback(async (c: InstituteConfig) => { await SettingsRepo.saveConfig(c); setConfig(c); setSession(await SettingsRepo.currentSession()); }, []);

  const money = useCallback((amount: number | string | null | undefined) => {
    const n = Math.round(Number(amount) || 0);
    return `${n < 0 ? '-' : ''}${config.currency || 'Rs'} ${Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  }, [config.currency]);

  // ---- toast ----
  const [toastState, setToastState] = useState<{ msg: string; type: ToastType } | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((msg: string, type: ToastType = 'default') => {
    if (timer.current) clearTimeout(timer.current);
    setToastState({ msg, type });
    Animated.timing(anim, { toValue: 1, duration: 160, useNativeDriver: true }).start();
    timer.current = setTimeout(() => { Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setToastState(null)); }, 2400);
  }, [anim]);

  const t = useCallback((key: string) => translate(key), []);
  const confirm = useCallback((message: string, opts: { title?: string; danger?: boolean; okLabel?: string } = {}) =>
    new Promise<boolean>((resolve) => {
      Alert.alert(opts.title || translate('areYouSure'), message, [
        { text: translate('cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: opts.okLabel || translate('confirm'), style: opts.danger ? 'destructive' : 'default', onPress: () => resolve(true) },
      ], { cancelable: true, onDismiss: () => resolve(false) });
    }), []);

  const value = useMemo<Ctx>(() => ({ config, terms: config.terms, session, ready, money, t, saveConfig, reloadConfig, toast, confirm }), [config, session, ready, money, t, saveConfig, reloadConfig, toast, confirm]);

  return (
    <AppCtx.Provider value={value}>
      {children}
      {toastState && (
        <Animated.View pointerEvents="none" style={[styles.toastWrap, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }] }]}>
          <View style={[styles.toast, toastState.type === 'error' && { backgroundColor: C.danger }, toastState.type === 'success' && { backgroundColor: '#188A66' }]}>
            <Text style={styles.toastText}>{toastState.msg}</Text>
          </View>
        </Animated.View>
      )}
    </AppCtx.Provider>
  );
}

const styles = StyleSheet.create({
  toastWrap: { position: 'absolute', top: Platform.OS === 'ios' ? 56 : 40, left: 16, right: 16, alignItems: 'center', zIndex: 999 },
  toast: { backgroundColor: '#2A2347', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 22, maxWidth: '100%' },
  toastText: { color: '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
