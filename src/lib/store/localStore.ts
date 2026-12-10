import type { Attack, BackupFile, DayLog, Settings } from '../types';
import type { DataStore } from './types';

const KEY = 'diario-migranas:v1';

interface LocalData {
  attacks: Attack[];
  days: DayLog[];
  settings: Settings | null;
}

function load(): LocalData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as LocalData;
  } catch {
    /* datos corruptos: empezamos de cero */
  }
  return { attacks: [], days: [], settings: null };
}

/** Almacén solo en el dispositivo (modo sin Firebase). */
export function createLocalStore(): DataStore {
  let data = load();
  const listeners = new Set<() => void>();

  const commit = (next: LocalData) => {
    data = next;
    localStorage.setItem(KEY, JSON.stringify(data));
    listeners.forEach((l) => l());
  };

  const subscribe = <T,>(pick: () => T, cb: (v: T) => void) => {
    const l = () => cb(pick());
    listeners.add(l);
    l();
    return () => listeners.delete(l);
  };

  // Sincroniza entre pestañas abiertas.
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      data = load();
      listeners.forEach((l) => l());
    }
  });

  return {
    kind: 'local',
    subscribeAttacks: (cb) => subscribe(() => data.attacks, cb),
    subscribeDays: (cb) => subscribe(() => data.days, cb),
    subscribeSettings: (cb) => subscribe(() => data.settings, cb),
    saveAttack: (a) => commit({ ...data, attacks: [...data.attacks.filter((x) => x.id !== a.id), a] }),
    deleteAttack: (id) => commit({ ...data, attacks: data.attacks.filter((x) => x.id !== id) }),
    saveDay: (d) => commit({ ...data, days: [...data.days.filter((x) => x.date !== d.date), d] }),
    saveSettings: (s) => commit({ ...data, settings: s }),
    deleteAll: async () => commit({ attacks: [], days: [], settings: null }),
    importBackup: async (b: BackupFile) => {
      const attacks = new Map(data.attacks.map((a) => [a.id, a]));
      b.attacks.forEach((a) => attacks.set(a.id, a));
      const days = new Map(data.days.map((d) => [d.date, d]));
      b.days.forEach((d) => days.set(d.date, d));
      commit({ attacks: [...attacks.values()], days: [...days.values()], settings: b.settings ?? data.settings });
    },
  };
}
