import { DEFAULT_MEDS, labelOf, type ListKey } from './catalog';
import { addDays, addMonths, dayKey, daysSpanned, minutesBetween, mondayIndex, parseDayKey, startOfMonth } from './dates';
import type { Attack, CustomMed, DayLog, Settings } from './types';

export interface Range {
  from: Date; // inclusive
  to: Date; // exclusive
}

export function lastDays(n: number, now = new Date()): Range {
  const to = addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), 1);
  return { from: addDays(to, -n), to };
}

export function inRange(a: Attack, r: Range): boolean {
  const t = new Date(a.startedAt).getTime();
  return t >= r.from.getTime() && t < r.to.getTime();
}

export function rangeDays(r: Range): number {
  return Math.round((r.to.getTime() - r.from.getTime()) / 86400000);
}

export function medKindOf(name: string, settings: Settings): CustomMed['kind'] {
  const n = name.trim().toLowerCase();
  const found = [...settings.meds, ...DEFAULT_MEDS].find((m) => m.name.trim().toLowerCase() === n);
  return found?.kind ?? 'other';
}

/** Días naturales con dolor dentro del rango. */
export function headacheDaySet(attacks: Attack[], r: Range): Set<string> {
  const from = dayKey(r.from);
  const to = dayKey(addDays(r.to, -1));
  const s = new Set<string>();
  for (const a of attacks) {
    if (a.kind === 'aura_only') continue;
    for (const k of daysSpanned(a.startedAt, a.endedAt)) if (k >= from && k <= to) s.add(k);
  }
  return s;
}

/** Días con alguna toma de medicación aguda, por tipo. */
export function medDaySets(attacks: Attack[], r: Range, settings: Settings) {
  const any = new Set<string>();
  const triptan = new Set<string>();
  const analgesic = new Set<string>();
  for (const a of attacks) {
    for (const m of a.meds) {
      const t = new Date(m.takenAt);
      if (t < r.from || t >= r.to) continue;
      const kind = medKindOf(m.name, settings);
      if (kind === 'preventive') continue;
      const k = dayKey(t);
      any.add(k);
      if (kind === 'triptan') triptan.add(k);
      if (kind === 'analgesic') analgesic.add(k);
    }
  }
  return { any, triptan, analgesic };
}

export function durationMinutes(a: Attack): number | null {
  return a.endedAt ? minutesBetween(a.startedAt, a.endedAt) : null;
}

export function countValues(attacks: Attack[], field: 'locations' | 'symptoms' | 'triggers' | 'reliefs' | 'aura' | 'painTypes', list: ListKey) {
  const m = new Map<string, number>();
  for (const a of attacks) for (const v of a[field]) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()]
    .map(([id, count]) => ({ id, label: labelOf(list, id), count }))
    .sort((x, y) => y.count - x.count || x.label.localeCompare(y.label));
}

export interface MedStat {
  name: string;
  times: number;
  rated: number;
  effective: number; // alivió bastante o lo quitó
  effectivePct: number | null;
}

export function medStats(attacks: Attack[]): MedStat[] {
  const m = new Map<string, MedStat>();
  for (const a of attacks)
    for (const x of a.meds) {
      const key = x.name.trim();
      const s = m.get(key) ?? { name: key, times: 0, rated: 0, effective: 0, effectivePct: null };
      s.times++;
      if (x.effect !== 'unknown') s.rated++;
      if (x.effect === 'good' || x.effect === 'complete') s.effective++;
      m.set(key, s);
    }
  return [...m.values()]
    .map((s) => ({ ...s, effectivePct: s.rated ? Math.round((s.effective / s.rated) * 100) : null }))
    .sort((a, b) => b.times - a.times);
}

export interface MonthBucket {
  month: Date;
  attacks: number;
  headacheDays: number;
  medDays: number;
}

export function monthlyBuckets(attacks: Attack[], settings: Settings, months: number, now = new Date()): MonthBucket[] {
  const out: MonthBucket[] = [];
  const first = addMonths(startOfMonth(now), -(months - 1));
  for (let i = 0; i < months; i++) {
    const from = addMonths(first, i);
    const r = { from, to: addMonths(from, 1) };
    out.push({
      month: from,
      attacks: attacks.filter((a) => inRange(a, r)).length,
      headacheDays: headacheDaySet(attacks, r).size,
      medDays: medDaySets(attacks, r, settings).any.size,
    });
  }
  return out;
}

