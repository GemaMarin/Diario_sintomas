import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  deleteUser,
  reauthenticateWithPopup,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { auth, db } from './firebase';
import { isFirebaseConfigured } from '../firebase-config';
import { createLocalStore } from './store/localStore';
import { createFirestoreStore } from './store/firestoreStore';
import type { DataStore } from './store/types';
import { DEFAULT_SETTINGS, type Attack, type BackupFile, type DayLog, type Settings } from './types';

interface AppDataValue {
  mode: 'local' | 'cloud';
  authReady: boolean;
  user: User | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  loaded: boolean;
  attacks: Attack[]; // ordenados del más reciente al más antiguo
  days: Map<string, DayLog>;
  settings: Settings;
  ongoing: Attack | null;
  saveAttack: (a: Attack) => void;
  deleteAttack: (id: string) => void;
  saveDay: (d: DayLog) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  importBackup: (b: BackupFile) => Promise<void>;
  /** Borra todos los datos (episodios, días y ajustes). */
  deleteAllData: () => Promise<void>;
  /** Borra todos los datos y la cuenta de inicio de sesión. */
  deleteAccount: () => Promise<void>;
  toast: (msg: string) => void;
  toastMsg: string | null;
}

const Ctx = createContext<AppDataValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const mode = isFirebaseConfigured ? 'cloud' : 'local';
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [store, setStore] = useState<DataStore | null>(null);
  const [attacksRaw, setAttacks] = useState<Attack[]>([]);
  const [daysRaw, setDays] = useState<DayLog[]>([]);
  const [settingsRaw, setSettings] = useState<Settings | null>(null);
  const [loadedParts, setLoadedParts] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 3500);
  }, []);

  // Autenticación
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  // Elegir almacén
  useEffect(() => {
    if (mode === 'local') {
      setStore(createLocalStore());
    } else if (user && db) {
      setStore(createFirestoreStore(db, user.uid, toast));
    } else {
      setStore(null);
    }
  }, [mode, user, toast]);

  // Suscripciones
  useEffect(() => {
    if (!store) {
      setAttacks([]);
      setDays([]);
      setSettings(null);
      setLoadedParts(0);
      return;
    }
    let first = { a: true, d: true, s: true };
    const mark = (k: keyof typeof first) => {
      if (first[k]) {
        first = { ...first, [k]: false };
        setLoadedParts((n) => n + 1);
      }
    };
    const u1 = store.subscribeAttacks((a) => {
      setAttacks(a);
      mark('a');
    });
    const u2 = store.subscribeDays((d) => {
      setDays(d);
      mark('d');
    });
    const u3 = store.subscribeSettings((s) => {
      setSettings(s);
      mark('s');
    });
    return () => {
      u1();
      u2();
      u3();
    };
  }, [store]);

  const attacks = useMemo(
    () => [...attacksRaw].sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    [attacksRaw],
  );
  const days = useMemo(() => new Map(daysRaw.map((d) => [d.date, d])), [daysRaw]);
  const settings = useMemo<Settings>(() => ({ ...DEFAULT_SETTINGS, ...(settingsRaw ?? {}) }), [settingsRaw]);
  const ongoing = useMemo(() => attacks.find((a) => !a.endedAt) ?? null, [attacks]);

  // Apariencia clara u oscura (clara por defecto). Se recuerda en el dispositivo
  // para aplicarla al abrir, antes de que lleguen los ajustes de la nube.
  const savedTheme = settingsRaw?.theme;
  useEffect(() => {
    if (settingsRaw == null) return;
    applyTheme(savedTheme ?? 'light');
  }, [settingsRaw, savedTheme]);

  // Tamaño de letra global
  useEffect(() => {
    document.documentElement.style.fontSize = `${settings.fontScale * 100}%`;
  }, [settings.fontScale]);

  const signIn = useCallback(async () => {
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, provider);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        toast('No se pudo iniciar sesión. Revisa la conexión e inténtalo de nuevo.');
        console.error(e);
      }
    }
  }, [toast]);

  const signOut = useCallback(async () => {
    if (auth) await fbSignOut(auth);
  }, []);

  const value: AppDataValue = {
    mode,
    authReady,
    user,
    signIn,
    signOut,
    loaded: loadedParts >= 3,
    attacks,
    days,
    settings,
    ongoing,
    saveAttack: (a) => store?.saveAttack({ ...a, updatedAt: new Date().toISOString() }),
    deleteAttack: (id) => store?.deleteAttack(id),
    saveDay: (d) => store?.saveDay({ ...d, updatedAt: new Date().toISOString() }),
    updateSettings: (patch) => store?.saveSettings({ ...settings, ...patch }),
    importBackup: async (b) => {
      if (store) await store.importBackup(b);
    },
    deleteAllData: async () => {
      if (store) await store.deleteAll();
      localStorage.removeItem('tema');
    },
    deleteAccount: async () => {
      const u = auth?.currentUser;
      if (store) await store.deleteAll();
      localStorage.removeItem('tema');
      if (!u) return;
      try {
        await deleteUser(u);
      } catch (e) {
        // Google pide haber entrado hace poco para borrar la cuenta.
        if ((e as { code?: string }).code === 'auth/requires-recent-login') {
          await reauthenticateWithPopup(u, new GoogleAuthProvider());
          await deleteUser(u);
        } else throw e;
      }
    },
    toast,
    toastMsg,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppDataValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp fuera de AppDataProvider');
  return v;
}

export function newId(): string {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyAttack(startedAt = new Date()): Attack {
  const now = new Date().toISOString();
  return {
    id: newId(),
    kind: 'migraine',
    startedAt: startedAt.toISOString(),
    endedAt: null,
    intensity: 5,
    locations: [],
    painTypes: [],
    aura: [],
    symptoms: [],
    triggers: [],
    meds: [],
    reliefs: [],
    impact: null,
    missedActivity: false,
    notes: '',
    weather: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('tema', theme);
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#141218' : '#fdf7ff');
}
