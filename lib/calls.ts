'use client';
import { formatAddress } from './address';
import { formatPhone } from './phone';
import { useLocalStore } from './store';
import type { RegistryRecord } from './types';

export const OUTCOMES = {
  booked: 'Offered an appointment',
  full: 'Not accepting new patients',
  network: 'Does not take my plan',
  wrong: 'Wrong or disconnected number',
  moved: 'No longer practises there',
  wait: 'Wait is too long',
  silent: 'No answer',
} as const;
export type Outcome = keyof typeof OUTCOMES;

export interface Call { id: string; date: string; outcome: Outcome; note: string }
export interface CallEntry { npi: string; name: string; specialty: string; phone: string; address: string; calls: Call[] }

const EMPTY: CallEntry[] = [];

export function useCallList() {
  const [entries, set] = useLocalStore<CallEntry[]>('healthnet.calls', EMPTY);
  return {
    entries,
    has: (npi: string) => entries.some((e) => e.npi === npi),
    add: (r: RegistryRecord) =>
      set((prev) => prev.some((e) => e.npi === r.npi) ? prev : [...prev, {
        npi: r.npi, name: [r.name, r.credential].filter(Boolean).join(', '), specialty: r.specialties[0] ?? '',
        phone: formatPhone(r.locations[0]?.phone), address: r.locations[0] ? formatAddress(r.locations[0]) : '', calls: [],
      }]),
    remove: (npi: string) => set((prev) => prev.filter((e) => e.npi !== npi)),
    log: (npi: string, call: Omit<Call, 'id'>) =>
      set((prev) => prev.map((e) => (e.npi === npi ? { ...e, calls: [...e.calls, { ...call, id: crypto.randomUUID() }] } : e))),
    unlog: (npi: string, id: string) =>
      set((prev) => prev.map((e) => (e.npi === npi ? { ...e, calls: e.calls.filter((c) => c.id !== id) } : e))),
  };
}
