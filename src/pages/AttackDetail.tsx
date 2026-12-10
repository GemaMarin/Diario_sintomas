import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../lib/AppData';
import { effectLabel, impactLabel, kindLabel, labelOf, type ListKey } from '../lib/catalog';
import { formatDateLong, formatDateTime, formatDuration, formatTime, minutesBetween } from '../lib/dates';
import { intensityClass, intensityWord } from '../components/Intensity';
import { TopBar } from '../components/TopBar';
import { SectionTitle } from '../components/SectionTitle';
import { Icon } from '../components/Icon';
import { useConfirm } from '../components/Confirm';
import { HeadMini } from '../components/HeadMap';
import { PainFace } from '../components/Intensity';
import type { Attack } from '../lib/types';
import type { StepKey } from '../lib/steps';

export function AttackDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const confirm = useConfirm();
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
  const remove = async () => {
    const ok = await confirm({
      title: '¿Borrar este episodio?',
      message: 'Se eliminará del historial y de los informes. No se puede deshacer.',
      confirmLabel: 'Borrar',
      danger: true,
    });
    if (ok) {
      deleteAttack(a.id);
      toast('Episodio borrado');
      nav('/', { replace: true });
    }
  };
  const end = () => {
    const now = new Date().toISOString();
    const ended = { ...a, endedAt: now, updatedAt: now };
    saveAttack(ended);
    nav(`/episodio/${a.id}/editar?paso=${a.meds.length ? 'medicacion' : 'alivio'}`, { state: { attack: ended } });
  };
  const edit = (paso: StepKey) => nav(`/episodio/${a.id}/editar?paso=${paso}`, { state: { attack: a } });

  const rows: { label: string; value: string; paso: StepKey }[] = [
    ...(a.locations.length ? [] : [{ label: 'Dónde duele', value: '—', paso: 'donde' as const }]),
    { label: 'Tipo de dolor', value: list('pain', a.painTypes), paso: 'donde' },
    { label: 'Síntomas', value: list('symptom', a.symptoms), paso: 'sintomas' },
    { label: 'Aura', value: list('aura', a.aura), paso: 'sintomas' },
    { label: 'Posibles causas', value: list('trigger', a.triggers), paso: 'causas' },
    {
      label: 'Medicación',
      value: a.meds.length
        ? a.meds.map((m) => `${m.name}${m.dose ? ` ${m.dose}` : ''} a las ${formatTime(m.takenAt)}: ${effectLabel(m.effect).toLowerCase()}`).join('\n')
        : '—',
      paso: 'medicacion',
    },
    { label: 'Qué ayudó', value: list('relief', a.reliefs), paso: 'alivio' },
    { label: 'Impacto', value: `${impactLabel(a.impact)}${a.missedActivity ? ' · dejó actividades' : ''}`, paso: 'alivio' },
    { label: 'Lugar', value: a.place ? labelOf('place', a.place) : '—', paso: 'cuando' },
    { label: 'Notas', value: a.notes || '—', paso: 'notas' },
  ];

  return (
    <div className="stack">
      <TopBar title={formatDateLong(a.startedAt)} back />

      <section className="card row" style={{ gap: 16 }}>
        <PainFace level={a.intensity} size={72} />
        <div>
          <div style={{ fontWeight: 500, fontSize: '1.125rem' }}>
            {kindLabel(a.kind)} · <span className={`int-pill ${intensityClass(a.intensity)}`}>{a.intensity}</span> {intensityWord(a.intensity)}
          </div>
          <div className="muted">
            {formatTime(a.startedAt)} –{' '}
            {a.endedAt ? `${formatDateTime(a.endedAt)} (${formatDuration(minutesBetween(a.startedAt, a.endedAt))})` : 'en curso'}
          </div>
        </div>
      </section>

      {!a.endedAt && (
        <button className="btn primary big block" onClick={end}>
          <Icon name="checkCircle" /> Ya se me ha pasado
        </button>
      )}

      {a.locations.length > 0 && (
        <button className="card" style={{ border: 0, cursor: 'pointer', textAlign: 'left', color: 'inherit' }} onClick={() => edit('donde')} aria-label="Cambiar dónde duele">
          <SectionTitle emoji="🎯" tone="rose" title="Dónde duele" subtitle={list('zone', a.locations)} />
          <HeadMini zones={a.locations} />
        </button>
      )}

      <section className="card" style={{ paddingTop: 8, paddingBottom: 8 }}>
        <div className="kv">
          {rows.map((r) => (
            <button key={r.label} className="kv-row" onClick={() => edit(r.paso)} aria-label={`${r.label}: ${r.value}. Cambiar`}>
              <span className="txt">
                <span className="k">{r.label}</span>
                <span className="v" style={{ whiteSpace: 'pre-line' }}>
                  {r.value}
                </span>
              </span>
              <Icon name="edit" size={20} />
            </button>
          ))}
          {a.weather && (
            <div className="kv-row static">
              <span className="txt">
                <span className="k">Tiempo al empezar</span>
                <span className="v">
                  {a.weather.temperature ?? '—'} °C · {a.weather.humidity ?? '—'} % · {a.weather.pressure ?? '—'} hPa
                  {a.weather.pressureChange24h != null && ` (${a.weather.pressureChange24h > 0 ? '+' : ''}${a.weather.pressureChange24h} en 24 h)`}
                </span>
              </span>
            </div>
          )}
        </div>
      </section>

      <div className="row">
        <button className="btn tonal block" onClick={() => edit('cuando')}>
          <Icon name="edit" size={20} /> Editar
        </button>
        <button className="btn danger block" onClick={remove}>
          <Icon name="del" size={20} /> Borrar
        </button>
      </div>
    </div>
  );
}