export const DAY_PARTS = [
  { id: 'night', label: 'Madrugada (0–6 h)', from: 0, to: 6 },
  { id: 'morning', label: 'Mañana (6–12 h)', from: 6, to: 12 },
  { id: 'afternoon', label: 'Tarde (12–18 h)', from: 12, to: 18 },
  { id: 'evening', label: 'Noche (18–24 h)', from: 18, to: 24 },
];

export function byDayPart(attacks: Attack[]) {
  return DAY_PARTS.map((p) => ({
    ...p,
    count: attacks.filter((a) => {
      const h = new Date(a.startedAt).getHours();
      return h >= p.from && h < p.to;
    }).length,
  }));
}

export function byWeekday(attacks: Attack[]) {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const a of attacks) counts[mondayIndex(new Date(a.startedAt))]++;
  return counts;
}

/** Relación con el sueño: el registro del día D recoge cómo durmió la noche anterior. */
export function sleepInsight(attacks: Attack[], days: Map<string, DayLog>, r: Range) {
  const attackDays = new Set(attacks.filter((a) => inRange(a, r)).map((a) => dayKey(a.startedAt)));
  const withSleep: number[] = [];
  const withoutAttack: number[] = [];
  for (const [k, d] of days) {
    const date = parseDayKey(k);
    if (date < r.from || date >= r.to || d.sleepHours == null) continue;
    (attackDays.has(k) ? withSleep : withoutAttack).push(d.sleepHours);
  }
  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
  return {
    attackDaysWithData: withSleep.length,
    avgSleepBeforeAttack: avg(withSleep),
    avgSleepOtherDays: avg(withoutAttack),
    shortSleepAttacks: withSleep.filter((h) => h < 6).length,
  };
}

export interface Summary {
  range: Range;
  attacks: Attack[];
  count: number;
  migraineCount: number;
  headacheDays: number;
  headacheDaysPerMonth: number;
  medDays: number;
  medDaysPerMonth: number;
  triptanDaysPerMonth: number;
  analgesicDaysPerMonth: number;
  avgIntensity: number | null;
  avgDuration: number | null;
  maxDuration: number | null;
  disablingDays: number;
  auraCount: number;
  overuseWarning: string | null;
  chronicHint: boolean;
}

export function summarize(all: Attack[], settings: Settings, r: Range): Summary {
  const attacks = all.filter((a) => inRange(a, r));
  const months = rangeDays(r) / 30.44;
  const hd = headacheDaySet(all, r).size;
  const md = medDaySets(all, r, settings);
  const painful = attacks.filter((a) => a.kind !== 'aura_only');
  const durations = attacks.map(durationMinutes).filter((x): x is number => x != null);
  const disabling = new Set(
    attacks.filter((a) => a.impact === 'bed' || a.impact === 'much' || a.missedActivity).map((a) => dayKey(a.startedAt)),
  );
  const perMonth = (n: number) => (months > 0 ? n / months : n);
  const tdm = perMonth(md.triptan.size);
  const adm = perMonth(md.analgesic.size);
  const anyM = perMonth(md.any.size);

  // Umbrales orientativos de la Clasificación Internacional de Cefaleas (ICHD-3, 8.2):
  // triptanes ≥10 días/mes, analgésicos simples ≥15 días/mes, combinación ≥10 días/mes.
  let overuseWarning: string | null = null;
  if (months >= 0.9) {
    if (tdm >= 10) overuseWarning = `Triptanes ${tdm.toFixed(1)} días/mes (umbral orientativo: 10).`;
    else if (adm >= 15) overuseWarning = `Analgésicos ${adm.toFixed(1)} días/mes (umbral orientativo: 15).`;
    else if (anyM >= 10 && md.triptan.size > 0 && md.analgesic.size > 0)
      overuseWarning = `Medicación para el dolor ${anyM.toFixed(1)} días/mes combinando tipos (umbral orientativo: 10).`;
  }

  return {
    range: r,
    attacks,
    count: attacks.length,
    migraineCount: attacks.filter((a) => a.kind === 'migraine').length,
    headacheDays: hd,
    headacheDaysPerMonth: perMonth(hd),
    medDays: md.any.size,
    medDaysPerMonth: anyM,
    triptanDaysPerMonth: tdm,
    analgesicDaysPerMonth: adm,
    avgIntensity: painful.length ? painful.reduce((s, a) => s + a.intensity, 0) / painful.length : null,
    avgDuration: durations.length ? durations.reduce((s, x) => s + x, 0) / durations.length : null,
    maxDuration: durations.length ? Math.max(...durations) : null,
    disablingDays: disabling.size,
    auraCount: attacks.filter((a) => a.aura.length > 0 || a.kind === 'aura_only').length,
    overuseWarning,
    chronicHint: months >= 0.9 && perMonth(hd) >= 15,
  };
}

