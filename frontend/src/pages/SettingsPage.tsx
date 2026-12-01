import { vehicleStore, tripStore } from '../lib/storage';
import { PageContent, PageHeader, Card, Alert, Divider } from '../components/UI';
import { useState } from 'react';

export default function SettingsPage() {
  const [cleared, setCleared] = useState<string | null>(null);

  function clearVehicles() {
    if (!window.confirm('Remove all saved vehicles?')) return;
    vehicleStore.all().forEach(v => vehicleStore.remove(v.id));
    setCleared('vehicles');
  }
  function clearTrips() {
    if (!window.confirm('Clear all trip records?')) return;
    tripStore.clear();
    setCleared('trips');
  }

  return (
    <PageContent>
      <PageHeader title="Settings" subtitle="Application preferences and data management." />

      <div style={{ maxWidth: 560, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Card>
          <h3 style={{ marginBottom: '0.875rem' }}>About Milewise</h3>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-sec)', lineHeight: 1.7 }}>
            <p>Milewise is a fuel efficiency prediction and trip intelligence platform.</p>
            <p style={{ marginTop: '0.5rem' }}>
              The vehicle MPG predictor uses a <strong>tuned Random Forest Regressor</strong> trained
              on the EPA Fuel Economy dataset (48,946 conventional-fuel vehicles, 1984–2027).
              Baseline predictions are delivered by the FastAPI backend through the actual saved model.
            </p>
            <p style={{ marginTop: '0.5rem' }}>
              Trip planner estimates apply documented adjustment factors (terrain, traffic, speed) to
              the baseline prediction. These factors are <strong>not ML predictions</strong> — they are
              configurable engineering assumptions clearly separate from the trained model.
            </p>
          </div>
          <Divider />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.825rem' }}>
            {[
              ['Model', 'Tuned Random Forest'],
              ['R² Score', '0.9337'],
              ['MAE', '±0.87 MPG'],
              ['Training vehicles', '39,156'],
              ['Backend', 'FastAPI + scikit-learn'],
              ['Frontend', 'React + Recharts'],
            ].map(([k, v]) => (
              <div key={k} style={{ padding: '0.5rem', background: 'var(--surface2)', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em' }}>{k}</div>
                <div style={{ fontWeight: 600, color: 'var(--text)', marginTop: '0.1rem' }}>{v}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 style={{ marginBottom: '0.875rem' }}>Data management</h3>
          <p style={{ marginBottom: '1rem', fontSize: '0.85rem' }}>
            Vehicles and trip records are stored locally in your browser's localStorage.
            No data is sent to any external server.
          </p>
          {cleared && (
            <div style={{ marginBottom: '0.75rem' }}>
              <Alert type="success">Cleared {cleared} data.</Alert>
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={clearVehicles}>
              Clear saved vehicles
            </button>
            <button className="btn btn-secondary btn-sm" onClick={clearTrips}>
              Clear trip history
            </button>
          </div>
        </Card>
      </div>
    </PageContent>
  );
}
