import type { ReactNode } from 'react';

export type Tone = 'lavender' | 'peach' | 'mint' | 'sky' | 'rose' | 'butter';

/** Encabezado de tarjeta con un icono en una burbuja de color pastel. */
export function SectionTitle({ emoji, tone = 'lavender', title, subtitle, right }: { emoji: string; tone?: Tone; title: string; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="section-title">
      <span className={`bubble ${tone}`} aria-hidden>
        {emoji}
      </span>
      <div className="st-text">
        <h2>{title}</h2>
        {subtitle && <p className="small muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
