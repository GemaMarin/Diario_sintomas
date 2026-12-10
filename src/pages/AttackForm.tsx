import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { emptyAttack, useApp } from '../lib/AppData';
import {
  ATTACK_KINDS,
  AURA_TYPES,
  DEFAULT_MEDS,
  IMPACTS,
  MED_EFFECTS,
  MED_KIND_LABEL,
  PAIN_TYPES,
  PLACES,
  RELIEFS,
  SYMPTOMS,
  TRIGGERS,
  UNKNOWN_TRIGGER,
  labelOf,
  type Option,
} from '../lib/catalog';
import { addDays, dayKey, formatDuration, fromLocalInput, minutesBetween, toLocalInput } from '../lib/dates';
import { fetchWeatherFor } from '../lib/weather';
import type { Attack, CustomMed, MedIntake } from '../lib/types';
import { ChipSelect } from '../components/ChipSelect';
import { HeadMap } from '../components/HeadMap';
import { IntensityPicker } from '../components/Intensity';
import { Icon } from '../components/Icon';
import { SectionTitle } from '../components/SectionTitle';
import { QUICK_STEPS, STEPS, stepIndex } from '../lib/steps';


export function AttackForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { attacks, settings, days, saveAttack, updateSettings, toast } = useApp();

  // El episodio puede llegar por la navegación (recién creado) antes de que la base de datos lo devuelva.
  const passed = (useLocation().state as { attack?: Attack } | null)?.attack;
  const stored = id ? attacks.find((x) => x.id === id) : undefined;
  const existing =
    passed && passed.id === id && (!stored || passed.updatedAt > stored.updatedAt) ? passed : stored;
  const [a, setA] = useState<Attack>(() => {
    if (existing) return existing;
    const now = new Date();
    // ?fecha=YYYY-MM-DD desde el calendario: ese día a mediodía.
    const f = params.get('fecha');
    const twoHoursAgo = new Date(now.getTime() - 2 * 3600_000);
    const noon = f ? new Date(`${f}T12:00`) : null;
    const start = noon && noon < twoHoursAgo ? noon : twoHoursAgo;
    const end = new Date(start.getTime() + 2 * 3600_000);
    return { ...emptyAttack(start), endedAt: (end > now ? now : end).toISOString() };
  });
  const [step, setStep] = useState(() => stepIndex(params.get('paso')));
  // Modo rápido: solo los 4 primeros pasos, salvo que se pida un paso de detalle o el episodio ya tenga detalles.
  const [expanded, setExpanded] = useState(
    () =>
      stepIndex(params.get('paso')) >= QUICK_STEPS ||
      Boolean(
        existing &&
          (existing.symptoms.length || existing.aura.length || existing.triggers.length || existing.reliefs.length || existing.impact || existing.notes),
      ),
  );
  const total = expanded ? STEPS.length : QUICK_STEPS;
  const shownSteps = STEPS.slice(0, total);
  const savedOnce = useRef(Boolean(existing));
  const latest = useRef(a);
  latest.current = a;
  const weatherFor = useRef<string | null>(a.weather ? a.startedAt : null);
  const topRef = useRef<HTMLDivElement>(null);

  const set = (patch: Partial<Attack>) => setA((prev) => ({ ...prev, ...patch }));

  const persist = (next = latest.current): Attack => {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    saveAttack(stamped);
    savedOnce.current = true;
    return stamped;
  };

  // Tiempo atmosférico automático (si está activado y el inicio cambia).
  useEffect(() => {
    if (!settings.weatherEnabled || weatherFor.current === a.startedAt) return;
    const start = a.startedAt;
    const t = window.setTimeout(async () => {
      const w = await fetchWeatherFor(start);
      weatherFor.current = start;
      if (w && latest.current.startedAt === start) {
        const next = { ...latest.current, weather: w };
        setA(next);
        if (savedOnce.current) saveAttack(next);
      }
    }, 1200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.startedAt, settings.weatherEnabled]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    // Mantener visible el paso actual en la fila de pasos (se desplaza en horizontal).
    document.querySelector('.steps-dots [aria-current="step"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [step]);

  const endError =
    a.endedAt && new Date(a.endedAt) < new Date(a.startedAt) ? 'El final no puede ser antes del inicio.' : null;
  const startFuture = new Date(a.startedAt).getTime() > Date.now() + 5 * 60_000 ? 'El inicio está en el futuro.' : null;
  const blocked = Boolean(endError || startFuture);

  const go = (n: number) => {
    if (blocked) return;
    persist();
    setStep(n);
  };

  const finish = () => {
    if (blocked) {
      setStep(0);
      return;
    }
    const saved = persist();
    toast('Guardado ✓');
    nav(`/episodio/${a.id}`, { replace: true, state: { attack: saved } });
  };

  const hidden = new Set(settings.hidden);
  const visible = (list: Option[], key: string) => list.filter((o) => !hidden.has(`${key}:${o.id}`));

  if (id && !existing && !savedOnce.current) {
    return (
      <div className="stack" style={{ paddingTop: 40 }}>
        <p>No se encontró este episodio.</p>
        <button className="btn" onClick={() => nav('/')}>
          Volver al inicio
        </button>
      </div>
    );
  }

  return (
    <div className="stack" ref={topRef} style={{ paddingBottom: 90 }}>
      <header className="topbar" style={{ paddingBottom: 0 }}>
        <button className="icon-btn back" aria-label="Guardar y salir" onClick={finish}>
          <Icon name="close" />
        </button>
        <div style={{ flex: 1 }}>
          <div className="step-title">
            Paso {step + 1} de {total}
          </div>
          <h1 style={{ fontSize: '1.375rem', lineHeight: '1.75rem' }}>{existing || savedOnce.current ? 'Episodio' : 'Nueva migraña'}</h1>
        </div>
        <button className="btn ghost" onClick={finish}>
          Guardar
        </button>
      </header>
      <div className="progress" aria-hidden>
        <div style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
      <nav className="steps-dots" aria-label="Pasos">
        {shownSteps.map((s, i) => (
          <button key={s.key} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
            {i + 1}. {s.label}
          </button>
        ))}
      </nav>

      {step === 0 && <StepWhen a={a} set={set} endError={endError ?? startFuture} />}

      {step === 1 && (
        <section className="card stack">
          <SectionTitle emoji="🌡️" tone="peach" title="¿Cuánto te duele (o dolió) como máximo?" />
          <IntensityPicker value={a.intensity} onChange={(n) => set({ intensity: n })} />
        </section>
      )}

      {step === 2 && (
        <>
          <section className="card stack">
            <SectionTitle emoji="🎯" tone="rose" title="¿Dónde duele?" />
            <HeadMap value={a.locations} onChange={(v) => set({ locations: v })} />
            {a.locations.length > 0 && (
              <p className="small">
                <b>Marcado:</b> {a.locations.map((z) => labelOf('zone', z)).join(', ')}
              </p>
            )}
          </section>
          <section className="card stack">
            <SectionTitle emoji="⚡" tone="butter" title="¿Cómo es el dolor?" />
            <ChipSelect options={PAIN_TYPES} value={a.painTypes} onChange={(v) => set({ painTypes: v })} />
          </section>
        </>
      )}

      {step === 4 && (
        <>
          <section className="card stack">
            <SectionTitle emoji="🤢" tone="mint" title="¿Qué otros síntomas tienes?" />
            <ChipSelect
              options={visible(SYMPTOMS, 'symptom')}
              value={a.symptoms}
              onChange={(v) => set({ symptoms: v })}
              custom={settings.customSymptoms}
              onAddCustom={(t) =>
                !settings.customSymptoms.includes(t) && updateSettings({ customSymptoms: [...settings.customSymptoms, t] })
              }
            />
          </section>
          <section className="card stack">
            <SectionTitle emoji="✨" tone="sky" title="¿Hubo aura?" />
            <p className="small muted">Síntomas que a veces aparecen antes o durante el dolor (suelen durar 5–60 min).</p>
            <ChipSelect options={AURA_TYPES} value={a.aura} onChange={(v) => set({ aura: v })} />
          </section>
        </>
      )}

      {step === 5 && <StepTriggers a={a} set={set} days={days} visible={visible} />}

      {step === 3 && (
        <>
          <StepMeds a={a} set={set} />
          {!expanded && (
            <section className="card more-details stack">
              <SectionTitle
                emoji="✍️"
                tone="mint"
                title="¿Quieres añadir más detalles?"
                subtitle="Síntomas, qué pudo provocarlo, qué te alivió y notas. Puedes hacerlo ahora o más tarde."
              />
              <button
                className="btn tonal block"
                onClick={() => {
                  setExpanded(true);
                  go(4);
                }}
              >
                <Icon name="add" /> Añadir más detalles
              </button>
            </section>
          )}
        </>
      )}

      {step === 6 && (
        <>
          <section className="card stack">
            <SectionTitle emoji="🌿" tone="mint" title="¿Qué te ayudó a aliviarlo?" />
            <ChipSelect
              options={visible(RELIEFS, 'relief')}
              value={a.reliefs}
              onChange={(v) => set({ reliefs: v })}
              custom={settings.customReliefs}
              onAddCustom={(t) =>
                !settings.customReliefs.includes(t) && updateSettings({ customReliefs: [...settings.customReliefs, t] })
              }
            />
          </section>
          <section className="card stack">
            <SectionTitle emoji="🏠" tone="peach" title="¿Cuánto te afectó en el día?" />
            <div className="chips">
              {IMPACTS.map((i) => (
                <button
                  key={i.id}
                  className="chip"
                  aria-pressed={a.impact === i.id}
                  onClick={() => set({ impact: a.impact === i.id ? null : i.id })}
                >
                  <span aria-hidden>{i.icon}</span> {i.label}
                </button>
              ))}
            </div>
            <label className="switch">
              <input type="checkbox" checked={a.missedActivity} onChange={(e) => set({ missedActivity: e.target.checked })} />
              Tuve que dejar de hacer algo (trabajo, casa, planes…)
            </label>
          </section>
        </>
      )}

      {step === 7 && (
        <>
          <section className="card stack">
            <SectionTitle emoji="📝" tone="butter" title="Notas" />
            <textarea
              value={a.notes}
              placeholder="Cualquier detalle que quieras contar al médico: qué estabas haciendo, comidas, cómo te encontrabas…"
              onChange={(e) => set({ notes: e.target.value })}
            />
          </section>
          {a.weather && (
            <section className="card soft small">
              Tiempo al empezar: {a.weather.temperature ?? '—'} °C · humedad {a.weather.humidity ?? '—'} % · presión{' '}
              {a.weather.pressure ?? '—'} hPa
              {a.weather.pressureChange24h != null &&
                ` (${a.weather.pressureChange24h > 0 ? '+' : ''}${a.weather.pressureChange24h} hPa en 24 h)`}
            </section>
          )}
          <button className="btn primary big block" onClick={finish}>
            <Icon name="check" /> Guardar
          </button>
        </>
      )}

      <div className="wizard-nav">
        <div className="inner">
          <button className="btn" onClick={() => (step === 0 ? (savedOnce.current ? finish() : nav(-1)) : go(step - 1))}>
            {step === 0 ? (
              savedOnce.current ? (
                'Guardar'
              ) : (
                'Cancelar'
              )
            ) : (
              <>
                <Icon name="chevronLeft" /> Atrás
              </>
            )}
          </button>
          {step < total - 1 ? (
            <button className="btn primary" onClick={() => go(step + 1)} disabled={blocked}>
              Siguiente <Icon name="chevronRight" />
            </button>
          ) : (
            <button className="btn primary" onClick={finish}>
              Guardar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

type SetFn = (patch: Partial<Attack>) => void;

function StepWhen({ a, set, endError }: { a: Attack; set: SetFn; endError: string | null }) {
  const ongoing = a.endedAt == null;
  return (
    <>
      <section className="card stack">
        <SectionTitle emoji="🤕" tone="lavender" title="¿Qué tipo de dolor es?" />
        <div className="seg" role="group">
          {ATTACK_KINDS.map((k) => (
            <button key={k.id} aria-pressed={a.kind === k.id} onClick={() => set({ kind: k.id })}>
              {k.label}
            </button>
          ))}
        </div>
        <p className="small muted">{ATTACK_KINDS.find((k) => k.id === a.kind)?.hint}</p>
      </section>
      <section className="card stack">
        <SectionTitle emoji="⏰" tone="sky" title="¿Cuándo empezó?" />
        <label className="field">
          <span className="hint">Fecha y hora de inicio</span>
          <input
            type="datetime-local"
            value={toLocalInput(a.startedAt)}
            max={toLocalInput(new Date())}
            onChange={(e) => e.target.value && set({ startedAt: fromLocalInput(e.target.value) })}
          />
        </label>
        <div className="seg" role="group" aria-label="¿Sigue el dolor?">
          <button aria-pressed={ongoing} onClick={() => set({ endedAt: null })}>
            Todavía me duele
          </button>
          <button
            aria-pressed={!ongoing}
            onClick={() => set({ endedAt: a.endedAt ?? new Date().toISOString() })}
          >
            Ya terminó
          </button>
        </div>
        {!ongoing && (
          <label className="field">
            ¿Cuándo terminó?
            <input
              type="datetime-local"
              value={toLocalInput(a.endedAt!)}
              min={toLocalInput(a.startedAt)}
              onChange={(e) => e.target.value && set({ endedAt: fromLocalInput(e.target.value) })}
            />
          </label>
        )}
        {!ongoing && !endError && (
          <p className="small muted">Duración: {formatDuration(minutesBetween(a.startedAt, a.endedAt!))}</p>
        )}
        {endError && (
          <p className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>
            {endError}
          </p>
        )}
      </section>
      <section className="card stack">
        <SectionTitle emoji="📍" tone="sky" title="¿Dónde estabas?" />
        <ChipSelect options={PLACES} single value={a.place ? [a.place] : []} onChange={(v) => set({ place: v[0] })} />
      </section>
    </>
  );
}

function StepTriggers({
  a,
  set,
  days,
  visible,
}: {
  a: Attack;
  set: SetFn;
  days: Map<string, import('../lib/types').DayLog>;
  visible: (l: Option[], k: string) => Option[];
}) {
  const { settings, updateSettings } = useApp();
  const k = dayKey(a.startedAt);
  const today = days.get(k);
  const yesterday = days.get(dayKey(addDays(new Date(a.startedAt), -1)));
  const suggestions: { id: string; why: string }[] = [];
  if (today?.sleepHours != null && today.sleepHours < 6) suggestions.push({ id: 'sleep_less', why: `dormiste ${today.sleepHours} h` });
  if (today?.sleepHours != null && today.sleepHours >= 10) suggestions.push({ id: 'sleep_more', why: `dormiste ${today.sleepHours} h` });
  if (today?.period) suggestions.push({ id: 'period', why: 'tenías la regla' });
  if (today?.stress != null && today.stress >= 4) suggestions.push({ id: 'stress', why: 'apuntaste estrés alto' });
  if (today?.skippedMeal) suggestions.push({ id: 'skipped_meal', why: 'te saltaste una comida' });
  if (today?.alcohol || yesterday?.alcohol) suggestions.push({ id: 'alcohol', why: 'apuntaste alcohol' });
  if (today?.water != null && today.water <= 3) suggestions.push({ id: 'dehydration', why: `bebiste ${today.water} vasos de agua` });
  const dp = a.weather?.pressureChange24h;
  if (dp != null && Math.abs(dp) >= 6) suggestions.push({ id: 'weather', why: `la presión cambió ${dp > 0 ? '+' : ''}${dp} hPa en 24 h` });
  const pending = suggestions.filter((s) => !a.triggers.includes(s.id));
  const unknown = a.triggers.includes(UNKNOWN_TRIGGER);

  return (
    <section className="card stack">
      <SectionTitle emoji="🔍" tone="butter" title="¿Qué pudo provocarlo?" />
      <p className="small muted">Marca todo lo que creas que ha podido influir. No hace falta estar segura.</p>
      {pending.length > 0 && (
        <div className="card soft stack" style={{ padding: 12 }}>
          <b className="small">Según tu registro diario:</b>
          {pending.map((s) => (
            <button
              key={s.id}
              className="chip suggest"
              onClick={() => set({ triggers: [...a.triggers.filter((t) => t !== UNKNOWN_TRIGGER), s.id] })}
              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
            >
              <Icon name="add" size={18} /> {labelOf('trigger', s.id)} <span className="small" style={{ fontWeight: 400 }}>({s.why})</span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={`unknown-btn${unknown ? ' on' : ''}`}
        aria-pressed={unknown}
        onClick={() => set({ triggers: unknown ? [] : [UNKNOWN_TRIGGER] })}
      >
        <span className="bubble butter" aria-hidden="true">🤷‍♀️</span>
        <span>
          <b>No lo sé</b>
          <span className="small muted">No se me ocurre qué pudo ser</span>
        </span>
        {unknown && <Icon name="checkCircle" size={24} />}
      </button>
      <ChipSelect
        options={visible(TRIGGERS, 'trigger').filter((o) => o.id !== UNKNOWN_TRIGGER)}
        value={a.triggers.filter((t) => t !== UNKNOWN_TRIGGER)}
        onChange={(v) => set({ triggers: v })}
        custom={settings.customTriggers}
        onAddCustom={(t) =>
          !settings.customTriggers.includes(t) && updateSettings({ customTriggers: [...settings.customTriggers, t] })
        }
      />
    </section>
  );
}

function StepMeds({ a, set }: { a: Attack; set: SetFn }) {
  const { settings, attacks, updateSettings } = useApp();
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<CustomMed['kind']>('analgesic');

  // Los medicamentos de la usuaria primero, luego por uso, luego el resto.
  const meds = useMemo(() => {
    const usage = new Map<string, number>();
    for (const x of attacks) for (const m of x.meds) usage.set(m.name, (usage.get(m.name) ?? 0) + 1);
    const hidden = new Set(settings.hidden);
    const list: CustomMed[] = [];
    for (const m of [...settings.meds, ...DEFAULT_MEDS])
      if (!list.some((l) => l.name.toLowerCase() === m.name.toLowerCase()) && !hidden.has(`med:${m.name}`)) list.push(m);
    const mine = new Set(settings.meds.map((m) => m.name));
    return list.sort(
      (x, y) =>
        Number(mine.has(y.name)) - Number(mine.has(x.name)) || (usage.get(y.name) ?? 0) - (usage.get(x.name) ?? 0),
    );
  }, [attacks, settings.meds, settings.hidden]);

  const defaultTime = () => (a.endedAt == null ? new Date().toISOString() : a.startedAt);

  const addMed = (m: CustomMed) => set({ meds: [...a.meds, { name: m.name, dose: m.dose, takenAt: defaultTime(), effect: 'unknown' }] });

  const update = (i: number, patch: Partial<MedIntake>) => set({ meds: a.meds.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  const addCustom = () => {
    const name = newName.trim();
    if (!name) return;
    const m: CustomMed = { name, kind: newKind };
    if (!settings.meds.some((x) => x.name.toLowerCase() === name.toLowerCase())) updateSettings({ meds: [...settings.meds, m] });
    addMed(m);
    setNewName('');
    setAdding(false);
  };

  return (
    <>
      {a.meds.length > 0 && (
        <section className="card stack">
          <SectionTitle emoji="💊" tone="lavender" title="Medicación tomada" />
          {a.meds.map((m, i) => (
            <div className="med-row" key={i}>
              <div className="med-head">
                <span className="med-icon">
                  <Icon name="medication" size={22} />
                </span>
                <span style={{ flex: 1 }}>{m.name}</span>
                <button className="icon-btn" aria-label={`Quitar ${m.name}`} onClick={() => set({ meds: a.meds.filter((_, j) => j !== i) })}>
                  <Icon name="del" />
                </button>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                <label className="field">
                  <span className="hint">Dosis</span>
                  <input type="text" value={m.dose ?? ''} placeholder="p. ej. 1 g" onChange={(e) => update(i, { dose: e.target.value })} />
                </label>
                <label className="field">
                  <span className="hint">Hora de la toma</span>
                  <input
                    type="datetime-local"
                    value={toLocalInput(m.takenAt)}
                    onChange={(e) => e.target.value && update(i, { takenAt: fromLocalInput(e.target.value) })}
                  />
                </label>
              </div>
              <div className="stack" style={{ gap: 6 }}>
                <span className="small muted">¿Te hizo efecto?</span>
                <div className="chips">
                  {MED_EFFECTS.map((e) => (
                    <button key={e.id} className="chip" aria-pressed={m.effect === e.id} onClick={() => update(i, { effect: e.id })}>
                      {e.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}
      <section className="card stack">
        <SectionTitle emoji={a.meds.length ? '➕' : '💊'} tone="lavender" title={a.meds.length ? 'Añadir otra' : '¿Has tomado algo?'} />
        <p className="small muted">Toca el medicamento para añadirlo. Puedes añadir el mismo varias veces si repetiste la toma.</p>
        <div className="chips">
          {meds.map((m) => (
            <button key={m.name} className="chip" onClick={() => addMed(m)}>
              <Icon name="add" size={18} /> {m.name}
            </button>
          ))}
          {!adding && (
            <button className="chip add" onClick={() => setAdding(true)}>
              <Icon name="add" size={18} /> Otro medicamento…
            </button>
          )}
        </div>
        {adding && (
          <div className="stack">
            <input type="text" autoFocus value={newName} placeholder="Nombre del medicamento" onChange={(e) => setNewName(e.target.value)} />
            <select value={newKind} onChange={(e) => setNewKind(e.target.value as CustomMed['kind'])}>
              {Object.entries(MED_KIND_LABEL).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
            <div className="row">
              <button className="btn" onClick={() => setAdding(false)}>
                Cancelar
              </button>
              <button className="btn primary" onClick={addCustom}>
                Añadir
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
