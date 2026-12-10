import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../lib/AppData';
import {
  WEEKDAYS_SHORT,
  addMonths,
  dayKey,
  daysSpanned,
  formatDateLong,
  formatMonth,
  mondayIndex,
  parseDayKey,
  startOfMonth,
} from '../lib/dates';
import { headacheDaySet, medDaySets } from '../lib/stats';
import { AttackItem } from '../components/AttackItem';
import { intensityClass } from '../components/Intensity';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';
import type { Attack } from '../lib/types';

export function CalendarPage() {
  const [params, setParams] = useSearchParams();
  const view = params.get('vista') === 'lista' ? 'lista' : 'calendario';
  return (
    <div className="stack">
      <TopBar title="Historial" />
      <div className="seg" role="group" aria-label="Vista">
        <button aria-pressed={view === 'calendario'} onClick={() => setParams({}, { replace: true })}>
          Calendario
        </button>
        <button aria-pressed={view === 'lista'} onClick={() => setParams({ vista: 'lista' }, { replace: true })}>
          Lista
        </button>
      </div>
      {view === 'calendario' ? <MonthView /> : <ListView />}
    </div>
  );
}

function MonthView() {
  const { attacks, days, settings } = useApp();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [sel, setSel] = useState<string>(() => dayKey(new Date()));
  const today = dayKey(new Date());

  const range = { from: month, to: addMonths(month, 1) };
  const maxByDay = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of attacks)
      if (a.kind !== 'aura_only')
        for (const k of daysSpanned(a.startedAt, a.endedAt)) m.set(k, Math.max(m.get(k) ?? 0, a.intensity));
    return m;
  }, [attacks]);
  const meds = medDaySets(attacks, range, settings).any;
  const hd = headacheDaySet(attacks, range).size;

  const lead = mondayIndex(month);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, i) => dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1))),
  ];

  const selAttacks = attacks.filter((a: Attack) => daysSpanned(a.startedAt, a.endedAt).includes(sel));
  const selLog = days.get(sel);

  return (
    <>
      <section className="card stack">
        <div className="row">
          <button className="icon-btn" aria-label="Mes anterior" onClick={() => setMonth(addMonths(month, -1))}>
            <Icon name="chevronLeft" />
          </button>
          <h2 className="center" style={{ flex: 1, margin: 0 }}>
            {formatMonth(month)}
          </h2>
          <button className="icon-btn" aria-label="Mes siguiente" onClick={() => setMonth(addMonths(month, 1))}>
            <Icon name="chevronRight" />
          </button>
        </div>
        <p className="center small muted">
          {hd} {hd === 1 ? 'día' : 'días'} con dolor · {meds.size} con medicación
        </p>
        <div className="cal">
          {WEEKDAYS_SHORT.map((w) => (
            <div className="wd" key={w}>
              {w}
            </div>
          ))}
          {cells.map((k, i) => {
            if (!k) return <button key={`e${i}`} className="empty" tabIndex={-1} aria-hidden />;
            const inten = maxByDay.get(k);
            const log = days.get(k);
            const cls = [
              inten != null ? intensityClass(inten) : log?.noPain ? 'nopain' : '',
              k === today ? 'today' : '',
              k === sel ? 'sel' : '',
              k > today ? 'future' : '',
            ].join(' ');
            const label = `${formatDateLong(parseDayKey(k))}${inten != null ? `, dolor ${inten}` : ''}${meds.has(k) ? ', medicación' : ''}${log?.period ? ', regla' : ''}${inten == null && log?.noPain ? ', sin dolor' : ''}`;
            return (
              <button key={k} className={cls} onClick={() => setSel(k)} aria-label={label} aria-pressed={k === sel}>
                {Number(k.slice(8))}
                <span className="marks">
                  {meds.has(k) && <i className="mark med" />}
                  {settings.trackPeriod && log?.period && <i className="mark period" />}
                </span>
              </button>
            );
          })}
        </div>
        <div className="legend">
          <span>
            <i className="i-1" /> Leve
          </span>
          <span>
            <i className="i-2" /> Moderado
          </span>
          <span>
            <i className="i-3" /> Fuerte
          </span>
          <span>
            <i className="i-4" /> Muy fuerte
          </span>
          <span>
            <i className="nopain" /> Sin dolor
          </span>
          <span>
            <i className="dot med" /> Medicación
          </span>
          {settings.trackPeriod && (
            <span>
              <i className="dot period" /> Regla
            </span>
          )}
        </div>
      </section>

      <section className="stack">
        <h2>{formatDateLong(parseDayKey(sel))}</h2>
        {selAttacks.map((a) => (
          <AttackItem key={a.id} a={a} />
        ))}
        {selAttacks.length === 0 && <p className="muted">{selLog?.noPain ? '✅ Apuntado como día sin dolor.' : 'Sin migraña este día.'}</p>}
        {selLog && (selLog.sleepHours != null || selLog.stress != null || selLog.period || selLog.notes) && (
          <div className="card small">
            {selLog.sleepHours != null && <span>😴 {selLog.sleepHours} h de sueño · </span>}
            {selLog.stress != null && <span>😣 estrés {selLog.stress}/5 · </span>}
            {selLog.period && <span>🩸 regla · </span>}
            {selLog.notes && <span>📝 {selLog.notes}</span>}
          </div>
        )}
        {sel <= today && (
          <div className="row">
            <Link className="btn block" to={`/dia/${sel}`}>
              <Icon name="bedtime" size={20} /> Registro del día
            </Link>
            <Link className="btn tonal block" to={`/nuevo?fecha=${sel}`}>
              <Icon name="add" size={20} /> Migraña
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

function ListView() {
  const { attacks } = useApp();
  if (!attacks.length) return <p className="muted">Todavía no hay episodios registrados.</p>;
  const groups: { month: string; items: Attack[] }[] = [];
  for (const a of attacks) {
    const m = formatMonth(new Date(a.startedAt));
    const g = groups[groups.length - 1];
    if (g && g.month === m) g.items.push(a);
    else groups.push({ month: m, items: [a] });
  }
  return (
    <div className="stack">
      {groups.map((g) => (
        <section key={g.month} className="stack" style={{ gap: 8 }}>
          <h3 className="month-title">
            {g.month} · {g.items.length} {g.items.length === 1 ? 'episodio' : 'episodios'}
          </h3>
          {g.items.map((a) => (
            <AttackItem key={a.id} a={a} />
          ))}
        </section>
      ))}
    </div>
  );
}
