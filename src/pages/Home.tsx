import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { emptyAttack, useApp } from '../lib/AppData';
import { formatDateLong, formatDuration, formatTime, minutesBetween, startOfDay } from '../lib/dates';
import { fmt1, lastDays, summarize } from '../lib/stats';
import { AttackItem } from '../components/AttackItem';
import { Icon } from '../components/Icon';
import { intensityWord, PainFace } from '../components/Intensity';
import { DayCheck } from '../components/DayCheck';

function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function Home() {
  const { attacks, ongoing, settings, saveAttack, mode, toast } = useApp();
  const nav = useNavigate();
  const now = useNow();
  const s30 = summarize(attacks, settings, lastDays(30, now));

  const startNow = () => {
    const a = emptyAttack(new Date());
    saveAttack(a);
    nav(`/episodio/${a.id}/editar?paso=intensidad`, { state: { attack: a } });
  };

  const finish = () => {
    if (!ongoing) return;
    const now = new Date().toISOString();
    const ended = { ...ongoing, endedAt: now, updatedAt: now };
    saveAttack(ended);
    toast('Apuntado el final de la migraña. ¿Qué tal fue?');
    nav(`/episodio/${ongoing.id}/editar?paso=${ongoing.meds.length ? 'medicacion' : 'alivio'}`, { state: { attack: ended } });
  };

  const last = attacks.find((a) => a.endedAt) ?? attacks[0];
  const daysFree = last && !ongoing ? Math.floor(minutesBetween(startOfDay(new Date(last.endedAt ?? last.startedAt)), startOfDay(now)) / 1440) : null;
  const hour = now.getHours();
  const greet = hour < 13 ? 'Buenos días' : hour < 21 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="stack">
      <header className="topbar" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
        <h1>
          {greet}
          {settings.patientName ? `, ${settings.patientName.split(' ')[0]}` : ''}
        </h1>
        <span className="muted">{formatDateLong(now)}</span>
      </header>

      {mode === 'local' && (
        <div className="banner">
          <Icon name="info" size={20} />
          <span>Modo de prueba: los datos se guardan solo en este dispositivo. Configura Firebase para tener copia en la nube.</span>
        </div>
      )}

      {ongoing ? (
        <section className="ongoing stack" aria-live="polite">
          <div>
            <div className="row section-label" style={{ color: 'inherit' }}>
              <Icon name="schedule" size={20} /> Migraña en curso
            </div>
            <div className="big-time">{formatDuration(minutesBetween(ongoing.startedAt, now))}</div>
            <div>
              Desde las {formatTime(ongoing.startedAt)} · Intensidad {ongoing.intensity} ({intensityWord(ongoing.intensity).toLowerCase()})
              {ongoing.meds.length > 0 && ` · ${ongoing.meds.length} ${ongoing.meds.length === 1 ? 'medicamento' : 'medicamentos'}`}
            </div>
          </div>
          <button className="btn primary big block" onClick={finish}>
            <Icon name="checkCircle" /> Ya se me ha pasado
          </button>
          <div className="row">
            <Link className="btn block" to={`/episodio/${ongoing.id}/editar?paso=medicacion`}>
              <Icon name="medication" size={20} /> Medicación
            </Link>
            <Link className="btn block" to={`/episodio/${ongoing.id}/editar?paso=cuando`}>
              <Icon name="edit" size={20} /> Detalles
            </Link>
          </div>
        </section>
      ) : (
        <button className="hero-btn" onClick={startNow}>
          <span className="hero-icon">
            <PainFace level={7} size={62} />
          </span>
          <span className="hero-text">
            <strong>Tengo migraña ahora</strong>
            <small>Se apunta la hora de inicio y luego añades los detalles</small>
          </span>
        </button>
      )}

      <Link className="past-btn" to="/nuevo">
        <span className="past-icon" aria-hidden>
          <CalendarArt />
        </span>
        <span className="hero-text">
          <strong>Apuntar una migraña pasada</strong>
          <small>Elige el día y la hora en que te dolió</small>
        </span>
        <Icon name="chevronRight" />
      </Link>

      <DayCheck now={now} />

      {daysFree != null && daysFree > 0 && (
        <div className="card row tone-mint" style={{ gap: 16, boxShadow: 'none' }}>
          <span className="bubble" style={{ background: 'rgba(255,255,255,.55)', fontSize: '1.75rem' }} aria-hidden>
            🌸
          </span>
          <span>
            <span style={{ fontSize: '2rem', lineHeight: 1, fontWeight: 600 }}>{daysFree}</span>{' '}
            {daysFree === 1 ? 'día' : 'días'} sin migraña. ¡Sigue así!
          </span>
        </div>
      )}

      <section className="stack">
        <h2>Últimos 30 días</h2>
        <div className="tiles">
          <div className="tile">
            <span className="tile-emoji tone-rose" aria-hidden>🤕</span>
            <div className="label">Días con dolor</div>
            <div className="value">{s30.headacheDays}</div>
          </div>
          <div className="tile">
            <span className="tile-emoji tone-lavender" aria-hidden>💊</span>
            <div className="label">Días con medicación</div>
            <div className="value">{s30.medDays}</div>
          </div>
          <div className="tile">
            <span className="tile-emoji tone-peach" aria-hidden>📋</span>
            <div className="label">Episodios</div>
            <div className="value">{s30.count}</div>
            <div className="sub">Intensidad media {fmt1(s30.avgIntensity)}</div>
          </div>
        </div>
        {s30.overuseWarning && (
          <div className="card warn small callout">
            <Icon name="warning" size={20} />
            <span>
              <b>Mucha medicación para el dolor.</b> {s30.overuseWarning} Tomarla con tanta frecuencia puede empeorar los
              dolores de cabeza; coméntalo con tu médico.
            </span>
          </div>
        )}
      </section>

      <section className="stack">
        <div className="row">
          <h2>Últimos episodios</h2>
          <span className="spacer" />
          {attacks.length > 0 && (
            <Link to="/calendario?vista=lista" className="btn ghost">
              Ver todos
            </Link>
          )}
        </div>
        {attacks.length === 0 ? (
          <div className="card empty-state">
            <span className="big-emoji" aria-hidden>🌿</span>
            <b>Todavía no hay episodios</b>
            <p className="muted small">Cuando tengas una migraña, pulsa el botón morado de arriba. Solo hace falta un toque.</p>
          </div>
        ) : (
          attacks.slice(0, 4).map((a) => <AttackItem key={a.id} a={a} />)
        )}
      </section>
    </div>
  );
}

/** Dibujo de calendario con reloj para «Apuntar una migraña pasada». */
function CalendarArt() {
  return (
    <svg viewBox="0 0 64 64" width="52" height="52">
      <rect x="8" y="12" width="44" height="42" rx="9" fill="#fff" stroke="#c9b8f5" strokeWidth="2" />
      <path d="M8 21a9 9 0 0 1 9-9h26a9 9 0 0 1 9 9v4H8z" fill="#8b6cf0" />
      <rect x="19" y="7" width="4" height="10" rx="2" fill="#5b3cc4" />
      <rect x="37" y="7" width="4" height="10" rx="2" fill="#5b3cc4" />
      <g fill="#e4dcfb">
        <circle cx="18" cy="33" r="3" />
        <circle cx="28" cy="33" r="3" />
        <circle cx="18" cy="43" r="3" />
      </g>
      <circle cx="28" cy="43" r="3.4" fill="#e2654d" />
      <circle cx="46" cy="46" r="13" fill="#ffe3d6" stroke="#fff" strokeWidth="2.5" />
      <path d="M46 39v7l4.5 3" fill="none" stroke="#bd3a2a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
