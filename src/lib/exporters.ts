import { effectLabel, impactLabel, kindLabel, labelOf } from './catalog';
import { formatDuration, toLocalInput } from './dates';
import { durationMinutes } from './stats';
import type { Attack, BackupFile, DayLog, Settings } from './types';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Comparte un archivo (WhatsApp, correo…) si el móvil lo permite; si no, lo descarga. */
export async function shareOrDownload(blob: Blob, filename: string, title: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  downloadBlob(blob, filename);
}

export function makeBackup(attacks: Attack[], days: DayLog[], settings: Settings): BackupFile {
  return { app: 'diario-migranas', version: 1, exportedAt: new Date().toISOString(), attacks, days, settings };
}

export function parseBackup(text: string): BackupFile {
  const j = JSON.parse(text) as BackupFile;
  if (j.app !== 'diario-migranas' || !Array.isArray(j.attacks) || !Array.isArray(j.days))
    throw new Error('El archivo no es una copia de seguridad de esta app.');
  return j;
}

/**
 * Envía el PDF por correo. En el móvil abre el menú de compartir (Gmail,
 * Outlook…) con el archivo adjunto; en el ordenador, donde el navegador no
 * puede adjuntar archivos, descarga el PDF y abre un correo nuevo para adjuntarlo.
 * Devuelve cómo se hizo, para explicarlo a la usuaria.
 */
export async function emailReport(blob: Blob, filename: string, o: { to?: string; subject: string; body: string }) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    if (o.to) await navigator.clipboard?.writeText(o.to).catch(() => undefined);
    try {
      await navigator.share({ files: [file], title: o.subject, text: o.body });
      return 'shared' as const;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled' as const;
    }
  }
  downloadBlob(blob, filename);
  const body = `${o.body}\n\n(Adjunta aquí el archivo descargado: ${filename})`;
  window.location.href = `mailto:${encodeURIComponent(o.to ?? '')}?subject=${encodeURIComponent(o.subject)}&body=${encodeURIComponent(body)}`;
  return 'mailto' as const;
}

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV con «;» y BOM para que Excel en español lo abra bien. */
export function attacksCsv(attacks: Attack[]): Blob {
  const head = [
    'Inicio', 'Fin', 'Duración', 'Tipo', 'Intensidad', 'Zonas', 'Tipo de dolor', 'Aura', 'Síntomas',
    'Desencadenantes', 'Medicación', 'Qué ayudó', 'Impacto', 'Dejó actividades', 'Lugar',
    'Temperatura (°C)', 'Humedad (%)', 'Presión (hPa)', 'Cambio presión 24h', 'Notas',
  ];
  const rows = [...attacks]
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map((a) => {
      const d = durationMinutes(a);
      return [
        toLocalInput(a.startedAt).replace('T', ' '),
        a.endedAt ? toLocalInput(a.endedAt).replace('T', ' ') : 'en curso',
        d == null ? '' : formatDuration(d),
        kindLabel(a.kind),
        a.intensity,
        a.locations.map((x) => labelOf('zone', x)).join(', '),
        a.painTypes.map((x) => labelOf('pain', x)).join(', '),
        a.aura.map((x) => labelOf('aura', x)).join(', '),
        a.symptoms.map((x) => labelOf('symptom', x)).join(', '),
        a.triggers.map((x) => labelOf('trigger', x)).join(', '),
        a.meds.map((m) => `${m.name} ${m.dose ?? ''} ${toLocalInput(m.takenAt).slice(11)} (${effectLabel(m.effect)})`).join(' | '),
        a.reliefs.map((x) => labelOf('relief', x)).join(', '),
        a.impact ? impactLabel(a.impact) : '',
        a.missedActivity ? 'Sí' : 'No',
        a.place ? labelOf('place', a.place) : '',
        a.weather?.temperature ?? '',
        a.weather?.humidity ?? '',
        a.weather?.pressure ?? '',
        a.weather?.pressureChange24h ?? '',
        a.notes,
      ].map(csvCell);
    });
  const text = [head, ...rows].map((r) => r.join(';')).join('\r\n');
  return new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' });
}
