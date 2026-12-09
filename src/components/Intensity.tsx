export function intensityClass(n: number): string {
  if (n <= 0) return 'i-0';
  if (n <= 3) return 'i-1';
  if (n <= 6) return 'i-2';
  if (n <= 8) return 'i-3';
  return 'i-4';
}

export function intensityWord(n: number): string {
  if (n <= 0) return 'Sin dolor';
  if (n <= 3) return 'Leve';
  if (n <= 6) return 'Moderado';
  if (n <= 8) return 'Fuerte';
  return 'Insoportable';
}

/** Carita dibujada cuya expresión y color cambian con la intensidad (0–10). */
export function PainFace({ level, size = 120 }: { level: number; size?: number }) {
  const l = Math.max(0, Math.min(10, level));
  const brow = l * 2.4; // grados: cejas fruncidas
  const mouth = 12 - l * 2.6; // curva: sonrisa (+) → mueca (−)
  const ink = '#4a2a1c';
  const eyes =
    l <= 5 ? (
      <>
        <ellipse cx="37" cy="47" rx="4" ry={l >= 4 ? 4.5 : 5} fill={ink} />
        <ellipse cx="63" cy="47" rx="4" ry={l >= 4 ? 4.5 : 5} fill={ink} />
        <circle cx="38.5" cy="45.5" r="1.3" fill="#fff" />
        <circle cx="64.5" cy="45.5" r="1.3" fill="#fff" />
      </>
    ) : l <= 8 ? (
      <g fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round">
        <path d="M31 48 Q37 44 43 48" />
        <path d="M57 48 Q63 44 69 48" />
      </g>
    ) : (
      <g fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M31 43 L41 48 L31 52" />
        <path d="M69 43 L59 48 L69 52" />
      </g>
    );
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`pain-face ${intensityClass(l)}`} aria-hidden="true">
      <circle cx="50" cy="52" r="44" className="face-bg" />
      <circle cx="50" cy="52" r="44" fill="none" stroke={ink} strokeOpacity="0.12" strokeWidth="2" />
      {/* cejas */}
      <g stroke={ink} strokeWidth="3" strokeLinecap="round">
        <line x1="29" y1="36" x2="44" y2="36" transform={`rotate(${brow} 44 36)`} />
        <line x1="56" y1="36" x2="71" y2="36" transform={`rotate(${-brow} 56 36)`} />
      </g>
      {eyes}
      {/* mejillas */}
      {l <= 6 && (
        <>
          <ellipse cx="28" cy="62" rx="6" ry="3.5" fill="#ff8a80" opacity="0.4" />
          <ellipse cx="72" cy="62" rx="6" ry="3.5" fill="#ff8a80" opacity="0.4" />
        </>
      )}
      {/* boca */}
      <path d={`M36 ${72 - Math.max(0, -mouth) / 3} Q50 ${72 + mouth} 64 ${72 - Math.max(0, -mouth) / 3}`} fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      {/* gota de sudor y lágrimas */}
      {l >= 7 && l <= 8 && <path d="M80 26 Q84 33 80 36 Q76 33 80 26 Z" fill="#7cc4ff" />}
      {l >= 9 && (
        <>
          <path d="M29 56 Q32 64 29 67 Q26 64 29 56 Z" fill="#7cc4ff" />
          <path d="M71 56 Q74 64 71 67 Q68 64 71 56 Z" fill="#7cc4ff" />
        </>
      )}
    </svg>
  );
}

export function IntensityPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="stack" style={{ alignItems: 'stretch' }}>
      <div className="face-stage">
        <PainFace level={value} size={132} />
        <div className="intensity-value">
          <b>{value}</b> · {intensityWord(value)}
        </div>
      </div>
      <div className="intensity-grid" role="radiogroup" aria-label="Intensidad del 0 al 10">
        {Array.from({ length: 11 }, (_, i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-pressed={value === i}
            className={intensityClass(i)}
            onClick={() => onChange(i)}
          >
            {i}
          </button>
        ))}
      </div>
      <div className="row small muted">
        <span>0 = nada</span>
        <span className="spacer" />
        <span>10 = el peor dolor imaginable</span>
      </div>
    </div>
  );
}
