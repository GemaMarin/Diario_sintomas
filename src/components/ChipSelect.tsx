import { useState } from 'react';
import type { Option } from '../lib/catalog';
import { Icon } from './Icon';

interface Props {
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
  /** opciones añadidas por la usuaria (texto libre) */
  custom?: string[];
  onAddCustom?: (label: string) => void;
  single?: boolean;
  addLabel?: string;
}

export function ChipSelect({ options, value, onChange, custom = [], onAddCustom, single, addLabel = 'Otro…' }: Props) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const all: Option[] = [...options, ...custom.filter((c) => !options.some((o) => o.id === c)).map((c) => ({ id: c, label: c }))];
  // Valores guardados que ya no están en la lista (p. ej. opción borrada) siguen visibles.
  for (const v of value) if (!all.some((o) => o.id === v)) all.push({ id: v, label: v });

  const toggle = (id: string) => {
    if (single) onChange(value.includes(id) ? [] : [id]);
    else onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  };

  const add = () => {
    const t = text.trim();
    if (t) {
      onAddCustom?.(t);
      if (!value.includes(t)) onChange(single ? [t] : [...value, t]);
    }
    setText('');
    setAdding(false);
  };

  return (
    <div className="chips">
      {all.map((o) => (
        <button type="button" key={o.id} className="chip" aria-pressed={value.includes(o.id)} onClick={() => toggle(o.id)}>
          {o.icon && <span aria-hidden>{o.icon}</span>}
          {o.label}
        </button>
      ))}
      {onAddCustom &&
        (adding ? (
          <div className="row" style={{ width: '100%' }}>
            <input
              type="text"
              autoFocus
              value={text}
              placeholder="Escribe y pulsa Añadir"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
            />
            <button type="button" className="btn primary" onClick={add}>
              Añadir
            </button>
          </div>
        ) : (
          <button type="button" className="chip add" onClick={() => setAdding(true)}>
            <Icon name="add" size={18} /> {addLabel}
          </button>
        ))}
    </div>
  );
}
