import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../lib/AppData';
import { addDays, dayKey, formatDateLong, parseDayKey } from '../lib/dates';
import { SectionTitle } from '../components/SectionTitle';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';
import type { DayLog } from '../lib/types';

const QUALITY = ['😫', '😕', '😐', '🙂', '😄'];
const STRESS = ['😌', '🙂', '😐', '😟', '😣'];

function Scale({ value, onChange, icons, label }: { value: number | null | undefined; onChange: (v: number | null) => void; icons: string[]; label: string }) {
  return (
    <div className="scale5" role="radiogroup" aria-label={label}>
      {icons.map((ic, i) => (
        <button
          key={i}
          role="radio"
          aria-checked={value === i + 1}
          aria-pressed={value === i + 1}
          aria-label={`${i + 1} de 5`}
          onClick={() => onChange(value === i + 1 ? null : i + 1)}
        >
          {ic}
        </button>
      ))}
    </div>
  );
}

function Stepper({ value, onChange, unit }: { value: number | null | undefined; onChange: (v: number | null) => void; unit: string }) {
  const v = value ?? 0;
  return (
    <div className="stepper">
      <button className="icon-btn outlined" aria-label="Menos" onClick={() => onChange(Math.max(0, v - 1))}>
        <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>−</span>
      </button>
      <span className="value">{value == null ? '—' : `${v} ${unit}`}</span>
      <button className="icon-btn outlined" aria-label="Más" onClick={() => onChange(v + 1)}>
        <Icon name="add" />
      </button>
    </div>
  );
}

export function DayLogPage() {
  const { date = dayKey(new Date()) } = useParams();
  const nav = useNavigate();
  const { days, saveDay, attacks, toast } = useApp();
  const stored = days.get(date);
  const [d, setD] = useState<DayLog>(stored ?? { date });
  const [notes, setNotes] = useState(stored?.notes ?? '');

  // Al cambiar de día, cargar sus datos.
  useEffect(() => {
    const s = days.get(date);
    setD(s ?? { date });
    setNotes(s?.notes ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const set = (patch: Partial<DayLog>) => {
    const next = { ...d, ...patch, date };
    setD(next);
    saveDay(next);
  };

  const today = dayKey(new Date());
  const prev = dayKey(addDays(parseDayKey(date), -1));
  const next = dayKey(addDays(parseDayKey(date), 1));
  const dayAttacks = attacks.filter((a) => dayKey(a.startedAt) === date);

  return (
    <div className="stack" style={{ paddingBottom: 90 }}>
      <TopBar title="Registro del día" back />
      <div className="row">
        <button className="icon-btn" aria-label="Día anterior" onClick={() => nav(`/dia/${prev}`, { replace: true })}>
          <Icon name="chevronLeft" />
        </button>
        <b className="center" style={{ flex: 1, fontWeight: 500 }}>
          {formatDateLong(parseDayKey(date))}
        </b>
        <button className="icon-btn" aria-label="Día siguiente" disabled={next > today} onClick={() => nav(`/dia/${next}`, { replace: true })}>
          <Icon name="chevronRight" />
        </button>
      </div>
      <p className="small muted">Rellena solo lo que quieras. Todo es opcional.</p>

      <section className="card stack">
        <SectionTitle emoji="😴" tone="lavender" title="Sueño" subtitle="La noche anterior" />
        <div className="chips">
          {[4, 5, 6, 7, 8, 9, 10].map((h) => (
            <button key={h} className="chip" aria-pressed={d.sleepHours === h} onClick={() => set({ sleepHours: d.sleepHours === h ? null : h })}>
              {h === 4 ? '≤4' : h === 10 ? '10+' : h} h
            </button>
          ))}
        </div>
        <span className="small muted">¿Qué tal dormiste?</span>
        <Scale value={d.sleepQuality} onChange={(v) => set({ sleepQuality: v })} icons={QUALITY} label="Calidad del sueño" />
      </section>

      <section className="card stack">
        <SectionTitle emoji="😣" tone="peach" title="Estrés / nervios" />
        <Scale value={d.stress} onChange={(v) => set({ stress: v })} icons={STRESS} label="Nivel de estrés" />
        <div className="row small muted">
          <span>Tranquila</span>
          <span className="spacer" />
          <span>Muy estresada</span>
        </div>
      </section>

      <section className="card stack">
        <SectionTitle emoji="💧" tone="sky" title="Agua y café" />
        <span className="small muted">Vasos de agua</span>
        <Stepper value={d.water} onChange={(v) => set({ water: v })} unit="vasos" />
        <span className="small muted">Cafés / bebidas con cafeína</span>
        <Stepper value={d.caffeine} onChange={(v) => set({ caffeine: v })} unit="tazas" />
      </section>

      <section className="card stack">
        <SectionTitle emoji="🗒️" tone="mint" title="Otros" />
        <label className="switch">
          <input type="checkbox" checked={!!d.skippedMeal} onChange={(e) => set({ skippedMeal: e.target.checked })} />
          Me salté alguna comida
        </label>
        <label className="switch">
          <input type="checkbox" checked={!!d.alcohol} onChange={(e) => set({ alcohol: e.target.checked })} />
          Tomé alcohol
        </label>
        <label className="switch">
          <input type="checkbox" checked={!!d.exercise} onChange={(e) => set({ exercise: e.target.checked })} />
          Hice ejercicio
        </label>
        <label className="field">
          Notas del día
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (d.notes ?? '') && set({ notes })} />
        </label>
      </section>

      {dayAttacks.length > 0 ? (
        <div className="card soft small">Este día tienes {dayAttacks.length} episodio(s) registrado(s).</div>
      ) : (
        <Link className="btn tonal block" to={`/nuevo?fecha=${date}`}>
          <Icon name="add" /> Apuntar una migraña este día
        </Link>
      )}

      <div className="wizard-nav">
        <div className="inner">
          <button
            className="btn primary big"
            onClick={() => {
              if (notes !== (d.notes ?? '')) saveDay({ ...d, notes, date });
              toast('Día guardado ✓');
              if (window.history.length > 1) nav(-1);
              else nav('/');
            }}
          >
            <Icon name="check" /> Guardar
          </button>
        </div>
      </div>
    </div>
  );
}
