import { useState } from 'react';
import { useApp } from '../lib/AppData';
import { UNKNOWN_TRIGGER } from '../lib/catalog';
import { formatDuration, formatMonth, formatMonthShort, WEEKDAYS } from '../lib/dates';
import {
  byDayPart,
  byWeekday,
  countValues,
  fmt1,
  lastDays,
  medStats,
  monthlyBuckets,
  preventiveComparisons,
  recordedDays,
  sleepInsight,
  summarize,
} from '../lib/stats';
import { ColumnChart, HBarList } from '../components/Charts';
import { HeadHeatmap } from '../components/HeadMap';
import { SectionTitle } from '../components/SectionTitle';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';

const PERIODS = [
  { days: 30, label: '30 días' },
  { days: 91, label: '3 meses' },
  { days: 182, label: '6 meses' },
  { days: 365, label: '1 año' },
];

export function StatsPage() {
  const { attacks, days, settings } = useApp();
  const [p, setP] = useState(91);
  const range = lastDays(p);
  const s = summarize(attacks, settings, range);
  const list = s.attacks;
  const unknownCount = list.filter((a) => a.triggers.includes(UNKNOWN_TRIGGER)).length;
  const monthly = monthlyBuckets(attacks, settings, 12);
  const meds = medStats(list);
  const sleep = sleepInsight(attacks, days, range);
  const toData = (rows: { label: string; count: number }[]) => rows.map((r) => ({ label: r.label, value: r.count }));
  const withWeather = list.filter((a) => a.weather?.pressureChange24h != null);
  const rec = recordedDays(attacks, days, range);
  const prevs = preventiveComparisons(attacks, settings);
  const bigDrops = withWeather.filter((a) => Math.abs(a.weather!.pressureChange24h!) >= 6).length;

  return (
    <div className="stack">
      <TopBar title="Análisis" />
      <div className="seg no-check period-seg" role="group" aria-label="Periodo">
        {PERIODS.map((x) => (
          <button key={x.days} aria-pressed={p === x.days} onClick={() => setP(x.days)}>
            {x.label}
          </button>
        ))}
      </div>

      {attacks.length === 0 && <p className="muted">Cuando registres algunos episodios, aquí verás patrones y tendencias.</p>}

      <div className="tiles">
        <div className="tile">
          <span className="tile-emoji tone-peach" aria-hidden>📋</span>
          <div className="label">Episodios</div>
          <div className="value">{s.count}</div>
          <div className="sub">migrañas: {s.migraineCount}</div>
        </div>
        <div className="tile">
          <span className="tile-emoji tone-rose" aria-hidden>🤕</span>
          <div className="label">Días con dolor</div>
          <div className="value">{s.headacheDays}</div>
          <div className="sub">{fmt1(s.headacheDaysPerMonth)} al mes</div>
        </div>
        <div className="tile">
          <span className="tile-emoji tone-lavender" aria-hidden>💊</span>
          <div className="label">Días con medicación</div>
          <div className="value">{s.medDays}</div>
          <div className="sub">{fmt1(s.medDaysPerMonth)} al mes</div>
        </div>
        <div className="tile">
          <span className="tile-emoji tone-butter" aria-hidden>🌡️</span>
          <div className="label">Intensidad media</div>
          <div className="value">{fmt1(s.avgIntensity)}</div>
          <div className="sub">de 10</div>
        </div>
        <div className="tile">
          <span className="tile-emoji tone-sky" aria-hidden>⏱️</span>
          <div className="label">Duración media</div>
          <div className="value" style={{ fontSize: '1.25rem' }}>
            {s.avgDuration != null ? formatDuration(s.avgDuration) : '—'}
          </div>
          <div className="sub">máx. {s.maxDuration != null ? formatDuration(s.maxDuration) : '—'}</div>
        </div>
        <div className="tile">
          <span className="tile-emoji tone-mint" aria-hidden>🛌</span>
          <div className="label">Días muy limitada</div>
          <div className="value">{s.disablingDays}</div>
          <div className="sub">cama o dejó actividades</div>
        </div>
      </div>

      {rec.total > 0 && (
        <p className="small muted center record-line">
          De {rec.total} {rec.total === 1 ? 'día' : 'días'}: <b>{rec.painDays}</b> con dolor · <b>{rec.noPain}</b> sin dolor ✅
          {rec.unrecorded > 0 && (
            <>
              {' '}
              · <b>{rec.unrecorded}</b> sin apuntar
            </>
          )}
        </p>
      )}

      {prevs.map((c) => (
        <section className="card stack" key={c.med.name}>
          <SectionTitle
            emoji="🛡️"
            tone="sky"
            title={`¿Funciona ${c.med.name}?`}
            subtitle={`Tratamiento preventivo · lo tomas desde hace ${c.daysOn} ${c.daysOn === 1 ? 'día' : 'días'}`}
          />
          {c.before != null && c.after != null ? (
            <>
              <div className="compare">
                <div>
                  <span className="label">Antes</span>
                  <span className="value">{fmt1(c.before)}</span>
                  <span className="sub">días con dolor/mes</span>
                </div>
                <span className="arrow" aria-hidden>
                  →
                </span>
                <div>
                  <span className="label">Ahora</span>
                  <span className="value">{fmt1(c.after)}</span>
                  <span className="sub">días con dolor/mes</span>
                </div>
              </div>
              <p className="small">
                {c.after < c.before
                  ? `👍 ${Math.round(((c.before - c.after) / (c.before || 1)) * 100)} % menos días con dolor.`
                  : c.after > c.before
                    ? 'Por ahora no hay menos días con dolor.'
                    : 'Por ahora, los mismos días con dolor.'}{' '}
                <span className="muted">Los preventivos suelen tardar 2–3 meses en hacer efecto; coméntalo con tu médico.</span>
              </p>
            </>
          ) : (
            <p className="small muted">
              {c.before == null
                ? 'Faltan registros de antes de empezar el tratamiento para poder comparar.'
                : 'Cuando lleves al menos 2 semanas tomándolo, aquí verás si tienes menos días con dolor.'}
            </p>
          )}
        </section>
      ))}

      {s.overuseWarning && (
        <div className="card warn small callout">
          <Icon name="warning" size={20} />
          <span>
            <b>Uso frecuente de medicación para el dolor.</b> {s.overuseWarning} Por encima de estos niveles durante más de
            3 meses puede aparecer cefalea por abuso de medicación. Coméntalo con tu médico.
          </span>
        </div>
      )}
      {s.chronicHint && (
        <div className="card warn small callout">
          <Icon name="warning" size={20} />
          <span>
            Media de {fmt1(s.headacheDaysPerMonth)} días con dolor al mes. 15 o más días al mes de forma mantenida es motivo
            para revisarlo con tu médico.
          </span>
        </div>
      )}

      <section className="card">
        <SectionTitle emoji="📅" tone="lavender" title="Días con dolor por mes" />
        <p className="small muted" style={{ marginBottom: 8 }}>
          Últimos 12 meses
        </p>
        <ColumnChart
          caption="Días con dolor por mes en los últimos 12 meses"
          unit="días"
          data={monthly.map((m) => ({ label: formatMonthShort(m.month), fullLabel: formatMonth(m.month), value: m.headacheDays }))}
        />
      </section>

      <section className="card">
        <SectionTitle emoji="🔍" tone="butter" title="Posibles desencadenantes" />
        <HBarList
          data={toData(countValues(list, 'triggers', 'trigger').filter((t) => t.id !== UNKNOWN_TRIGGER))}
          total={list.length}
          empty="Aún no has marcado desencadenantes."
        />
        {unknownCount > 0 && (
          <p className="small muted" style={{ marginTop: 12 }}>
            🤷‍♀️ En {unknownCount} {unknownCount === 1 ? 'episodio' : 'episodios'} no sabías qué pudo provocarlo.
          </p>
        )}
      </section>

      <section className="card">
        <SectionTitle emoji="💊" tone="lavender" title="Medicación: ¿funciona?" />
        {meds.length === 0 ? (
          <p className="muted small">Sin medicación registrada en este periodo.</p>
        ) : (
          <table className="data">
            <thead>
              <tr>
                <th>Medicamento</th>
                <th className="num">Tomas</th>
                <th className="num">Alivió bien</th>
              </tr>
            </thead>
            <tbody>
              {meds.map((m) => (
                <tr key={m.name}>
                  <td>{m.name}</td>
                  <td className="num">{m.times}</td>
                  <td className="num">{m.effectivePct == null ? '—' : `${m.effectivePct} % (${m.effective}/${m.rated})`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="small muted" style={{ marginTop: 8 }}>
          «Alivió bien» = alivió bastante o quitó el dolor, sobre las tomas en las que indicaste el efecto.
        </p>
      </section>

      <section className="card">
        <SectionTitle emoji="🤢" tone="mint" title="Síntomas" />
        <HBarList data={toData(countValues(list, 'symptoms', 'symptom'))} total={list.length} />
      </section>

      <section className="card">
        <SectionTitle emoji="🎯" tone="rose" title="Dónde duele" subtitle="Cuanto más rojo, más veces te ha dolido ahí" />
        <HeadHeatmap counts={new Map(countValues(list, 'locations', 'zone').map((r) => [r.id, r.count]))} />
        <details className="table-view">
          <summary>Ver como lista</summary>
          <HBarList data={toData(countValues(list, 'locations', 'zone'))} total={list.length} />
        </details>
      </section>

      <section className="card">
        <SectionTitle emoji="🌿" tone="mint" title="Qué ayuda" />
        <HBarList data={toData(countValues(list, 'reliefs', 'relief'))} total={list.length} />
      </section>

      <section className="card">
        <SectionTitle emoji="🕒" tone="sky" title="¿A qué hora empiezan?" />
        <HBarList data={byDayPart(list).map((d) => ({ label: d.label, value: d.count }))} total={list.length} />
      </section>

      <section className="card">
        <SectionTitle emoji="🗓️" tone="peach" title="Por día de la semana" />
        <ColumnChart
          caption="Episodios por día de la semana"
          unit="episodios"
          data={byWeekday(list).map((v, i) => ({ label: WEEKDAYS[i].slice(0, 3), fullLabel: WEEKDAYS[i], value: v }))}
        />
      </section>

      <section className="card stack">
        <SectionTitle emoji="🌙" tone="lavender" title="Sueño, ciclo y tiempo" />
        {sleep.attackDaysWithData > 0 ? (
          <p>
            😴 Antes de una migraña dormiste de media <b>{fmt1(sleep.avgSleepBeforeAttack)} h</b>
            {sleep.avgSleepOtherDays != null && (
              <>
                {' '}
                (el resto de días, <b>{fmt1(sleep.avgSleepOtherDays)} h</b>)
              </>
            )}
            . {sleep.shortSleepAttacks} de {sleep.attackDaysWithData} fueron tras dormir menos de 6 h.
          </p>
        ) : (
          <p className="muted small">😴 Si quieres ver si el sueño influye, apunta las horas dormidas en Historial (toca un día → «Registro del día»).</p>
        )}
        {withWeather.length > 0 ? (
          <p>
            🌦️ En <b>{bigDrops}</b> de {withWeather.length} episodios con datos del tiempo la presión atmosférica cambió 6 hPa o más
            en las 24 h previas.
          </p>
        ) : (
          settings.weatherEnabled && <p className="muted small">🌦️ Los datos del tiempo se añaden solos al registrar (si permites la ubicación).</p>
        )}
      </section>
    </div>
  );
}
