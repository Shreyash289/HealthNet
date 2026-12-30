'use client';
import { useCallback, useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const parsed = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, initial: T): T {
  let raw: string | null = null;
  try { raw = localStorage.getItem(key); } catch { /* storage can be turned off */ }
  const hit = parsed.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = initial;
  try { if (raw) value = JSON.parse(raw) as T; } catch { /* ignore a damaged entry */ }
  parsed.set(key, { raw, value });
  return value;
}

/** State kept in this browser only. Nothing here is sent to the server. */
export function useLocalStore<T>(key: string, initial: T): [T, (update: (prev: T) => T) => void] {
  const subscribe = useCallback((cb: () => void) => {
    listeners.add(cb);
    window.addEventListener('storage', cb);
    return () => { listeners.delete(cb); window.removeEventListener('storage', cb); };
  }, []);
  const value = useSyncExternalStore(subscribe, () => read(key, initial), () => initial);
  const set = useCallback((update: (prev: T) => T) => {
    const next = update(read(key, initial));
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { parsed.set(key, { raw: null, value: next }); }
    listeners.forEach((l) => l());
  }, [key, initial]);
  return [value, set];
}
