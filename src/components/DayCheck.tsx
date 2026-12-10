import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../lib/AppData';
import { addDays, dayKey, daysSpanned, formatDateMid, parseDayKey } from '../lib/dates';
import { useState } from 'react';
import { Icon } from './Icon';
import { SectionTitle } from './SectionTitle';


/** Días con algún episodio registrado (de cualquier tipo). */
function attackDays(attacks: { startedAt: string; endedAt: string | null }[]): Set<string> {
  const s = new Set<string>();
  for (const a of attacks) for (const k of daysSpanned(a.startedAt, a.endedAt)) s.add(k);
  return s;
}

/**
 * Tarjeta de Inicio: «¿Te ha dolido hoy?» con un toque, y aviso de los días
 * anteriores (hasta 7) que se quedaron sin apuntar.
 */
export function DayCheck({ now }: { now: Date }) {
  const { attacks, days, saveDay, ongoing, toast } = useApp();
  const nav = useNavigate();
  const [showAll, setShowAll] = useState(false);
  const today = dayKey(now);
  const withAttack = attackDays(attacks);

  // Desde cuándo se usa la app: el primer registro que haya.
  const firstKeys = [...days.keys(), ...attacks.map((a) => dayKey(a.startedAt))].sort();
  const first = firstKeys[0];

  const recorded = (k: string) => withAttack.has(k) || Boolean(days.get(k)?.noPain);
  const missing: string[] = [];
  if (first) {
    for (let i = 1; i <= 7; i++) {
      const k = dayKey(addDays(parseDayKey(today), -i));
      if (k < first) break;
      if (!recorded(k)) missing.push(k);
    }
  }

  const markNoPain = (keys: string[]) => {
    for (const k of keys) saveDay({ ...(days.get(k) ?? { date: k }), noPain: true });
    toast(keys.length === 1 ? 'Apuntado: sin dolor 🌸' : `Apuntados ${keys.length} días sin dolor 🌸`);
  };

  const todayLog = days.get(today);
  const todayHasAttack = withAttack.has(today) || Boolean(ongoing);

  return (
    <>
      {missing.length > 0 && (
        <section className="card stack reminder-card" aria-live="polite">
          <SectionTitle
            emoji="🔔"
            tone="butter"
            title={missing.length === 1 ? 'Te falta un día por apuntar' : `Te faltan ${missing.length} días por apuntar`}
            subtitle="¿Te dolió la cabeza estos días?"
          />
          <ul className="missing-days">
            {(showAll ? missing : missing.slice(0, 3)).map((k) => (
              <li key={k}>
                <span className="md-day">{formatDateMid(parseDayKey(k))}</span>
                <span className="md-actions">
                  <button className="btn small-btn" onClick={() => markNoPain([k])} aria-label={`${formatDateMid(parseDayKey(k))}: no me dolió`}>
                    No
                  </button>
                  <button
                    className="btn tonal small-btn"
                    onClick={() => nav(`/nuevo?fecha=${k}`)}
                    aria-label={`${formatDateMid(parseDayKey(k))}: sí me dolió, apuntar`}
                  >
                    Sí
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {missing.length > 3 && !showAll && (
            <button className="btn ghost block" onClick={() => setShowAll(true)}>
              Ver {missing.length - 3} {missing.length - 3 === 1 ? 'día más' : 'días más'}
            </button>
          )}
          {missing.length > 1 && (
            <button className="btn ghost block" onClick={() => markNoPain(missing)}>
              <Icon name="check" size={20} /> Ninguno de estos días me dolió
            </button>
          )}
        </section>
      )}

      {!todayHasAttack &&
        (todayLog?.noPain ? (
          <div className="card row tone-mint today-ok" style={{ gap: 14, boxShadow: 'none' }}>
            <span className="bubble" style={{ background: 'rgba(255,255,255,.55)' }} aria-hidden>
              ✅
            </span>
            <span style={{ flex: 1 }}>
              <b>Hoy sin dolor</b>
              <br />
              <span className="small">Apuntado. ¡Que siga así!</span>
            </span>
            <button className="btn ghost" onClick={() => saveDay({ ...todayLog, noPain: false })}>
              Deshacer
            </button>
          </div>
        ) : (
          <section className="card stack">
            <SectionTitle emoji="☀️" tone="mint" title="¿Te ha dolido la cabeza hoy?" />
            <div className="row">
              <button className="btn block big nopain-btn" onClick={() => markNoPain([today])}>
                😊 No, hoy no
              </button>
              <Link className="btn tonal block big" to={`/nuevo?fecha=${today}`}>
                Sí, apuntar
              </Link>
            </div>
          </section>
        ))}
    </>
  );
}
