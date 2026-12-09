import { useId, useState } from 'react';
import { HEAD_ZONES } from '../lib/catalog';

type View = 'front' | 'back';

/** Geometría de cada zona sobre el dibujo (viewBox 200×240). Derecha/izquierda de la paciente. */
const GEO: Record<string, { view: View; cx: number; cy: number; rx: number; ry: number }> = {
  forehead_r: { view: 'front', cx: 80, cy: 68, rx: 17, ry: 12 },
  forehead_l: { view: 'front', cx: 120, cy: 68, rx: 17, ry: 12 },
  temple_r: { view: 'front', cx: 55, cy: 98, rx: 9, ry: 15 },
  temple_l: { view: 'front', cx: 145, cy: 98, rx: 9, ry: 15 },
  eye_r: { view: 'front', cx: 80, cy: 104, rx: 14, ry: 9 },
  eye_l: { view: 'front', cx: 120, cy: 104, rx: 14, ry: 9 },
  sinus: { view: 'front', cx: 100, cy: 126, rx: 9, ry: 10 },
  jaw_r: { view: 'front', cx: 70, cy: 148, rx: 12, ry: 12 },
  jaw_l: { view: 'front', cx: 130, cy: 148, rx: 12, ry: 12 },
  top: { view: 'back', cx: 100, cy: 52, rx: 26, ry: 13 },
  side_l: { view: 'back', cx: 53, cy: 102, rx: 9, ry: 19 },
  side_r: { view: 'back', cx: 147, cy: 102, rx: 9, ry: 19 },
  back_l: { view: 'back', cx: 80, cy: 100, rx: 15, ry: 17 },
  back_r: { view: 'back', cx: 120, cy: 100, rx: 15, ry: 17 },
  nape: { view: 'back', cx: 100, cy: 146, rx: 24, ry: 11 },
  neck: { view: 'back', cx: 100, cy: 184, rx: 17, ry: 10 },
};

const zonesOf = (v: View) => HEAD_ZONES.filter((z) => GEO[z.id]?.view === v);

interface FigureProps {
  view: View;
  /** zonas marcadas (modo edición o lectura) */
  selected?: string[];
  /** 0–1 por zona para el mapa de calor */
  heat?: Map<string, number>;
  /** etiquetas numéricas por zona (mapa de calor) */
  counts?: Map<string, number>;
  onToggle?: (id: string) => void;
  /** mostrar las zonas no marcadas como invitación a tocar */
  showHints?: boolean;
  title: string;
}

