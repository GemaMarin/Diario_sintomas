import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/AppData';
import { addDays, dayKey, formatDate, parseDayKey } from '../lib/dates';
import { fmt1, lastDays, summarize, type Range } from '../lib/stats';
import { attacksCsv, downloadBlob, emailReport, shareOrDownload } from '../lib/exporters';
import { SectionTitle } from '../components/SectionTitle';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';
import { MidasCard } from '../components/Midas';
import { StatStrip } from '../components/StatStrip';

const PRESETS = [
  { days: 30, label: '1 mes' },
  { days: 91, label: '3 meses' },
  { days: 182, label: '6 meses' },
  { days: 365, label: '1 año' },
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

  return (
    <div className="stack">
      <TopBar title="Informe para el médico" />
      <p className="muted">
        Genera un PDF con el resumen, la evolución, la medicación y el detalle de cada episodio para enseñarlo en la consulta o
        enviarlo por WhatsApp o correo.
      </p>

      {!settings.patientName && (
        <div className="banner">
          <Icon name="info" size={20} />
          <span>
            Consejo: pon tu nombre en <Link to="/ajustes">Ajustes</Link> para que aparezca en el informe.
          </span>
        </div>
      )}

      <section className="card stack">
        <SectionTitle emoji="🗓️" tone="sky" title="Periodo" />
        <div className="chips">
          {PRESETS.map((p) => (
            <button key={p.days} className="chip" aria-pressed={preset === p.days} onClick={() => setPreset(p.days)}>
              {p.label}
            </button>
          ))}
          <button className="chip" aria-pressed={preset === 'custom'} onClick={() => setPreset('custom')}>
            Elegir fechas
          </button>
        </div>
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
        <p className="small muted">
          {formatDate(range.from)} – {formatDate(addDays(range.to, -1))}
        </p>
        <label className="switch">
          <input type="checkbox" checked={detail} onChange={(e) => setDetail(e.target.checked)} />
          Incluir la lista detallada de episodios
        </label>
        {detail && (
          <label className="switch">
            <input type="checkbox" checked={notes} onChange={(e) => setNotes(e.target.checked)} />
            Incluir mis notas
          </label>
        )}
      </section>

      <section className="stack" style={{ gap: 8 }}>
        <h2>Vista previa</h2>
        <StatStrip
          items={[
            { emoji: '📋', tone: 'peach', label: 'Episodios', value: s.count },
            { emoji: '🤕', tone: 'rose', label: 'Días con dolor', value: s.headacheDays, sub: `${fmt1(s.headacheDaysPerMonth)} al mes` },
            { emoji: '💊', tone: 'lavender', label: 'Días con medicación', value: s.medDays, sub: `${fmt1(s.medDaysPerMonth)} al mes` },
          ]}
        />
      </section>

      <MidasCard />

      <button className="btn primary big block" disabled={busy} onClick={() => make(true)}>
        <Icon name="share" /> {busy ? 'Creando PDF…' : 'Crear y compartir PDF'}
      </button>
      <button className="btn tonal big block" disabled={busy} onClick={sendEmail}>
        <Icon name="mail" /> Enviar por correo
      </button>
      {settings.doctorEmail ? (
        <p className="small muted center" style={{ margin: '-4px 0 0' }}>
          Para: {settings.doctorEmail}
        </p>
      ) : (
        <p className="small muted center" style={{ margin: '-4px 0 0' }}>
          Consejo: guarda el correo de tu médico en <Link to="/ajustes">Ajustes</Link>.
        </p>
      )}
      <button className="btn block" disabled={busy} onClick={() => make(false)}>
        <Icon name="download" /> Descargar PDF
      </button>
      <button
        className="btn ghost block"
        onClick={() => downloadBlob(attacksCsv(s.attacks), `migranas_${dayKey(range.from)}_${dayKey(addDays(range.to, -1))}.csv`)}
      >
        <Icon name="table" /> Exportar a Excel (CSV)
      </button>
    </div>
  );
}
