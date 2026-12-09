import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../lib/AppData';
import { effectLabel, impactLabel, kindLabel, labelOf, type ListKey } from '../lib/catalog';
import { formatDateLong, formatDateTime, formatDuration, formatTime, minutesBetween } from '../lib/dates';
import { intensityClass, intensityWord } from '../components/Intensity';
import { TopBar } from '../components/TopBar';
import type { Attack } from '../lib/types';

export function AttackDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const passed = (useLocation().state as { attack?: Attack } | null)?.attack;
  const { attacks, deleteAttack, saveAttack, toast } = useApp();
  const stored = attacks.find((x) => x.id === id);
  const a = passed && passed.id === id && (!stored || passed.updatedAt > stored.updatedAt) ? passed : stored;

  if (!a)
    return (
      <div className="stack">
        <TopBar title="Episodio" back />
        <p className="muted">Este episodio no existe o se ha borrado.</p>
      </div>
    );

  const list = (key: ListKey, ids: string[]) => (ids.length ? ids.map((x) => labelOf(key, x)).join(', ') : '—');
  const remove = () => {
    if (window.confirm('¿Borrar este episodio? No se puede deshacer.')) {
      deleteAttack(a.id);
      toast('Episodio borrado');
      nav('/', { replace: true });
    }
  };
  const end = () => {
    const now = new Date().toISOString();
    const ended = { ...a, endedAt: now, updatedAt: now };
    saveAttack(ended);
    nav(`/episodio/${a.id}/editar?paso=${a.meds.length ? 5 : 6}`, { state: { attack: ended } });
  };
  const edit = (paso: number) => nav(`/episodio/${a.id}/editar?paso=${paso}`, { state: { attack: a } });

  const Row = ({ label, value, paso }: { label: string; value: string; paso: number }) => (
    <>
      <dt>{label}</dt>
      <dd>
        <button className="btn ghost" style={{ padding: 0, minHeight: 0, textAlign: 'left', fontWeight: 600, color: 'inherit' }} onClick={() => edit(paso)}>
          {value}
        </button>
      </dd>
    </>
  );

  return (
    <div className="stack">
      <TopBar title={formatDateLong(a.startedAt)} back />

      <section className="card row">
        <div className={intensityClass(a.intensity)} style={{ width: 64, height: 64, borderRadius: 16, display: 'grid', placeItems: 'center', fontSize: '1.6rem', fontWeight: 800 }}>
          {a.intensity}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
            {kindLabel(a.kind)} · {intensityWord(a.intensity)}
          </div>
          <div className="muted">
            {formatTime(a.startedAt)} –{' '}
            {a.endedAt ? `${formatDateTime(a.endedAt)} (${formatDuration(minutesBetween(a.startedAt, a.endedAt))})` : 'en curso'}
          </div>
        </div>
      </section>

      {!a.endedAt && (
        <button className="btn primary big block" onClick={end}>
          ✅ Ya se me ha pasado
        </button>
      )}

      <section className="card">
        <p className="small muted" style={{ marginBottom: 10 }}>
          Toca cualquier dato para cambiarlo.
        </p>
        <dl className="kv">
          <Row label="Dónde duele" value={list('zone', a.locations)} paso={2} />
          <Row label="Tipo de dolor" value={list('pain', a.painTypes)} paso={2} />
          <Row label="Síntomas" value={list('symptom', a.symptoms)} paso={3} />
          <Row label="Aura" value={list('aura', a.aura)} paso={3} />
          <Row label="Posibles causas" value={list('trigger', a.triggers)} paso={4} />
          <Row
            label="Medicación"
            value={a.meds.length ? a.meds.map((m) => `${m.name}${m.dose ? ` ${m.dose}` : ''} a las ${formatTime(m.takenAt)} → ${effectLabel(m.effect).toLowerCase()}`).join('; ') : '—'}
            paso={5}
          />
          <Row label="Qué ayudó" value={list('relief', a.reliefs)} paso={6} />
          <Row label="Impacto" value={`${impactLabel(a.impact)}${a.missedActivity ? ' · dejó actividades' : ''}`} paso={6} />
          <Row label="Lugar" value={a.place ? labelOf('place', a.place) : '—'} paso={0} />
          <Row label="Notas" value={a.notes || '—'} paso={7} />
          {a.weather && (
            <>
              <dt>Tiempo</dt>
              <dd>
                {a.weather.temperature ?? '—'} °C · {a.weather.humidity ?? '—'} % · {a.weather.pressure ?? '—'} hPa
                {a.weather.pressureChange24h != null && ` (${a.weather.pressureChange24h > 0 ? '+' : ''}${a.weather.pressureChange24h} en 24 h)`}
              </dd>
            </>
          )}
        </dl>
      </section>

      <div className="row">
        <button className="btn block" onClick={() => edit(0)}>
          ✏️ Editar
        </button>
        <button className="btn danger block" onClick={remove}>
          🗑️ Borrar
        </button>
      </div>
      <Link to="/" className="btn ghost">
        Volver al inicio
      </Link>
    </div>
  );
}
