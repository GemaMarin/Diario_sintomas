import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { Attack, BackupFile, DayLog, Settings } from '../types';
import type { DataStore, ErrorHandler } from './types';

/**
 * Estructura en Firestore:
 *   users/{uid}                 → ajustes (Settings)
 *   users/{uid}/attacks/{id}    → episodios
 *   users/{uid}/days/{YYYY-MM-DD} → registro diario
 */
export function createFirestoreStore(db: Firestore, uid: string, onError: ErrorHandler): DataStore {
  const userDoc = doc(db, 'users', uid);
  const attacksCol = collection(userDoc, 'attacks');
  const daysCol = collection(userDoc, 'days');

  const fail = (what: string) => (e: unknown) => {
    console.error(what, e);
    onError(`No se pudo ${what}. ${e instanceof Error ? e.message : ''}`);
  };

  return {
    kind: 'cloud',
    subscribeAttacks: (cb) =>
      onSnapshot(
        attacksCol,
        (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Attack), id: d.id }))),
        fail('cargar los episodios'),
      ),
    subscribeDays: (cb) =>
      onSnapshot(
        daysCol,
        (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as DayLog), date: d.id }))),
        fail('cargar el registro diario'),
      ),
    subscribeSettings: (cb) =>
      onSnapshot(userDoc, (snap) => cb(snap.exists() ? (snap.data() as Settings) : null), fail('cargar los ajustes')),
    saveAttack: (a) => void setDoc(doc(attacksCol, a.id), a).catch(fail('guardar el episodio')),
    deleteAttack: (id) => void deleteDoc(doc(attacksCol, id)).catch(fail('borrar el episodio')),
    saveDay: (d) => void setDoc(doc(daysCol, d.date), d).catch(fail('guardar el día')),
    saveSettings: (s) => void setDoc(userDoc, s).catch(fail('guardar los ajustes')),
    importBackup: async (b: BackupFile) => {
      // Lotes de máx. 500 escrituras.
      const ops: ((batch: ReturnType<typeof writeBatch>) => void)[] = [
        ...b.attacks.map((a) => (bt: ReturnType<typeof writeBatch>) => bt.set(doc(attacksCol, a.id), a)),
        ...b.days.map((d) => (bt: ReturnType<typeof writeBatch>) => bt.set(doc(daysCol, d.date), d)),
      ];
      if (b.settings) ops.push((bt) => bt.set(userDoc, b.settings));
      for (let i = 0; i < ops.length; i += 450) {
        const batch = writeBatch(db);
        ops.slice(i, i + 450).forEach((op) => op(batch));
        // Sin conexión no se resuelve hasta sincronizar; no bloqueamos la interfaz.
        void batch.commit().catch(fail('importar la copia'));
      }
    },
    deleteAll: async () => {
      const [a, d] = await Promise.all([getDocs(attacksCol), getDocs(daysCol)]);
      const refs = [...a.docs.map((x) => x.ref), ...d.docs.map((x) => x.ref), userDoc];
      const commits: Promise<void>[] = [];
      for (let i = 0; i < refs.length; i += 450) {
        const batch = writeBatch(db);
        refs.slice(i, i + 450).forEach((r) => batch.delete(r));
        commits.push(batch.commit());
      }
      await Promise.all(commits);
    },
  };
}
