import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon';

export function TopBar({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {back && (
        <button className="icon-btn back" aria-label="Volver" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))}>
          <Icon name="arrowBack" />
        </button>
      )}
      <h1>{title}</h1>
      {right}
    </header>
  );
}
