import { useState } from 'react';
import { useApp } from '../lib/AppData';
import { dayKey, formatDate, parseDayKey } from '../lib/dates';
import { fmt1, midasAB, midasNextDate, midasScore } from '../lib/stats';
import { Icon } from './Icon';
import { SectionTitle } from './SectionTitle';

/** Preguntas del cuestionario MIDAS (Stewart y Lipton), referidas a los últimos 3 meses. */
export const MIDAS_QUESTIONS = [
  { q: '¿Cuántos días faltaste al trabajo por el dolor de cabeza?', hint: '' },
  { q: '¿Cuántos días fuiste a trabajar pero rendiste la mitad o menos?', hint: 'Sin contar los días de la pregunta anterior.' },
  { q: '¿Cuántos días no pudiste hacer las tareas de casa?', hint: '' },
  { q: '¿Cuántos días hiciste la mitad o menos de las tareas de casa?', hint: 'Sin contar los días de la pregunta anterior.' },
  { q: '¿Cuántos días te perdiste planes familiares, sociales o de ocio?', hint: '' },
];

export function MidasCard() {
  const { settings, updateSettings, toast, attacks } = useApp();
  const history = settings.midas ?? [];
  const last = history[history.length - 1];
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>(() => MIDAS_QUESTIONS.map(() => null));

  const setAt = (i: number, v: number | null) => setAnswers((prev) => prev.map((x, j) => (j === i ? v : x)));
  const complete = answers.every((x) => x != null);

  const save = () => {
    const result = { date: dayKey(new Date()), answers: answers.map((x) => x ?? 0) };
    // Una respuesta por día: si se repite hoy, se sustituye.
    const rest = history.filter((h) => h.date !== result.date);
    updateSettings({ midas: [...rest, result].sort((x, y) => x.date.localeCompare(y.date)).slice(-10) });
    setOpen(false);
    setAnswers(MIDAS_QUESTIONS.map(() => null));
    toast('Cuestionario guardado ✓');
  };

  const lastScore = last ? midasScore(last.answers) : null;
  const lastAB = last ? midasAB(attacks, last.date) : null;
  const next = last ? midasNextDate(last.date) : null;
  const due = next ? next.getTime() <= Date.now() : false;
  const previous = history.slice(0, -1).reverse();

  return (
    <section className="card stack">
      <SectionTitle
        emoji="📋"
        tone="peach"
        title="Cuestionario MIDAS"
        subtitle="Opcional · 5 preguntas sobre cuánto te limita la migraña. Muchos neurólogos lo piden."
      />
      {lastScore && !open && (
        <div className="midas-result">
          <span className="value">{lastScore.score}</span>
          <span>
            <b>
              Grado {lastScore.grade}: {lastScore.label.toLowerCase()}
            </b>
            <br />
            <span className="small muted">Respondido el {formatDate(parseDayKey(last.date))} · saldrá en el informe</span>
          </span>
        </div>
      )}
      {lastAB && !open && (
        <p className="small muted" style={{ margin: 0 }}>
          Del diario, en esos 3 meses: <b>{lastAB.a}</b> {lastAB.a === 1 ? 'día' : 'días'} con dolor (pregunta A) · intensidad media{' '}
          <b>{fmt1(lastAB.b)}</b> de 10 (pregunta B).
        </p>
      )}
      {lastAB?.mostlyNight && !open && (
        <p className="small muted" style={{ margin: 0 }}>
          🌙 {lastAB.night} de {lastAB.episodes} migrañas empezaron de noche o de madrugada. El MIDAS no pregunta por el descanso, así que
          puede quedarse corto; el informe se lo indicará al médico.
        </p>
      )}
      {next && !open && (
        <p className={`small midas-next${due ? ' due' : ''}`}>
          {due
            ? '🔔 Ya han pasado 3 meses: es buen momento para volver a responderlo.'
            : `🗓️ Te recomendamos volver a responderlo a partir del ${formatDate(next)} (cada 3 meses o antes de ir al neurólogo).`}
        </p>
      )}
      {previous.length > 0 && !open && (
        <details className="small">
          <summary style={{ cursor: 'pointer' }}>Respuestas anteriores ({previous.length})</summary>
          <ul className="midas-history">
            {previous.map((h) => {
              const sc = midasScore(h.answers);
              return (
                <li key={h.date}>
                  {formatDate(parseDayKey(h.date))}: <b>{sc.score}</b> puntos · grado {sc.grade}
                </li>
              );
            })}
          </ul>
        </details>
      )}
      {!open ? (
        <button className="btn tonal block" onClick={() => setOpen(true)}>
          <Icon name={last ? 'edit' : 'add'} /> {last ? 'Volver a responder' : 'Responder (2 minutos)'}
        </button>
      ) : (
        <div className="stack">
          <p className="small">
            Piensa en los <b>últimos 3 meses</b>. Si no lo sabes exacto, pon un número aproximado.
          </p>
          <p className="small midas-next">
            🌙 <b>Si la migraña fue por la noche</b>, cuenta el día siguiente si por ella no pudiste trabajar, hacer las cosas de casa
            o tus planes, o los hiciste a medio gas.
          </p>
          {MIDAS_QUESTIONS.map((m, i) => (
            <label key={i} className="field midas-q">
              <span>
                <b>{i + 1}.</b> {m.q}
              </span>
              {m.hint && <span className="hint">{m.hint}</span>}
              <span className="row" style={{ gap: 8 }}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={92}
                  placeholder="Días"
                  value={answers[i] ?? ''}
                  onChange={(e) => {
                    const v = e.target.value === '' ? null : Math.max(0, Math.min(92, Math.round(Number(e.target.value))));
                    setAt(i, Number.isFinite(v as number) ? v : null);
                  }}
                  style={{ maxWidth: 120 }}
                />
                <span className="muted">días</span>
              </span>
            </label>
          ))}
          {complete && (
            <p className="small">
              Puntuación: <b>{midasScore(answers.map((x) => x ?? 0)).score}</b> ({midasScore(answers.map((x) => x ?? 0)).label.toLowerCase()})
            </p>
          )}
          <div className="row">
            <button className="btn block" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button className="btn primary block" disabled={!complete} onClick={save}>
              Guardar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
