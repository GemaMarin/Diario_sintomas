const pad = (n: number) => String(n).padStart(2, '0');

/** Clave de día local YYYY-MM-DD. */
export function dayKey(d: Date | string): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

export function parseDayKey(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

/** Valor para <input type="datetime-local"> en hora local. */
export function toLocalInput(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(v: string): string {
  return new Date(v).toISOString();
}

const fmtDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtDateLong = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtTime = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
const fmtMonth = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
const fmtMonthShort = new Intl.DateTimeFormat('es-ES', { month: 'short' });

export const formatDate = (d: Date | string) => fmtDate.format(new Date(d));
export const formatDateLong = (d: Date | string) => capitalize(fmtDateLong.format(new Date(d)));
const fmtDateMid = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
/** «Miércoles, 9 dic»: cabe en una línea en móviles estrechos. */
export const formatDateMid = (d: Date | string) => capitalize(fmtDateMid.format(new Date(d)).replace('.', ''));
export const formatTime = (d: Date | string) => fmtTime.format(new Date(d));
export const formatMonth = (d: Date) => capitalize(fmtMonth.format(d));
export const formatMonthShort = (d: Date) => fmtMonthShort.format(d).replace('.', '');
export const formatDateTime = (d: Date | string) => `${formatDate(d)}, ${formatTime(d)}`;

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Duración legible a partir de minutos. */
export function formatDuration(minutes: number): string {
  if (!isFinite(minutes) || minutes < 0) return '—';
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h < 24) return r ? `${h} h ${r} min` : `${h} h`;
  const d = Math.floor(h / 24);
  const rh = h % 24;
  return rh ? `${d} d ${rh} h` : `${d} d`;
}

export function minutesBetween(a: string | Date, b: string | Date): number {
  return (new Date(b).getTime() - new Date(a).getTime()) / 60000;
}

/** Días naturales (claves) que abarca un intervalo. */
export function daysSpanned(startIso: string, endIso: string | null): string[] {
  const start = startOfDay(new Date(startIso));
  const end = startOfDay(endIso ? new Date(endIso) : new Date());
  const out: string[] = [];
  for (let d = start; d <= end && out.length < 31; d = addDays(d, 1)) out.push(dayKey(d));
  return out;
}

export const WEEKDAYS_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** 0 = lunes … 6 = domingo */
export function mondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}
