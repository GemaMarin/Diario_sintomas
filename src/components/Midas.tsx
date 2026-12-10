import { useState } from 'react';
import { useApp } from '../lib/AppData';
import { dayKey, formatDate, parseDayKey } from '../lib/dates';
import { midasScore } from '../lib/stats';
import { Icon } from './Icon';
import { SectionTitle } from './SectionTitle';

/** Preguntas del cuestionario MIDAS (Stewart y Lipton), referidas a los últimos 3 meses. */
export const MIDAS_QUESTIONS = [
  { q: '¿Cuántos días faltaste al trabajo o a clase por el dolor de cabeza?', hint: 'Si no trabajas ni estudias, pon 0.' },
  { q: '¿Cuántos días rendiste la mitad o menos en el trabajo o en clase?', hint: 'Sin contar los días de la pregunta anterior.' },
  { q: '¿Cuántos días no pudiste hacer las tareas de casa?', hint: '' },
  { q: '¿Cuántos días hiciste la mitad o menos de las tareas de casa?', hint: 'Sin contar los días de la pregunta anterior.' },
  { q: '¿Cuántos días te perdiste planes familiares, sociales o de ocio?', hint: '' },
];

export function MidasCard() {
  const { settings, updateSettings, toast } = useApp();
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
    updateSettings({ midas: [...rest, result].slice(-10) });
    setOpen(false);
    setAnswers(MIDAS_QUESTIONS.map(() => null));
    toast('Cuestionario guardado ✓');
  };

  const lastScore = last ? midasScore(last.answers) : null;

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
      {!open ? (
        <button className="btn tonal block" onClick={() => setOpen(true)}>
          <Icon name={last ? 'edit' : 'add'} /> {last ? 'Volver a responder' : 'Responder (2 minutos)'}
        </button>
      ) : (
        <div className="stack">
          <p className="small">
            Piensa en los <b>últimos 3 meses</b>. Si no lo sabes exacto, pon un número aproximado.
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
