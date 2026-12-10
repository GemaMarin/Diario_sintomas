import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { effectLabel, impactLabel, kindLabel, labelOf, UNKNOWN_TRIGGER } from './catalog';
import { addDays, addMonths, dayKey, formatDate, parseDayKey, formatDuration, formatMonth, formatTime, startOfMonth } from './dates';
import {
  midasAB,
  midasScore,
  preventiveComparisons,
  recordedDays,
  byDayPart,
  countValues,
  durationMinutes,
  fmt1,
  headacheDaySet,
  inRange,
  medDaySets,
  medStats,
  sleepInsight,
  summarize,
  type Range,
} from './stats';
import type { Attack, DayLog, Settings } from './types';

const VIOLET: [number, number, number] = [91, 60, 196];
const INK: [number, number, number] = [25, 25, 25];
const MUTED: [number, number, number] = [102, 102, 102];
const BAR: [number, number, number] = [37, 125, 224];
const GRID: [number, number, number] = [225, 225, 225];

interface ReportOptions {
  attacks: Attack[];
  days: Map<string, DayLog>;
  settings: Settings;
  range: Range;
  includeDetail: boolean;
  includeNotes: boolean;
}

/** Quita caracteres que las fuentes estándar del PDF no pueden mostrar (emojis, ≥, →…). */
function safe(s: string): string {
  return s
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/→/g, '->')
    .replace(/[^\u0000-ÿ–—‘’“”•€]/g, '')
    .trim();
}

