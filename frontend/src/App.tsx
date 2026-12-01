import { useState } from 'react';
import { Menu, X, TrendingUp } from 'lucide-react';
import { useMetadata } from './hooks/useMetadata';
import { LoadingScreen, ErrorScreen } from './components/UI';

import LandingPage     from './pages/LandingPage';
import PredictorPage   from './pages/PredictorPage';
import TripPlannerPage from './pages/TripPlannerPage';
import MyVehiclesPage  from './pages/MyVehiclesPage';
import CalculatorPage  from './pages/CalculatorPage';
import ReportsPage     from './pages/ReportsPage';
import FleetPage       from './pages/FleetPage';
import SettingsPage    from './pages/SettingsPage';

export type Page =
  | 'home' | 'predictor' | 'trip' | 'vehicles'
  | 'calculator' | 'reports' | 'fleet' | 'settings';

const NAV_ITEMS: { id: Page; label: string; group?: string }[] = [
  { id: 'home',       label: 'Home' },
  { id: 'predictor',  label: 'Predict' },
  { id: 'trip',       label: 'Trip Planner' },
  { id: 'vehicles',   label: 'My Vehicles' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'fleet',      label: 'Fleet', group: 'Business' },
  { id: 'reports',    label: 'Reports' },
];

interface NavbarProps {
  current: Page;
  onNavigate: (p: Page) => void;
  metrics: { r2: number; mae: number } | null;
}

function Navbar({ current, onNavigate, metrics }: NavbarProps) {
  const [mobOpen, setMobOpen] = useState(false);

  return (
    <>
      <nav className="navbar">
        {/* Brand */}
        <button className="navbar-brand" onClick={() => onNavigate('home')} style={{ background: 'none', border: 'none', fontFamily: 'inherit' }}>
          <div style={{
            width: 30, height: 30, background: 'var(--orange)',
            borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <TrendingUp size={16} color="#fff" strokeWidth={2.5} />
          </div>
          Auto<span className="navbar-brand-dot">MPG</span>
        </button>

        {/* Desktop nav */}
        <div className="navbar-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`nav-link${current === item.id ? ' active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="navbar-actions">
          {metrics && (
            <div className="navbar-status">
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--green)', flexShrink: 0 }} />
              R² {metrics.r2.toFixed(3)}
            </div>
          )}
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('predictor')}>
            Try Prediction
          </button>
          <button
            className="mob-menu-btn btn btn-ghost btn-sm"
            style={{ padding: '0.3rem' }}
            onClick={() => setMobOpen(o => !o)}
          >
            {mobOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile dropdown */}
      {mobOpen && (
        <div style={{
          position: 'fixed', top: 'var(--nav-h)', left: 0, right: 0,
          background: 'var(--surface)', borderBottom: '1px solid var(--border)',
          zIndex: 99, padding: '0.75rem',
        }}>
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`nav-link${current === item.id ? ' active' : ''}`}
              style={{ width: '100%', textAlign: 'left', marginBottom: 2, display: 'block' }}
              onClick={() => { onNavigate(item.id); setMobOpen(false); }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export default function App() {
  const { metadata, loading, error, slow } = useMetadata();
  const [page, setPage] = useState<Page>('home');

  if (loading) return <LoadingScreen message={slow ? 'Waking up server… first load takes ~30s on free tier.' : 'Loading AutoMPG…'} />;

  if (error || !metadata) {
    return (
      <ErrorScreen
        title="Cannot connect to backend"
        message="Make sure the FastAPI server is running on port 8000."
        action={
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 6, padding: '0.6rem 1.25rem', fontFamily: 'monospace', fontSize: '0.825rem',
          }}>
            cd backend && uvicorn app.main:app --port 8000
          </div>
        }
      />
    );
  }

  function navigate(p: Page) { setPage(p); window.scrollTo(0, 0); }

  return (
    <div className="app-shell">
      <Navbar current={page} onNavigate={navigate} metrics={metadata.metrics} />

      <main className="app-main">
        {page === 'home'       && <LandingPage     metadata={metadata} onNavigate={navigate} />}
        {page === 'predictor'  && <PredictorPage   metadata={metadata} />}
        {page === 'trip'       && <TripPlannerPage  metadata={metadata} />}
        {page === 'vehicles'   && <MyVehiclesPage   onNavigate={navigate} />}
        {page === 'calculator' && <CalculatorPage />}
        {page === 'reports'    && <ReportsPage      onNavigate={navigate} />}
        {page === 'fleet'      && <FleetPage />}
        {page === 'settings'   && <SettingsPage />}
      </main>

      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '1.25rem 2rem',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        fontSize: '0.72rem', color: 'var(--text-muted)',
        flexWrap: 'wrap', gap: '0.5rem',
        background: 'var(--bg-alt)',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <TrendingUp size={13} style={{ color: 'var(--orange)' }} />
          AutoMPG · EPA Fuel Economy Intelligence
        </span>
        <span>Tuned Random Forest · FastAPI · React · {metadata.dataset_summary.conventional_records.toLocaleString()} vehicles</span>
      </footer>
    </div>
  );
}
