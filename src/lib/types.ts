/** Efecto de una toma de medicación. */
export type MedEffect = 'unknown' | 'none' | 'some' | 'good' | 'complete';

export interface MedIntake {
  name: string;
  dose?: string;
  /** ISO datetime */
  takenAt: string;
  effect: MedEffect;
}

/** Cuánto afectó el episodio a la vida diaria. */
export type Impact = 'none' | 'some' | 'much' | 'bed';

export interface Weather {
  temperature?: number;
  humidity?: number;
  /** hPa en la hora de inicio */
  pressure?: number;
  /** variación de presión (hPa) respecto a 24 h antes */
  pressureChange24h?: number;
}

export type AttackKind = 'migraine' | 'headache' | 'aura_only';

export interface Attack {
  id: string;
  kind: AttackKind;
  /** ISO datetime */
  startedAt: string;
  /** ISO datetime; null = en curso */
  endedAt: string | null;
  /** intensidad máxima 0–10 */
  intensity: number;
  locations: string[];
  painTypes: string[];
  aura: string[];
  symptoms: string[];
  triggers: string[];
  meds: MedIntake[];
  reliefs: string[];
  impact: Impact | null;
  missedActivity: boolean;
  place?: string;
  notes: string;
  weather?: Weather | null;
  createdAt: string;
  updatedAt: string;
}

/** Registro diario (sueño, ciclo, estrés…), clave YYYY-MM-DD. */
export interface DayLog {
  date: string;
  sleepHours?: number | null;
  sleepQuality?: number | null; // 1–5
  stress?: number | null; // 1–5
  period?: boolean;
  water?: number | null; // vasos
  caffeine?: number | null; // tazas
  exercise?: boolean;
  skippedMeal?: boolean;
  alcohol?: boolean;
  notes?: string;
  /** Marcado expresamente como «hoy no me ha dolido». */
  noPain?: boolean;
  updatedAt?: string;
}

export interface CustomMed {
  name: string;
  dose?: string;
  /** clase farmacológica para el cómputo de abuso de medicación */
  kind: 'analgesic' | 'triptan' | 'preventive' | 'other';
  /** Solo preventivos: día en que se empezó a tomar (YYYY-MM-DD). */
  startedOn?: string;
}

/** Cuestionario MIDAS (discapacidad por migraña en los últimos 3 meses). */
export interface MidasResult {
  /** Día en que se respondió (YYYY-MM-DD). */
  date: string;
  /** Días respondidos a las 5 preguntas. */
  answers: number[];
}

export interface Settings {
  patientName: string;
  birthYear?: string;
  doctorName?: string;
  /** Correo del médico, para enviarle el informe. */
  doctorEmail?: string;
  customTriggers: string[];
  customSymptoms: string[];
  customReliefs: string[];
  meds: CustomMed[];
  hidden: string[]; // ids de opciones predeterminadas ocultadas
  weatherEnabled: boolean;
  fontScale: 1 | 1.15 | 1.3;
  /** Apariencia: clara (por defecto) u oscura. */
  theme?: 'light' | 'dark';
  /** Respuestas del cuestionario MIDAS, la más reciente al final. */
  midas?: MidasResult[];
}

export const DEFAULT_SETTINGS: Settings = {
  patientName: '',
  customTriggers: [],
  customSymptoms: [],
  customReliefs: [],
  meds: [],
  hidden: [],
  weatherEnabled: true,
  fontScale: 1.15,
};

export interface BackupFile {
  app: 'diario-migranas';
  version: 1;
  exportedAt: string;
  attacks: Attack[];
  days: DayLog[];
  settings: Settings;
}
