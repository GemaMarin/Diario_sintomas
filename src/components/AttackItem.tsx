import { Link } from 'react-router-dom';
import { kindLabel, labelOf } from '../lib/catalog';
import { formatDateLong, formatDuration, formatTime } from '../lib/dates';
import { durationMinutes } from '../lib/stats';
import type { Attack } from '../lib/types';
import { intensityClass } from './Intensity';
import { Icon } from './Icon';

export function AttackItem({ a }: { a: Attack }) {
  const d = durationMinutes(a);
  const extra = [
    ...a.triggers.slice(0, 2).map((t) => labelOf('trigger', t)),
    a.meds.length ? a.meds.map((m) => m.name).join(', ') : null,
  ].filter(Boolean);
  return (
    <Link to={`/episodio/${a.id}`} className="attack-item">
      <div className={`badge ${intensityClass(a.intensity)}`} aria-label={`Intensidad ${a.intensity}`}>
        {a.intensity}
      </div>
      <div className="main">
        <div className="title">{formatDateLong(a.startedAt)}</div>
        <div className="sub">
          {kindLabel(a.kind)} · {formatTime(a.startedAt)} · {d == null ? 'en curso' : formatDuration(d)}
        </div>
        {extra.length > 0 && <div className="sub">{extra.join(' · ')}</div>}
      </div>
      <Icon name="chevronRight" className="trail" />
    </Link>
  );
}