/** Ilustración de la cabeza (de frente o de espaldas) con las zonas de dolor. */
export function HeadFigure({ view, selected = [], heat, counts, onToggle, showHints, title }: FigureProps) {
  const uid = useId().replace(/:/g, '');
  const skin = `skin-${uid}`;
  const hair = `hair-${uid}`;
  const glow = `glow-${uid}`;
  const interactive = Boolean(onToggle);

  return (
    <svg viewBox="0 0 200 240" className="head-figure" role={interactive ? 'group' : 'img'} aria-label={title}>
      <defs>
        <radialGradient id={skin} cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor="#fde7d6" />
          <stop offset="1" stopColor="#f3c9ad" />
        </radialGradient>
        <linearGradient id={hair} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a5a3b" />
          <stop offset="1" stopColor="#5e3a24" />
        </linearGradient>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ff4d4f" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#e0383a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#e0383a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Hombros y cuello */}
      <path d="M22 240 C26 208 52 196 80 192 L120 192 C148 196 174 208 178 240 Z" fill="var(--figure-shirt)" />
      <path d="M84 160 L84 196 Q100 206 116 196 L116 160 Z" fill={`url(#${skin})`} />
      <path d="M84 186 Q100 194 116 186" fill="none" stroke="#e2ad8e" strokeWidth="1.5" />

      {view === 'front' ? (
        <>
          {/* Melena por detrás */}
          <path d="M44 98 C38 52 64 26 100 26 C136 26 162 52 156 98 C160 130 158 168 146 186 L54 186 C42 168 40 130 44 98 Z" fill={`url(#${hair})`} />
          {/* Orejas */}
          <ellipse cx="48" cy="108" rx="7" ry="11" fill="#f3c9ad" />
          <ellipse cx="152" cy="108" rx="7" ry="11" fill="#f3c9ad" />
          {/* Cara */}
          <path d="M100 40 C132 40 150 64 150 100 C150 140 128 172 100 172 C72 172 50 140 50 100 C50 64 68 40 100 40 Z" fill={`url(#${skin})`} />
          {/* Flequillo */}
          <path d="M50 92 C50 58 70 34 104 34 C130 34 148 52 151 80 C138 62 118 56 98 60 C80 63 64 72 50 92 Z" fill={`url(#${hair})`} />
          {/* Rasgos */}
          <g fill="none" stroke="#7a4e36" strokeWidth="2.2" strokeLinecap="round">
            <path d="M68 92 Q80 87 92 91" />
            <path d="M108 91 Q120 87 132 92" />
            <path d="M71 106 Q80 111 89 106" />
            <path d="M111 106 Q120 111 129 106" />
            <path d="M100 112 Q97 124 101 128" strokeWidth="1.6" opacity="0.6" />
            <path d="M89 145 Q100 151 111 145" stroke="#c0605a" strokeWidth="2.6" />
          </g>
          <ellipse cx="70" cy="128" rx="9" ry="5" fill="#f4a3a0" opacity="0.45" />
          <ellipse cx="130" cy="128" rx="9" ry="5" fill="#f4a3a0" opacity="0.45" />
        </>
      ) : (
        <>
          {/* Cabeza de espaldas: todo pelo, con un moño */}
          <ellipse cx="48" cy="108" rx="7" ry="11" fill="#f3c9ad" />
          <ellipse cx="152" cy="108" rx="7" ry="11" fill="#f3c9ad" />
          <path d="M100 38 C134 38 152 64 152 100 C152 134 136 160 116 168 L84 168 C64 160 48 134 48 100 C48 64 66 38 100 38 Z" fill={`url(#${hair})`} />
          <circle cx="100" cy="30" r="16" fill="#6b4329" />
          <g fill="none" stroke="#a7744f" strokeWidth="1.6" strokeLinecap="round" opacity="0.7">
            <path d="M100 46 C92 80 90 120 96 160" />
            <path d="M80 50 C70 80 68 120 78 156" />
            <path d="M120 50 C130 80 132 120 122 156" />
          </g>
        </>
      )}

      {/* Mapa de calor */}
      {heat &&
        zonesOf(view).map((z) => {
          const g = GEO[z.id];
          const h = heat.get(z.id) ?? 0;
          if (!h) return null;
          return (
            <g key={z.id}>
              <ellipse cx={g.cx} cy={g.cy} rx={g.rx * 1.35} ry={g.ry * 1.35} fill={`url(#${glow})`} opacity={0.25 + 0.75 * h} />
              {counts?.get(z.id) != null && (
                <text x={g.cx} y={g.cy + 4} textAnchor="middle" className="heat-label">
                  {counts.get(z.id)}
                </text>
              )}
            </g>
          );
        })}

      {/* Zonas */}
      {!heat &&
        zonesOf(view).map((z) => {
          const g = GEO[z.id];
          const on = selected.includes(z.id);
          if (!on && !showHints) return null;
          return (
            <g
              key={z.id}
              className={`zone${on ? ' on' : ''}`}
              role={interactive ? 'checkbox' : undefined}
              aria-checked={interactive ? on : undefined}
              aria-label={interactive ? z.label : undefined}
              tabIndex={interactive ? 0 : undefined}
              onClick={() => onToggle?.(z.id)}
              onKeyDown={(e) => interactive && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle?.(z.id))}
            >
              <title>{z.label}</title>
              {/* Área táctil más grande que el dibujo */}
              <ellipse cx={g.cx} cy={g.cy} rx={g.rx + 4} ry={g.ry + 4} fill="transparent" />
              {on ? (
                <>
                  <ellipse className="pulse" cx={g.cx} cy={g.cy} rx={g.rx * 1.45} ry={g.ry * 1.45} fill={`url(#${glow})`} />
                  <ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} fill={`url(#${glow})`} />
                </>
              ) : (
                <ellipse className="hint" cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} />
              )}
            </g>
          );
        })}
    </svg>
  );
}

