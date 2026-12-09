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

const FACES = ['😌', '🙂', '🙂', '😐', '😕', '😕', '😣', '😖', '😫', '😭', '😭'];

export function IntensityPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="stack">
      <div className="intensity-face" aria-hidden>
        {FACES[value]}
      </div>
      <p className="center" style={{ fontSize: '1.2rem', fontWeight: 700 }}>
        {value} · {intensityWord(value)}
      </p>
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