export function buildReport(o: ReportOptions): jsPDF {
  const { attacks, days, settings, range } = o;
  const s = summarize(attacks, settings, range);
  const list = [...s.attacks].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 14;
  let y = 16;

  const lastY = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const ensure = (h: number) => {
    if (y + h > 280) {
      doc.addPage();
      y = 16;
    }
  };
  const heading = (t: string) => {
    y += 4;
    ensure(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...VIOLET);
    doc.text(safe(t), M, y);
    y += 2;
    doc.setDrawColor(...VIOLET);
    doc.setLineWidth(0.4);
    doc.line(M, y, W - M, y);
    y += 5;
    doc.setTextColor(...INK);
  };
  const para = (t: string, size = 9.5) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(safe(t), W - 2 * M) as string[];
    ensure(lines.length * 4.6);
    doc.text(lines, M, y);
    y += lines.length * 4.6 + 1;
  };
  const tableBase = {
    margin: { left: M, right: M },
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.6, textColor: INK, lineColor: GRID, lineWidth: 0.1 },
    headStyles: { fillColor: VIOLET, textColor: [255, 255, 255] as [number, number, number], fontStyle: 'bold' as const },
    alternateRowStyles: { fillColor: [247, 245, 252] as [number, number, number] },
  };

  // ---- Cabecera
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...VIOLET);
  doc.text('Diario de migrañas', M, y);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text('Informe para consulta médica', W - M, y, { align: 'right' });
  y += 7;
  doc.setTextColor(...INK);
  doc.setFontSize(10);
  const who = [
    settings.patientName ? `Paciente: ${settings.patientName}` : null,
    settings.birthYear ? `Año de nacimiento: ${settings.birthYear}` : null,
    settings.doctorName ? `Médico/a: ${settings.doctorName}` : null,
  ]
    .filter(Boolean)
    .join('    ');
  if (who) {
    doc.text(safe(who), M, y);
    y += 5;
  }
  doc.text(
    safe(`Periodo: ${formatDate(range.from)} – ${formatDate(addDays(range.to, -1))}    Generado: ${formatDate(new Date())}`),
    M,
    y,
  );
  y += 8;

  // ---- Resumen
  const rec = recordedDays(attacks, days, range);
  heading('Resumen del periodo');
  autoTable(doc, {
    ...tableBase,
    startY: y,
    theme: 'grid',
    head: [['Indicador', 'Valor']],
    columnStyles: { 0: { cellWidth: 95 } },
    body: [
      ['Episodios registrados', `${s.count} (migrañas: ${s.migraineCount})`],
      ['Días con dolor de cabeza', `${s.headacheDays}  ·  media ${fmt1(s.headacheDaysPerMonth)} días/mes`],
      ['Días con medicación para el dolor', `${s.medDays}  ·  media ${fmt1(s.medDaysPerMonth)} días/mes`],
      ['   – de ellos con triptanes', `${fmt1(s.triptanDaysPerMonth)} días/mes`],
      ['   – de ellos con analgésicos / antiinflamatorios', `${fmt1(s.analgesicDaysPerMonth)} días/mes`],
      ['Intensidad media (0–10)', fmt1(s.avgIntensity)],
      ['Duración media / máxima', `${s.avgDuration != null ? formatDuration(s.avgDuration) : '—'} / ${s.maxDuration != null ? formatDuration(s.maxDuration) : '—'}`],
      ['Días con limitación importante (cama / dejó actividades)', String(s.disablingDays)],
      ['Episodios con aura', String(s.auraCount)],
      ...(rec.noPain || rec.unrecorded
        ? [['Días apuntados sin dolor / sin ningún registro', `${rec.noPain} / ${rec.unrecorded}  (de ${rec.total} días)`]]
        : []),
    ].map((r) => r.map(safe)),
  });
  y = lastY() + 4;

  const notes: string[] = [];
  if (s.overuseWarning)
    notes.push(
      `Uso frecuente de medicación aguda: ${s.overuseWarning} Según la Clasificación Internacional de Cefaleas (ICHD-3), un uso por encima de estos umbrales durante más de 3 meses puede asociarse a cefalea por uso excesivo de medicación.`,
    );
  if (s.chronicHint)
    notes.push(
      `Media de ${fmt1(s.headacheDaysPerMonth)} días con dolor al mes (15 o más días/mes durante más de 3 meses es uno de los criterios de migraña crónica, ICHD-3).`,
    );
  if (notes.length) {
    for (const n of notes) {
      doc.setFillColor(255, 244, 230);
      const lines = doc.splitTextToSize(safe(n), W - 2 * M - 6) as string[];
      const h = lines.length * 4.4 + 4;
      ensure(h + 2);
      doc.rect(M, y, W - 2 * M, h, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(lines, M + 3, y + 5);
      y += h + 2;
    }
    para('Datos registrados por la paciente; la valoración corresponde al profesional sanitario.', 8);
    y += 2;
  }

  // ---- Evolución mensual
  const firstMonth = startOfMonth(range.from);
  const monthsList: Date[] = [];
  for (let m = firstMonth; m < range.to && monthsList.length < 24; m = addMonths(m, 1)) monthsList.push(m);
  const monthly = monthsList.map((m) => {
    const r = { from: m < range.from ? range.from : m, to: addMonths(m, 1) > range.to ? range.to : addMonths(m, 1) };
    return {
      label: formatMonth(m),
      attacks: attacks.filter((a) => inRange(a, r)).length,
      hd: headacheDaySet(attacks, r).size,
      md: medDaySets(attacks, r, settings).any.size,
    };
  });
  heading('Evolución mensual');
  if (monthly.length > 1) {
    // Gráfico de barras: días con dolor por mes
    const chartH = 38;
    ensure(chartH + 14);
    const max = Math.max(5, ...monthly.map((m) => m.hd));
    const step = max <= 10 ? 2 : 5;
    const top = Math.ceil(max / step) * step;
    const left = M + 8;
    const width = W - M - left;
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text('Días con dolor por mes', M, y);
    y += 3;
    for (let v = 0; v <= top; v += step) {
      const yy = y + chartH - (v / top) * chartH;
      doc.setDrawColor(...GRID);
      doc.setLineWidth(0.15);
      doc.line(left, yy, W - M, yy);
      doc.text(String(v), left - 2, yy + 1, { align: 'right' });
    }
    const slot = width / monthly.length;
    const bw = Math.min(8, slot * 0.6);
    monthly.forEach((m, i) => {
      const h = (m.hd / top) * chartH;
      const x = left + i * slot + (slot - bw) / 2;
      doc.setFillColor(...BAR);
      if (h > 0) doc.rect(x, y + chartH - h, bw, h, 'F');
      doc.setTextColor(...INK);
      if (m.hd > 0) doc.text(String(m.hd), x + bw / 2, y + chartH - h - 1, { align: 'center' });
      doc.setTextColor(...MUTED);
      const short = safe(m.label.split(' ')[0].slice(0, 3) + ' ' + m.label.split(' ').pop()!.slice(2));
      doc.text(short, x + bw / 2, y + chartH + 4, { align: 'center' });
    });
    y += chartH + 9;
    doc.setTextColor(...INK);
  }
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [['Mes', 'Episodios', 'Días con dolor', 'Días con medicación']],
    body: monthly.map((m) => [safe(m.label), m.attacks, m.hd, m.md]),
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
  });
  y = lastY() + 6;

  // ---- Medicación
  const meds = medStats(list);
  heading('Medicación para las crisis');
  if (meds.length) {
    autoTable(doc, {
      ...tableBase,
      startY: y,
      head: [['Medicamento', 'Tomas', 'Valoradas', 'Alivió bastante o total']],
      body: meds.map((m) => [
        safe(m.name),
        m.times,
        m.rated,
        m.effectivePct == null ? '—' : `${m.effective} de ${m.rated} (${m.effectivePct} %)`,
      ]),
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
    });
    y = lastY() + 6;
  } else para('No se registró medicación en este periodo.');

  if (settings.meds.some((m) => m.kind === 'preventive')) {
    para(
      `Tratamiento preventivo indicado en la app: ${settings.meds
        .filter((m) => m.kind === 'preventive')
        .map((m) => `${m.name}${m.dose ? ` ${m.dose}` : ''}${m.startedOn ? ` (desde el ${formatDate(parseDayKey(m.startedOn))})` : ''}`)
        .join(', ')}.`,
    );
    for (const c of preventiveComparisons(attacks, settings))
      if (c.before != null && c.after != null)
        para(
          `${c.med.name}: ${fmt1(c.before)} días con dolor/mes en los 90 días previos frente a ${fmt1(c.after)} días/mes desde el inicio (${c.daysOn} días de tratamiento; últimos 90 días como máximo).`,
        );
  }

  // ---- MIDAS
  const midas = settings.midas?.[settings.midas.length - 1];
  if (midas) {
    const m = midasScore(midas.answers);
    const ab = midasAB(attacks, midas.date);
    heading('Cuestionario MIDAS (últimos 3 meses)');
    const qs = [
      'Días de ausencia al trabajo',
      'Días con rendimiento laboral reducido a la mitad o menos',
      'Días sin poder hacer las tareas domésticas',
      'Días con tareas domésticas reducidas a la mitad o menos',
      'Días sin actividades familiares, sociales o de ocio',
    ];
    autoTable(doc, {
      ...tableBase,
      startY: y,
      theme: 'grid',
      head: [[safe(`Respondido el ${formatDate(parseDayKey(midas.date))}`), 'Días']],
      body: [
        ...qs.map((q, i) => [safe(`${i + 1}. ${q}`), String(midas.answers[i] ?? 0)]),
        [safe(`Puntuación total · Grado ${m.grade}: ${m.label}`), String(m.score)],
        [safe('A. Días con dolor de cabeza en los 3 meses (según el diario)'), String(ab.a)],
        [safe('B. Intensidad media del dolor, 0–10 (según el diario)'), fmt1(ab.b)],
      ],
      columnStyles: { 1: { halign: 'right', cellWidth: 20 } },
      didParseCell: (d) => {
        if (d.section === 'body' && d.row.index === qs.length) d.cell.styles.fontStyle = 'bold';
      },
    });
    y = lastY() + 5;
    para('Las preguntas A y B no puntúan; se calculan a partir de los episodios registrados en el diario.', 8);
    if (ab.mostlyNight)
      para(
        `Nota: ${ab.night} de ${ab.episodes} episodios de esos 3 meses comenzaron por la noche o de madrugada (21:00–7:00). El MIDAS mide el tiempo productivo perdido y no recoge la alteración del descanso, por lo que puede infraestimar el impacto en esta paciente.`,
        8.5,
      );
    const hist = settings.midas ?? [];
    if (hist.length > 1) {
      y += 1;
      autoTable(doc, {
        ...tableBase,
        startY: y,
        head: [['Evolución MIDAS', 'Puntuación', 'Grado']],
        body: hist.map((h) => {
          const sc = midasScore(h.answers);
          return [safe(formatDate(parseDayKey(h.date))), String(sc.score), safe(`${sc.grade} · ${sc.label}`)];
        }),
        columnStyles: { 1: { halign: 'right', cellWidth: 26 } },
      });
      y = lastY() + 6;
    } else y += 3;
  }

  // ---- Características
  const pct = (n: number) => (list.length ? ` (${Math.round((n / list.length) * 100)} %)` : '');
  const top = (rows: { label: string; count: number }[], n = 8) =>
    rows.slice(0, n).map((r) => `${r.label}: ${r.count}${pct(r.count)}`).join(' · ') || '—';
  const unknownN = list.filter((a) => a.triggers.includes(UNKNOWN_TRIGGER)).length;
  heading('Características de los episodios');
  autoTable(doc, {
    ...tableBase,
    startY: y,
    theme: 'grid',
    columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' } },
    body: [
      [
        'Posibles desencadenantes',
        [
          top(countValues(list, 'triggers', 'trigger').filter((t) => t.id !== UNKNOWN_TRIGGER)),
          ...(unknownN ? [`Causa desconocida: ${unknownN}${pct(unknownN)}`] : []),
        ].join(' · '),
      ],
      ['Síntomas', top(countValues(list, 'symptoms', 'symptom'))],
      ['Localización', top(countValues(list, 'locations', 'zone'))],
      ['Tipo de dolor', top(countValues(list, 'painTypes', 'pain'))],
      ['Aura', top(countValues(list, 'aura', 'aura'))],
      ['Qué ayudó', top(countValues(list, 'reliefs', 'relief'))],
      ['Momento del día', byDayPart(list).map((p) => `${p.label}: ${p.count}`).join(' · ')],
    ].map((r) => r.map(safe)),
  });
  y = lastY() + 6;

  // ---- Sueño
  const sl = sleepInsight(attacks, days, range);
  if (sl.attackDaysWithData) {
    heading('Sueño');
    if (sl.attackDaysWithData)
      para(
        `Horas de sueño la noche anterior a un episodio: media ${fmt1(sl.avgSleepBeforeAttack)} h (resto de días registrados: ${fmt1(
          sl.avgSleepOtherDays,
        )} h). ${sl.shortSleepAttacks} de ${sl.attackDaysWithData} episodios con dato de sueño fueron tras dormir menos de 6 h.`,
      );
    y += 2;
  }

  // ---- Detalle
  if (o.includeDetail && list.length) {
    const withNotes = o.includeNotes && list.some((a) => a.notes.trim());
    heading('Registro detallado');
    autoTable(doc, {
      ...tableBase,
      startY: y,
      styles: { ...tableBase.styles, fontSize: 7.5, cellPadding: 1.2 },
      head: [['Fecha', 'Duración', 'Int.', 'Tipo / zona', 'Síntomas', 'Desencadenantes', 'Medicación (efecto)', ...(withNotes ? ['Notas'] : [])]],
      columnStyles: { 0: { cellWidth: 19 }, 1: { cellWidth: 14 }, 2: { cellWidth: 8, halign: 'center' }, 6: { cellWidth: 36 } },
      body: list.map((a) => {
        const d = durationMinutes(a);
        return [
          `${formatDate(a.startedAt)}\n${formatTime(a.startedAt)}`,
          d == null ? 'en curso' : formatDuration(d),
          String(a.intensity),
          [kindLabel(a.kind), ...a.locations.map((z) => labelOf('zone', z))].join(', '),
          [...a.symptoms.map((x) => labelOf('symptom', x)), ...a.aura.map((x) => `aura: ${labelOf('aura', x)}`)].join(', '),
          a.triggers.map((x) => labelOf('trigger', x)).join(', '),
          [
            ...a.meds.map((m) => `${m.name}${m.dose ? ` ${m.dose}` : ''} ${formatTime(m.takenAt)} (${effectLabel(m.effect).toLowerCase()})`),
            a.impact ? `Impacto: ${impactLabel(a.impact).toLowerCase()}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
          ...(withNotes ? [a.notes] : []),
        ].map((c) => safe(String(c)));
      }),
    });
  }

  // ---- Pie
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(safe(`Diario de migrañas · ${settings.patientName || ''}`), M, 290);
    doc.text(`Página ${i} de ${pages}`, W - M, 290, { align: 'right' });
  }
  return doc;
}

export function reportFileName(settings: Settings, range: Range): string {
  const name = (settings.patientName || 'informe')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w]+/g, '_');
  return `migranas_${name}_${dayKey(range.from)}_${dayKey(addDays(range.to, -1))}.pdf`;
}
