import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { AppDataProvider, useApp } from './lib/AppData';
import { Toast } from './components/Toast';
import { Home } from './pages/Home';
import { AttackForm } from './pages/AttackForm';
import { AttackDetail } from './pages/AttackDetail';
import { CalendarPage } from './pages/CalendarPage';
import { StatsPage } from './pages/StatsPage';
import { ReportPage } from './pages/ReportPage';
import { SettingsPage } from './pages/SettingsPage';
import { DayLogPage } from './pages/DayLogPage';
import { Login } from './pages/Login';

const NAV = [
  { to: '/', icon: '🏠', label: 'Inicio' },
  { to: '/calendario', icon: '📅', label: 'Historial' },
  { to: '/estadisticas', icon: '📊', label: 'Análisis' },
  { to: '/informe', icon: '📄', label: 'Informe' },
  { to: '/ajustes', icon: '⚙️', label: 'Ajustes' },
];

function BottomNav() {
  const loc = useLocation();
  // En el asistente de registro la barra inferior la ocupan los botones Atrás/Siguiente.
  if (/\/(nuevo|editar)/.test(loc.pathname)) return null;
  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      <div className="inner">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="ic" aria-hidden>
              {n.icon}
            </span>
            {n.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function Shell() {
  const { mode, authReady, user, loaded } = useApp();
  if (!authReady) return <div className="login muted">Cargando…</div>;
  if (mode === 'cloud' && !user) return <Login />;
  if (!loaded) return <div className="login muted">Cargando tus datos…</div>;
  return (
    <>
      <main className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/nuevo" element={<AttackForm />} />
          <Route path="/episodio/:id" element={<AttackDetail />} />
          <Route path="/episodio/:id/editar" element={<AttackForm />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/dia/:date" element={<DayLogPage />} />
          <Route path="/estadisticas" element={<StatsPage />} />
          <Route path="/informe" element={<ReportPage />} />
          <Route path="/ajustes" element={<SettingsPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <BottomNav />
    </>
  );
}

export function App() {
  return (
    <AppDataProvider>
      <HashRouter>
        <Shell />
        <Toast />
      </HashRouter>
    </AppDataProvider>
  );
}
