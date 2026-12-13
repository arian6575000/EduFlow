import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useApp } from '../ctx/AppContext';

/** Runs `fn` every time the screen gains focus; returns [data, reload]. Errors are shown as a toast, never crash the screen. */
export function useLoad<T>(fn: () => Promise<T>, deps: React.DependencyList): [T | null, () => Promise<void>] {
  const [data, setData] = useState<T | null>(null);
  const { toast } = useApp();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => { try { setData(await fn()); } catch (e: any) { console.warn('load failed', e); toast(String(e?.message || e), 'error'); } }, deps);
  useFocusEffect(useCallback(() => { run(); }, [run]));
  return [data, run];
}

/** Wrap an async action: shows errors as a toast and prevents double taps. */
export function useAction() {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const act = useCallback(async <R,>(fn: () => Promise<R>, okMsg?: string): Promise<R | undefined> => {
    if (busy) return undefined;
    setBusy(true);
    try { const r = await fn(); if (okMsg) toast(okMsg, 'success'); return r; }
    catch (e: any) { toast(String(e?.message || e), 'error'); return undefined; }
    finally { setBusy(false); }
  }, [busy, toast]);
  return { busy, act };
}
