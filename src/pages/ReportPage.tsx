import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/AppData';
import { addDays, dayKey, formatDate, parseDayKey } from '../lib/dates';
import { lastDays, summarize, type Range } from '../lib/stats';
import { attacksCsv, downloadBlob, emailReport, shareOrDownload } from '../lib/exporters';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';
import { MidasCard } from '../components/Midas';

const PRESETS = [
  { days: 30, num: '1', unit: 'mes', label: 'Último mes' },
  { days: 91, num: '3', unit: 'meses', label: 'Últimos 3 meses', recommended: true },
  { days: 182, num: '6', unit: 'meses', label: 'Últimos 6 meses' },
  { days: 365, num: '12', unit: 'meses', label: 'Último año' },
];

export function ReportPage() {
  const { attacks, days, settings, toast } = useApp();
  const [preset, setPreset] = useState<number | 'custom'>(91);
  const [from, setFrom] = useState(dayKey(addDays(new Date(), -90)));
  const [to, setTo] = useState(dayKey(new Date()));
  const [detail, setDetail] = useState(true);
  const [notes, setNotes] = useState(true);
  const [busy, setBusy] = useState(false);

  const range: Range =
    preset === 'custom' ? { from: parseDayKey(from), to: addDays(parseDayKey(to), 1) } : lastDays(preset);
  const s = summarize(attacks, settings, range);

  const sendEmail = async () => {
    setBusy(true);
    try {
      const { buildReport, reportFileName } = await import('../lib/report');
      const doc = buildReport({ attacks, days, settings, range, includeDetail: detail, includeNotes: notes });
      const name = reportFileName(settings, range);
      const who = settings.patientName || 'la paciente';
      const how = await emailReport(doc.output('blob'), name, {
        to: settings.doctorEmail || undefined,
        subject: `Informe de migrañas de ${who} (${formatDate(range.from)} – ${formatDate(addDays(range.to, -1))})`,
        body: `${settings.doctorName ? `Hola, ${settings.doctorName}:` : 'Hola:'}\n\nTe envío el informe de mi diario de migrañas en PDF.\n\nUn saludo,\n${settings.patientName || ''}`,
      });
      if (how === 'shared' && settings.doctorEmail) toast(`Correo del médico copiado: ${settings.doctorEmail}`);
      if (how === 'mailto') toast('PDF descargado: adjúntalo al correo que se ha abierto.');
    } catch (e) {
      console.error(e);
      toast('No se pudo preparar el correo.');
    } finally {
      setBusy(false);
    }
  };

  const make = async (share: boolean) => {
    setBusy(true);
    try {
      // jsPDF se carga solo cuando hace falta.
      const { buildReport, reportFileName } = await import('../lib/report');
      const doc = buildReport({ attacks, days, settings, range, includeDetail: detail, includeNotes: notes });
      const blob = doc.output('blob');
      const name = reportFileName(settings, range);
      if (share) await shareOrDownload(blob, name, 'Informe de migrañas');
      else downloadBlob(blob, name);
    } catch (e) {
      console.error(e);
      toast('No se pudo crear el PDF.');
    } finally {
      setBusy(false);
    }
  };

  const n = s.count;
  const busyLabel = busy ? 'Preparando el PDF…' : null;

  return (
    <div className="stack report-page">
      <TopBar title="Informe para el médico" />
      <p className="muted" style={{ marginTop: -8 }}>
        Elige un periodo y comparte o descarga el informe en PDF.
      </p>

      {/* Paso 1: periodo */}
      <section className="card stack">
        <div className="step-head">
          <span className="step-num" aria-hidden>
            1
          </span>
          <h2>Elige el periodo</h2>
        </div>
        <div className="period-grid" role="group" aria-label="Periodo del informe">
          {PRESETS.map((p) => (
            <button key={p.days} className="period-opt" aria-label={p.label} aria-pressed={preset === p.days} onClick={() => setPreset(p.days)}>
              <span className="po-num" aria-hidden>
                {p.num}
              </span>
              <span className="po-label">{p.unit}</span>
              {p.recommended && <span className="po-rec">Recomendado</span>}
            </button>
          ))}
        </div>
        <button className="btn ghost block" aria-pressed={preset === 'custom'} onClick={() => setPreset('custom')}>
          <Icon name="event" size={20} /> Elegir otras fechas
        </button>
        {preset === 'custom' && (
          <div className="row">
            <label className="field" style={{ flex: 1 }}>
              <span className="hint">Desde</span>
              <input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
            </label>
            <label className="field" style={{ flex: 1 }}>
              <span className="hint">Hasta</span>
              <input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} />
            </label>
          </div>
        )}
        <div className="period-summary" aria-live="polite">
          <span className="ps-dates">
            🗓️ Del {formatDate(range.from)} al {formatDate(addDays(range.to, -1))}
          </span>
          <span className="ps-count">
            {n === 0 ? (
              'No hay migrañas apuntadas en estas fechas'
            ) : (
              <>
                Incluye <b>{n}</b> {n === 1 ? 'migraña' : 'migrañas'} · <b>{s.headacheDays}</b> {s.headacheDays === 1 ? 'día' : 'días'} con dolor
              </>
            )}
          </span>
        </div>
      </section>

      {/* Paso 2: qué hacer */}
      <section className="card stack">
        <div className="step-head">
          <span className="step-num" aria-hidden>
            2
          </span>
          <h2>¿Qué quieres hacer?</h2>
        </div>
        <button className="action-card primary" disabled={busy} onClick={() => make(true)}>
          <span className="ac-icon" aria-hidden>
            <Icon name="share" />
          </span>
          <span className="ac-text">
            <strong>{busyLabel ?? 'Compartir el informe'}</strong>
            <small>Por WhatsApp, correo u otra app</small>
          </span>
          <Icon name="chevronRight" />
        </button>
        <button className="action-card" disabled={busy} onClick={sendEmail}>
          <span className="ac-icon tone-sky" aria-hidden>
            <Icon name="mail" />
          </span>
          <span className="ac-text">
            <strong>Enviar a mi médico</strong>
            <small>{settings.doctorEmail ? `Por correo a ${settings.doctorEmail}` : 'Por correo electrónico'}</small>
          </span>
          <Icon name="chevronRight" />
        </button>
        <button className="action-card" disabled={busy} onClick={() => make(false)}>
          <span className="ac-icon tone-mint" aria-hidden>
            <Icon name="download" />
          </span>
          <span className="ac-text">
            <strong>Descargar el PDF</strong>
            <small>Se guarda en el móvil o en el ordenador</small>
          </span>
          <Icon name="chevronRight" />
        </button>
        {(!settings.patientName || !settings.doctorEmail) && (
          <p className="small muted" style={{ margin: 0 }}>
            💡 En <Link to="/ajustes">Ajustes</Link> puedes poner{' '}
            {!settings.patientName && !settings.doctorEmail
              ? 'tu nombre y el correo de tu médico'
              : !settings.patientName
                ? 'tu nombre para que salga en el informe'
                : 'el correo de tu médico para enviárselo más rápido'}
            .
          </p>
        )}
      </section>

      <details className="card more-options">
        <summary>
          <Icon name="settings" size={20} /> Más opciones
        </summary>
        <div className="stack" style={{ marginTop: 12 }}>
          <label className="switch">
            <input type="checkbox" checked={detail} onChange={(e) => setDetail(e.target.checked)} />
            Incluir la lista de cada migraña
          </label>
          {detail && (
            <label className="switch">
              <input type="checkbox" checked={notes} onChange={(e) => setNotes(e.target.checked)} />
              Incluir mis notas
            </label>
          )}
          <button
            className="btn block"
            onClick={() => downloadBlob(attacksCsv(s.attacks), `migranas_${dayKey(range.from)}_${dayKey(addDays(range.to, -1))}.csv`)}
          >
            <Icon name="table" /> Descargar en Excel (CSV)
          </button>
        </div>
      </details>

      <h2 style={{ marginTop: 8 }}>Antes de ir a la consulta</h2>
      <MidasCard />
    </div>
  );
}
