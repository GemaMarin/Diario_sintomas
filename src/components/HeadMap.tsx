import { HEAD_ZONES } from '../lib/catalog';

interface Props {
  value: string[];
  onChange: (v: string[]) => void;
}

/** Dibujo de la cabeza (de frente y de espaldas) con zonas que se tocan para marcar dónde duele. */
export function HeadMap({ value, onChange }: Props) {
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  const view = (v: 'front' | 'back') => (
    <figure>
      <svg viewBox="0 0 100 110" role="group" aria-label={v === 'front' ? 'Cabeza de frente' : 'Cabeza de espaldas'}>
        {/* cuello */}
        <path d="M38 84 L38 100 Q50 106 62 100 L62 84" fill="#f3e3d6" stroke="#b49a86" strokeWidth="1" />
        {/* orejas */}
        <ellipse cx="12" cy="48" rx="4.5" ry="9" fill="#f3e3d6" stroke="#b49a86" strokeWidth="1" />
        <ellipse cx="88" cy="48" rx="4.5" ry="9" fill="#f3e3d6" stroke="#b49a86" strokeWidth="1" />
        {/* cabeza */}
        <path d="M50 4 C76 4 88 22 88 46 C88 70 72 88 50 88 C28 88 12 70 12 46 C12 22 24 4 50 4 Z" fill="#f7ebe1" stroke="#b49a86" strokeWidth="1.2" />
        {v === 'front' ? (
          <g fill="none" stroke="#8a7464" strokeWidth="1.1" strokeLinecap="round">
            <path d="M30 40 Q37 37 44 40" />
            <path d="M56 40 Q63 37 70 40" />
            <ellipse cx="37" cy="46" rx="4" ry="2.2" fill="#8a7464" stroke="none" />
            <ellipse cx="63" cy="46" rx="4" ry="2.2" fill="#8a7464" stroke="none" />
            <path d="M50 50 L47 61 Q50 63 53 61" />
            <path d="M41 72 Q50 77 59 72" />
          </g>
        ) : (
          <g fill="none" stroke="#8a7464" strokeWidth="1" strokeLinecap="round" opacity=".6">
            <path d="M22 26 Q50 2 78 26" />
            <path d="M50 8 L50 60" strokeDasharray="2 3" />
          </g>
        )}
        {HEAD_ZONES.filter((z) => z.view === v).map((z) => (
          <ellipse
            key={z.id}
            className={`zone${value.includes(z.id) ? ' on' : ''}`}
            cx={z.x}
            cy={z.y}
            rx={z.rx}
            ry={z.ry}
            role="checkbox"
            aria-checked={value.includes(z.id)}
            aria-label={z.label}
            tabIndex={0}
            onClick={() => toggle(z.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle(z.id))}
          >
            <title>{z.label}</title>
          </ellipse>
        ))}
      </svg>
      <figcaption>{v === 'front' ? 'De frente' : 'De espaldas'}</figcaption>
    </figure>
  );

  return (
    <div className="stack">
      <div className="headmap">
        {view('front')}
        {view('back')}
      </div>
      <p className="small muted center">Toca las zonas donde duele (derecha/izquierda según tu cuerpo).</p>
    </div>
  );
}
