import { useState } from 'react';

export interface Datum {
  label: string;
  fullLabel?: string;
  value: number;
}

function niceMax(v: number): { top: number; step: number } {
  if (v <= 4) return { top: 4, step: 1 };
  if (v <= 10) return { top: Math.ceil(v / 2) * 2, step: 2 };
  if (v <= 20) return { top: Math.ceil(v / 5) * 5, step: 5 };
  return { top: Math.ceil(v / 10) * 10, step: 10 };
}

/** Columnas de una sola serie (sin leyenda; el título dice qué se muestra). */
export function ColumnChart({ data, unit, caption }: { data: Datum[]; unit: string; caption: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 340;
  const H = 170;
  const padL = 26;
  const padB = 22;
  const padT = 14;
  const plotH = H - padB - padT;
  const { top, step } = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const slot = (W - padL) / data.length;
  const bw = Math.min(24, slot * 0.62);
  const yOf = (v: number) => padT + plotH - (v / top) * plotH;
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  const maxIdx = data.reduce((m, d, i) => (d.value > data[m].value ? i : m), 0);
  const showEvery = data.length > 8 ? 2 : 1;

  return (
    <figure className="chart" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={caption}>
        <g className="axis">
          {ticks.map((t) => (
            <g key={t}>
              <line className="gridline" x1={padL} x2={W} y1={yOf(t)} y2={yOf(t)} />
              <text x={padL - 6} y={yOf(t) + 4} textAnchor="end">
                {t}
              </text>
            </g>
          ))}
        </g>
        {data.map((d, i) => {
          const x = padL + i * slot + (slot - bw) / 2;
          const y = yOf(d.value);
          const h = padT + plotH - y;
          const r = Math.min(4, h);
          // Extremo de datos redondeado (4 px), base recta.
          const path =
            h > 0
              ? `M${x},${padT + plotH} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + bw - r},${y} Q${x + bw},${y} ${x + bw},${y + r} L${x + bw},${padT + plotH} Z`
              : '';
          const showLabel = i === data.length - 1 || (i === maxIdx && d.value > 0) || hover === i;
          return (
            <g key={i}>
              <rect
                className="hit"
                x={padL + i * slot}
                y={padT}
                width={slot}
                height={plotH + padB}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setHover(hover === i ? null : i)}
              />
              {path && <path className={`bar${hover === i ? ' hover' : ''}`} d={path} pointerEvents="none" />}
              {showLabel && (
                <text className="val" x={x + bw / 2} y={y - 4} textAnchor="middle" pointerEvents="none">
                  {d.value}
                </text>
              )}
              {i % showEvery === (data.length - 1) % showEvery && (
                <text className="lbl" x={x + bw / 2} y={H - 6} textAnchor="middle" pointerEvents="none">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hover != null && (
        <div className="tooltip" style={{ left: `${((padL + hover * slot + slot / 2) / W) * 100}%`, top: `${(yOf(data[hover].value) / H) * 100}%` }}>
          {data[hover].fullLabel ?? data[hover].label}: <b>{data[hover].value}</b> {unit}
        </div>
      )}
      <details className="table-view">
        <summary>Ver como tabla</summary>
        <table className="data">
          <thead>
            <tr>
              <th>Periodo</th>
              <th className="num">{unit}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <td>{d.fullLabel ?? d.label}</td>
                <td className="num">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Barras horizontales (ranking). Valor al final de cada barra, + porcentaje sobre el total. */
export function HBarList({ data, total, max = 8, empty = 'Sin datos todavía' }: { data: Datum[]; total?: number; max?: number; empty?: string }) {
  const [all, setAll] = useState(false);
  if (!data.length) return <p className="muted small">{empty}</p>;
  const shown = all ? data : data.slice(0, max);
  const top = Math.max(...data.map((d) => d.value));
  return (
    <div className="hbars">
      {shown.map((d) => (
        <div className="hbar" key={d.label} title={`${d.label}: ${d.value}`}>
          <span className="name">{d.label}</span>
          <div className="track">
            <div className="fill" style={{ width: `${(d.value / top) * 100}%` }} />
          </div>
          <span className="n">
            {d.value}
            {total ? <span className="muted small"> · {Math.round((d.value / total) * 100)}%</span> : null}
          </span>
        </div>
      ))}
      {data.length > max && (
        <button className="btn ghost" onClick={() => setAll(!all)}>
          {all ? 'Ver menos' : `Ver todos (${data.length})`}
        </button>
      )}
    </div>
  );
}