export const fmt1 = (n: number | null) => (n == null ? '—' : n.toLocaleString('es-ES', { maximumFractionDigits: 1 }));

/**
 * Días apuntados en el periodo: con dolor, marcados sin dolor y sin ningún registro.
 * Solo se cuentan los días desde el primer registro y hasta hoy.
 */
export function recordedDays(attacks: Attack[], days: Map<string, DayLog>, r: Range, now = new Date()) {
  const firstKeys = [...days.keys(), ...attacks.map((a) => dayKey(a.startedAt))].sort();
  const pain = headacheDaySet(attacks, r);
  const todayKey = dayKey(now);
  let noPain = 0;
  let unrecorded = 0;
  let total = 0;
  if (firstKeys.length) {
    for (let d = new Date(r.from); d < r.to; d = addDays(d, 1)) {
      const k = dayKey(d);
      if (k < firstKeys[0] || k > todayKey) continue;
      total++;
      if (pain.has(k)) continue;
      if (days.get(k)?.noPain) noPain++;
      else unrecorded++;
    }
  }
  return { total, painDays: pain.size, noPain, unrecorded };
}

export interface PreventiveCompare {
  med: CustomMed;
  /** Días con dolor por mes en los 90 días previos al inicio. */
  before: number | null;
  /** Días con dolor por mes desde el inicio (máximo los últimos 90 días). */
  after: number | null;
  daysOn: number;
}

/** Compara los días con dolor al mes antes y después de empezar cada preventivo. */
export function preventiveComparisons(attacks: Attack[], settings: Settings, now = new Date()): PreventiveCompare[] {
  const today = lastDays(1, now).to;
  return settings.meds
    .filter((m) => m.kind === 'preventive' && m.startedOn)
    .map((med) => {
      const start = parseDayKey(med.startedOn!);
      const daysOn = Math.max(0, Math.round((today.getTime() - start.getTime()) / 86400000));
      const firstRecord = attacks.length ? parseDayKey(dayKey(attacks[attacks.length - 1].startedAt)) : null;
      const beforeFrom = addDays(start, -90);
      const bFrom = firstRecord && firstRecord > beforeFrom ? firstRecord : beforeFrom;
      const bDays = Math.round((start.getTime() - bFrom.getTime()) / 86400000);
      const before = bDays >= 14 ? (headacheDaySet(attacks, { from: bFrom, to: start }).size / bDays) * 30 : null;
      const aFrom = daysOn > 90 ? addDays(today, -90) : start;
      const aDays = Math.min(daysOn, 90);
      const after = aDays >= 14 ? (headacheDaySet(attacks, { from: aFrom, to: today }).size / aDays) * 30 : null;
      return { med, before, after, daysOn };
    });
}

/** Puntuación MIDAS y grado de discapacidad (I–IV). */
export function midasScore(answers: number[]) {
  const score = answers.reduce((s, n) => s + (Number.isFinite(n) ? n : 0), 0);
  const grade = score <= 5 ? 'I' : score <= 10 ? 'II' : score <= 20 ? 'III' : 'IV';
  const label =
    grade === 'I' ? 'Discapacidad mínima o nula' : grade === 'II' ? 'Discapacidad leve' : grade === 'III' ? 'Discapacidad moderada' : 'Discapacidad grave';
  return { score, grade, label };
}

/**
 * Preguntas A y B del MIDAS (no puntúan), calculadas con el diario:
 * A = días con dolor de cabeza en los 3 meses previos; B = intensidad media (0–10).
 */
export function midasAB(attacks: Attack[], date: string) {
  const to = addDays(parseDayKey(date), 1);
  const r = { from: addDays(to, -90), to };
  const painful = attacks.filter((a) => inRange(a, r) && a.kind !== 'aura_only');
  // Episodios que empiezan de noche o de madrugada (21:00–6:59).
  const night = painful.filter((a) => {
    const h = new Date(a.startedAt).getHours();
    return h >= 21 || h < 7;
  }).length;
  return {
    a: headacheDaySet(attacks, r).size,
    b: painful.length ? painful.reduce((s, a) => s + a.intensity, 0) / painful.length : null,
    episodes: painful.length,
    night,
    /** La mayoría (y al menos 3) de los episodios empiezan de noche: el MIDAS puede infraestimar su impacto. */
    mostlyNight: painful.length >= 3 && night / painful.length >= 0.5,
  };
}

/** Día a partir del cual se recomienda repetir el MIDAS (3 meses después). */
export function midasNextDate(date: string): Date {
  return addDays(parseDayKey(date), 91);
}