interface Props {
  value: string[];
  onChange: (v: string[]) => void;
}

/** Selector de zonas de dolor: dibujo grande con botón para girar la cabeza. */
export function HeadMap({ value, onChange }: Props) {
  const [view, setView] = useState<View>(() =>
    value.length && value.every((id) => GEO[id]?.view === 'back') ? 'back' : 'front',
  );
  const [last, setLast] = useState<string | null>(null);
  const toggle = (id: string) => {
    const on = value.includes(id);
    onChange(on ? value.filter((x) => x !== id) : [...value, id]);
    setLast(on ? null : id);
  };
  const countIn = (v: View) => value.filter((id) => GEO[id]?.view === v).length;
  const lastLabel = last ? HEAD_ZONES.find((z) => z.id === last)?.label : null;

  return (
    <div className="headmap stack">
      <div className="seg no-check" role="group" aria-label="Vista de la cabeza">
        {(['front', 'back'] as View[]).map((v) => (
          <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
            {v === 'front' ? 'De frente' : 'De espaldas'}
            {countIn(v) > 0 && <span className="count-badge">{countIn(v)}</span>}
          </button>
        ))}
      </div>
      <div className="headmap-stage">
        <HeadFigure
          view={view}
          selected={value}
          onToggle={toggle}
          showHints
          title={view === 'front' ? 'Cabeza de frente: toca donde duele' : 'Cabeza de espaldas: toca donde duele'}
        />
      </div>
      <p className="center small muted" aria-live="polite">
        {lastLabel ? `Marcado: ${lastLabel}` : 'Toca en el dibujo las zonas donde te duele'}
      </p>
      {value.length > 0 && (
        <div className="chips" style={{ justifyContent: 'center' }}>
          {value.map((id) => (
            <button key={id} className="chip" aria-pressed onClick={() => toggle(id)} aria-label={`Quitar ${HEAD_ZONES.find((z) => z.id === id)?.label}`}>
              {HEAD_ZONES.find((z) => z.id === id)?.label ?? id}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Miniatura de solo lectura con las zonas marcadas (de frente y de espaldas). */
export function HeadMini({ zones }: { zones: string[] }) {
  const hasBack = zones.some((id) => GEO[id]?.view === 'back');
  const hasFront = zones.some((id) => GEO[id]?.view === 'front');
  return (
    <div className="head-mini">
      {(hasFront || !hasBack) && <HeadFigure view="front" selected={zones} title="Zonas marcadas, de frente" />}
      {hasBack && <HeadFigure view="back" selected={zones} title="Zonas marcadas, de espaldas" />}
    </div>
  );
}

/** Mapa de calor: dónde duele más a menudo. */
export function HeadHeatmap({ counts }: { counts: Map<string, number> }) {
  const max = Math.max(1, ...counts.values());
  const heat = new Map([...counts].map(([k, v]) => [k, v / max]));
  return (
    <div className="head-mini">
      <figure>
        <HeadFigure view="front" heat={heat} counts={counts} title="Frecuencia por zona, de frente" />
        <figcaption>De frente</figcaption>
      </figure>
      <figure>
        <HeadFigure view="back" heat={heat} counts={counts} title="Frecuencia por zona, de espaldas" />
        <figcaption>De espaldas</figcaption>
      </figure>
    </div>
  );
}
