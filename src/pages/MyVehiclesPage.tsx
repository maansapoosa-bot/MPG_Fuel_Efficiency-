import { useState } from 'react';
import { Plus, Trash2, Navigation } from 'lucide-react';
import { vehicleStore, type SavedVehicle } from '../lib/storage';
import { mpgToKml, fmtMpg, fmtKml, efficiencyLabel } from '../lib/format';
import type { Page } from '../App';
import { PageContent, PageHeader, Card, Badge, EmptyState } from '../components/UI';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartTooltipStyle } from '../components/UI';

interface Props { onNavigate: (p: Page) => void; }

export default function MyVehiclesPage({ onNavigate }: Props) {
  const [vehicles, setVehicles] = useState<SavedVehicle[]>(() => vehicleStore.all());

  function remove(id: string) {
    vehicleStore.remove(id);
    setVehicles(vehicleStore.all());
  }

  const chartData = vehicles.map(v => ({
    name: v.name.length > 18 ? v.name.slice(0, 18) + '…' : v.name,
    mpg:  v.predicted_mpg,
    kml:  mpgToKml(v.predicted_mpg),
  }));

  return (
    <PageContent>
      <PageHeader
        title="My Vehicles"
        subtitle="Vehicles you have saved from the predictor."
        actions={
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('predictor')}>
            <Plus size={14} /> Add vehicle
          </button>
        }
      />

      {vehicles.length === 0 ? (
        <Card>
          <EmptyState
            icon={<svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M5 17H3a1 1 0 0 1-1-1v-4l2-5h14l2 5v4a1 1 0 0 1-1 1h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 10h14"/></svg>}
            message="No vehicles saved yet."
            action={
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('predictor')}>
                Predict a vehicle
              </button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Comparison chart */}
          {vehicles.length > 1 && (
            <Card style={{ marginBottom: '1rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>Efficiency comparison</h3>
              <ResponsiveContainer width="100%" height={Math.max(140, vehicles.length * 36)}>
                <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 50 }}>
                  <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={(v: number) => `${v} MPG`} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fill: 'var(--text-sec)', fontSize: 11 }} />
                  <Tooltip {...ChartTooltipStyle} formatter={(v: unknown) => [`${Number(v).toFixed(1)} MPG`, 'Predicted MPG']} />
                  <Bar dataKey="mpg" fill="rgba(232,65,26,.12)" stroke="var(--orange)" strokeWidth={1} radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* Vehicle cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {vehicles.map(v => {
              const eff = efficiencyLabel(v.predicted_mpg);
              return (
                <Card key={v.id} className="card-tight">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.9rem', marginBottom: '0.15rem' }}>{v.name}</div>
                      <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                        {v.spec.model_year} · {v.spec.vehicle_class} · {v.spec.engine_displacement_liters}L · {v.spec.drivetrain}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text)' }}>{fmtMpg(v.predicted_mpg)} MPG</div>
                      <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>{fmtKml(mpgToKml(v.predicted_mpg))} km/L</div>
                    </div>
                    <Badge cls={eff.cls}>{eff.label}</Badge>
                    <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                      <button className="btn btn-secondary btn-sm" title="Plan a trip with this vehicle"
                        onClick={() => onNavigate('trip')}>
                        <Navigation size={13} />
                      </button>
                      <button className="btn btn-ghost btn-sm" title="Remove" onClick={() => remove(v.id)}>
                        <Trash2 size={13} style={{ color: 'var(--red)' }} />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </PageContent>
  );
}
