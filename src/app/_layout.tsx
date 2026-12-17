import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import * as SQLite from 'expo-sqlite';
import * as ScreenCapture from 'expo-screen-capture';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../ctx/AppContext';
import { initRepo } from '../db';
import { fromExpo } from '../db/expoAdapter';
import { hasPin } from '../lib/lock';
import { cleanOrphanPhotos } from '../lib/photos';
import { LockScreen } from '../ui/LockScreen';
import LicenseGate from '../license/LicenseGate';
import Setup from '../setup/Setup';
import { C } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Gate({ children }: { children: React.ReactNode }) {
  const { ready, config } = useApp();
  if (!ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.primary} /></View>;
  if (!config.setupDone) return <Setup />;
  return <>{children}</>;
}

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  // Student data: no screenshots / screen recording, and the recent-apps thumbnail is blanked (Android FLAG_SECURE).
  useEffect(() => { ScreenCapture.preventScreenCaptureAsync().catch(() => {}); }, []);

  useEffect(() => {
    (async () => {
      try {
        const db = await SQLite.openDatabaseAsync('eduflow.db');
        await db.execAsync('PRAGMA journal_mode = WAL;');
        await initRepo(fromExpo(db));
        cleanOrphanPhotos();
        setLocked(await hasPin());
        setDbReady(true);
      } catch (e: any) { setDbError(String(e?.message || e)); }
    })();
  }, []);

  // Re-lock when the app has been in the background for over a minute.
  const hiddenAt = useRef(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (s) => {
      if (s === 'background' || s === 'inactive') { if (!hiddenAt.current) hiddenAt.current = Date.now(); return; }
      if (s === 'active' && hiddenAt.current && Date.now() - hiddenAt.current > 60000 && (await hasPin())) setLocked(true);
      hiddenAt.current = 0;
    });
    return () => sub.remove();
  }, []);

  const ready = dbReady && (fontsLoaded || !!fontError);
  useEffect(() => { if (ready || dbError) SplashScreen.hideAsync().catch(() => {}); }, [ready, dbError]);
  const unlock = useCallback(() => setLocked(false), []);

  if (dbError) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: C.bg }}><Text style={{ color: C.danger, fontWeight: '700' }}>Could not open the database</Text><Text style={{ marginTop: 8, color: C.soft }}>{dbError}</Text></View>;
  }
  if (!ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.primary} /></View>;
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <LicenseGate>
          <Gate>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }} />
          </Gate>
        </LicenseGate>
        {locked ? <LockScreen onUnlock={unlock} /> : null}
      </AppProvider>
    </SafeAreaProvider>
  );
}
