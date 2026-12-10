import type { CSSProperties, ReactNode } from 'react';
import type { Tone } from './SectionTitle';

export interface StatItem {
  emoji: string;
  tone: Tone;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
}

/**
 * Resumen de cifras en una sola tarjeta: columnas iguales que se adaptan al
 * ancho de la pantalla (3 por fila), sin huecos sueltos como en una rejilla de 2.
 */
export function StatStrip({ items, columns = Math.min(3, items.length) }: { items: StatItem[]; columns?: number }) {
  return (
    <div className="stat-strip" style={{ '--cols': columns } as CSSProperties}>
      {items.map((it) => (
        <div className="stat" key={it.label}>
          <span className={`stat-emoji tone-${it.tone}`} aria-hidden>
            {it.emoji}
          </span>
          <span className="stat-value">{it.value}</span>
          <span className="stat-label">{it.label}</span>
          {it.sub != null && <span className="stat-sub">{it.sub}</span>}
        </div>
      ))}
    </div>
  );
}
