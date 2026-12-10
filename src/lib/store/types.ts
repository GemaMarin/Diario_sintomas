import type { Attack, BackupFile, DayLog, Settings } from '../types';

export type Unsubscribe = () => void;

/**
 * Almacén de datos. Las escrituras no se esperan: con Firestore sin conexión
 * la promesa no se resuelve hasta que hay red, pero el dato ya está guardado
 * en el móvil y la interfaz se actualiza al instante vía las suscripciones.
 */
export interface DataStore {
  kind: 'local' | 'cloud';
  subscribeAttacks(cb: (a: Attack[]) => void): Unsubscribe;
  subscribeDays(cb: (d: DayLog[]) => void): Unsubscribe;
  subscribeSettings(cb: (s: Settings | null) => void): Unsubscribe;
  saveAttack(a: Attack): void;
  deleteAttack(id: string): void;
  saveDay(d: DayLog): void;
  saveSettings(s: Settings): void;
  importBackup(b: BackupFile): Promise<void>;
  /** Borra todos los episodios, registros diarios y ajustes. */
  deleteAll(): Promise<void>;
}

export type ErrorHandler = (message: string) => void;
