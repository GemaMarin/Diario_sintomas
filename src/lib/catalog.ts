import type { AttackKind, CustomMed, Impact, MedEffect } from './types';

export interface Option {
  id: string;
  label: string;
  icon?: string;
}

export const ATTACK_KINDS: { id: AttackKind; label: string; hint: string }[] = [
  { id: 'migraine', label: 'Migraña', hint: 'Dolor fuerte, a menudo pulsátil, con náuseas o molestia a la luz' },
  { id: 'headache', label: 'Dolor de cabeza', hint: 'Dolor más leve u opresivo, sin otros síntomas' },
  { id: 'aura_only', label: 'Aura sin dolor', hint: 'Síntomas de aura (visión, hormigueo…) sin dolor' },
];

/** Zonas del dolor. x/y en % sobre el dibujo de la cabeza (vista frontal o trasera). */
export interface HeadZone extends Option {
  view: 'front' | 'back';
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const HEAD_ZONES: HeadZone[] = [
  { id: 'forehead_r', label: 'Frente (derecha)', view: 'front', x: 38, y: 26, rx: 11, ry: 7 },
  { id: 'forehead_l', label: 'Frente (izquierda)', view: 'front', x: 62, y: 26, rx: 11, ry: 7 },
  { id: 'temple_r', label: 'Sien derecha', view: 'front', x: 19, y: 42, rx: 7, ry: 9 },
  { id: 'temple_l', label: 'Sien izquierda', view: 'front', x: 81, y: 42, rx: 7, ry: 9 },
  { id: 'eye_r', label: 'Detrás del ojo derecho', view: 'front', x: 37, y: 45, rx: 9, ry: 6 },
  { id: 'eye_l', label: 'Detrás del ojo izquierdo', view: 'front', x: 63, y: 45, rx: 9, ry: 6 },
  { id: 'sinus', label: 'Nariz / senos', view: 'front', x: 50, y: 58, rx: 7, ry: 7 },
  { id: 'jaw_r', label: 'Mandíbula / cara (derecha)', view: 'front', x: 30, y: 72, rx: 8, ry: 8 },
  { id: 'jaw_l', label: 'Mandíbula / cara (izquierda)', view: 'front', x: 70, y: 72, rx: 8, ry: 8 },
  { id: 'top', label: 'Coronilla', view: 'back', x: 50, y: 14, rx: 14, ry: 7 },
  { id: 'side_l', label: 'Lateral izquierdo', view: 'back', x: 19, y: 38, rx: 6, ry: 11 },
  { id: 'side_r', label: 'Lateral derecho', view: 'back', x: 81, y: 38, rx: 6, ry: 11 },
  { id: 'back_l', label: 'Parte de atrás (izquierda)', view: 'back', x: 38, y: 44, rx: 9, ry: 9 },
  { id: 'back_r', label: 'Parte de atrás (derecha)', view: 'back', x: 62, y: 44, rx: 9, ry: 9 },
  { id: 'nape', label: 'Nuca', view: 'back', x: 50, y: 66, rx: 13, ry: 7 },
  { id: 'neck', label: 'Cuello / cervicales', view: 'back', x: 50, y: 85, rx: 11, ry: 6 },
];

export const PAIN_TYPES: Option[] = [
  { id: 'throbbing', label: 'Pulsátil (late)' },
  { id: 'pressing', label: 'Opresivo (aprieta)' },
  { id: 'stabbing', label: 'Punzante (pinchazos)' },
  { id: 'burning', label: 'Quemazón' },
  { id: 'dull', label: 'Sordo / pesadez' },
];

export const AURA_TYPES: Option[] = [
  { id: 'visual_lights', label: 'Luces o destellos', icon: '✨' },
  { id: 'visual_zigzag', label: 'Líneas en zigzag', icon: '〰️' },
  { id: 'visual_blind', label: 'Zona sin visión', icon: '⚫' },
  { id: 'blurred', label: 'Visión borrosa', icon: '👓' },
  { id: 'tingling', label: 'Hormigueo / adormecimiento', icon: '🖐️' },
  { id: 'speech', label: 'Dificultad para hablar', icon: '💬' },
  { id: 'weakness', label: 'Debilidad en un lado', icon: '💪' },
];

export const SYMPTOMS: Option[] = [
  { id: 'nausea', label: 'Náuseas', icon: '🤢' },
  { id: 'vomiting', label: 'Vómitos', icon: '🤮' },
  { id: 'light', label: 'Molestia con la luz', icon: '💡' },
  { id: 'sound', label: 'Molestia con el ruido', icon: '🔊' },
  { id: 'smell', label: 'Molestia con olores', icon: '👃' },
  { id: 'dizziness', label: 'Mareo / vértigo', icon: '💫' },
  { id: 'fatigue', label: 'Cansancio', icon: '😩' },
  { id: 'concentration', label: 'Dificultad para concentrarse', icon: '🧠' },
  { id: 'neck_pain', label: 'Rigidez de cuello', icon: '🦒' },
  { id: 'irritability', label: 'Irritabilidad', icon: '😠' },
  { id: 'yawning', label: 'Bostezos', icon: '🥱' },
  { id: 'tearing', label: 'Lagrimeo / nariz tapada', icon: '💧' },
  { id: 'chills', label: 'Escalofríos', icon: '🥶' },
  { id: 'diarrhea', label: 'Molestias de estómago', icon: '🫄' },
];

/** Opción especial «No lo sé»: excluye al resto y no cuenta como desencadenante en las estadísticas. */
export const UNKNOWN_TRIGGER = 'unknown';

export const TRIGGERS: Option[] = [
  { id: UNKNOWN_TRIGGER, label: 'No lo sé', icon: '🤷‍♀️' },
  { id: 'sleep_less', label: 'Dormir poco', icon: '😴' },
  { id: 'sleep_more', label: 'Dormir demasiado', icon: '🛌' },
  { id: 'stress', label: 'Estrés / nervios', icon: '😣' },
  { id: 'relax', label: 'Bajón tras estrés', icon: '😮‍💨' },
  { id: 'period', label: 'Menstruación', icon: '🩸' },
  { id: 'hormones', label: 'Cambios hormonales', icon: '🔁' },
  { id: 'skipped_meal', label: 'Saltarse una comida', icon: '🍽️' },
  { id: 'dehydration', label: 'Beber poca agua', icon: '🚰' },
  { id: 'alcohol', label: 'Alcohol', icon: '🍷' },
  { id: 'caffeine', label: 'Café (exceso o falta)', icon: '☕' },
  { id: 'chocolate', label: 'Chocolate', icon: '🍫' },
  { id: 'cheese', label: 'Queso curado', icon: '🧀' },
  { id: 'processed', label: 'Embutidos / procesados', icon: '🥓' },
  { id: 'weather', label: 'Cambio de tiempo', icon: '🌦️' },
  { id: 'heat', label: 'Calor', icon: '🥵' },
  { id: 'bright_light', label: 'Luz intensa / sol', icon: '☀️' },
  { id: 'screens', label: 'Pantallas', icon: '📱' },
  { id: 'noise', label: 'Ruido', icon: '📢' },
  { id: 'smells', label: 'Olores fuertes', icon: '🌸' },
  { id: 'exercise', label: 'Esfuerzo físico', icon: '🏃' },
  { id: 'travel', label: 'Viaje', icon: '🚗' },
  { id: 'posture', label: 'Mala postura / tensión', icon: '🪑' },
];

export const RELIEFS: Option[] = [
  { id: 'dark', label: 'Descansar a oscuras', icon: '🌑' },
  { id: 'sleep', label: 'Dormir', icon: '😴' },
  { id: 'cold', label: 'Frío en la cabeza', icon: '🧊' },
  { id: 'heat', label: 'Calor en cuello', icon: '♨️' },
  { id: 'water', label: 'Beber agua', icon: '💧' },
  { id: 'food', label: 'Comer algo', icon: '🍞' },
  { id: 'coffee', label: 'Café', icon: '☕' },
  { id: 'massage', label: 'Masaje', icon: '💆' },
  { id: 'shower', label: 'Ducha', icon: '🚿' },
  { id: 'fresh_air', label: 'Aire fresco', icon: '🌬️' },
  { id: 'breathing', label: 'Respiración / relajación', icon: '🧘' },
  { id: 'vomit', label: 'Vomitar', icon: '🤮' },
];

export const PLACES: Option[] = [
  { id: 'home', label: 'En casa' },
  { id: 'work', label: 'En el trabajo' },
  { id: 'outside', label: 'Fuera / calle' },
  { id: 'travel', label: 'De viaje' },
  { id: 'sleeping', label: 'Al despertar' },
];

export const MED_EFFECTS: { id: MedEffect; label: string; short: string }[] = [
  { id: 'unknown', label: 'Aún no lo sé', short: '¿?' },
  { id: 'none', label: 'No hizo nada', short: 'Nada' },
  { id: 'some', label: 'Alivió un poco', short: 'Poco' },
  { id: 'good', label: 'Alivió bastante', short: 'Bastante' },
  { id: 'complete', label: 'Quitó el dolor', short: 'Total' },
];

export const IMPACTS: { id: Impact; label: string; icon: string }[] = [
  { id: 'none', label: 'Vida normal', icon: '🙂' },
  { id: 'some', label: 'Algo limitada', icon: '😕' },
  { id: 'much', label: 'Muy limitada', icon: '😣' },
  { id: 'bed', label: 'Tuve que acostarme', icon: '🛏️' },
];

export const DEFAULT_MEDS: CustomMed[] = [
  { name: 'Paracetamol', dose: '1 g', kind: 'analgesic' },
  { name: 'Ibuprofeno', dose: '600 mg', kind: 'analgesic' },
  { name: 'Naproxeno', dose: '550 mg', kind: 'analgesic' },
  { name: 'Dexketoprofeno', dose: '25 mg', kind: 'analgesic' },
  { name: 'Metamizol (Nolotil)', dose: '575 mg', kind: 'analgesic' },
  { name: 'Aspirina', dose: '1 g', kind: 'analgesic' },
  { name: 'Sumatriptán', dose: '50 mg', kind: 'triptan' },
  { name: 'Rizatriptán (Maxalt)', dose: '10 mg', kind: 'triptan' },
  { name: 'Zolmitriptán', dose: '2,5 mg', kind: 'triptan' },
  { name: 'Eletriptán (Relpax)', dose: '40 mg', kind: 'triptan' },
  { name: 'Almotriptán', dose: '12,5 mg', kind: 'triptan' },
  { name: 'Naratriptán', dose: '2,5 mg', kind: 'triptan' },
  { name: 'Frovatriptán', dose: '2,5 mg', kind: 'triptan' },
  { name: 'Metoclopramida (Primperan)', dose: '10 mg', kind: 'other' },
  { name: 'Domperidona', dose: '10 mg', kind: 'other' },
];

export const MED_KIND_LABEL: Record<CustomMed['kind'], string> = {
  analgesic: 'Analgésico / antiinflamatorio',
  triptan: 'Triptán',
  preventive: 'Preventivo',
  other: 'Otro',
};

function mapOf(list: Option[]) {
  return new Map(list.map((o) => [o.id, o.label]));
}
const MAPS = {
  zone: mapOf(HEAD_ZONES),
  pain: mapOf(PAIN_TYPES),
  aura: mapOf(AURA_TYPES),
  symptom: mapOf(SYMPTOMS),
  trigger: mapOf(TRIGGERS),
  relief: mapOf(RELIEFS),
  place: mapOf(PLACES),
};
export type ListKey = keyof typeof MAPS;

/** Etiqueta legible: opciones predeterminadas se guardan por id; las personalizadas, por su texto. */
export function labelOf(list: ListKey, id: string): string {
  return MAPS[list].get(id) ?? id;
}

export function kindLabel(kind: AttackKind): string {
  return ATTACK_KINDS.find((k) => k.id === kind)?.label ?? kind;
}

export function effectLabel(e: MedEffect): string {
  return MED_EFFECTS.find((m) => m.id === e)?.label ?? e;
}

export function impactLabel(i: Impact | null): string {
  return IMPACTS.find((m) => m.id === i)?.label ?? '—';
}
