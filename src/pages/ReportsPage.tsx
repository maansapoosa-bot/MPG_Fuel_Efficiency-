import { useState } from 'react';
import { Trash2, Download } from 'lucide-react';
import { tripStore, type TripRecord } from '../lib/storage';
import { fmtCurrency, fmtKml } from '../lib/format';
import type { Page } from '../App';
import { PageContent, PageHeader, Card, EmptyState } from '../components/UI';

interface Props { onNavigate: (p: Page) => void; }

export default function ReportsPage({ onNavigate }: Props) {
  const [trips, setTrips] = useState<TripRecord[]>(() => tripStore.all());

  function clearAll() {
    if (!window.confirm('Clear all trip records?')) return;
    tripStore.clear();
    setTrips([]);
  }

  function downloadCSV() {
    const header = 'Vehicle,Date,Distance (km),Terrain,Traffic,Baseline MPG,Trip km/L,Fuel (L),Cost,Price/L\n';
    const rows = trips.map(t =>
      [t.vehicle_name, t.created_at.slice(0, 10), t.distance_km, t.terrain, t.traffic,
       t.baseline_mpg, t.trip_kml, t.fuel_litres, t.fuel_cost, t.fuel_price_per_litre].join(',')
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'milewise_trips.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  const totalCost    = trips.reduce((s, t) => s + t.fuel_cost, 0);
  const totalFuel    = trips.reduce((s, t) => s + t.fuel_litres, 0);
  const totalDist    = trips.reduce((s, t) => s + t.distance_km, 0);

  return (
    <PageContent>
      <PageHeader
        title="Reports"
        subtitle="Trip history and fuel cost summary."
        actions={
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {trips.length > 0 && (
              <>
                <button className="btn btn-secondary btn-sm" onClick={downloadCSV}>
                  <Download size={13} /> Export CSV
                </button>
                <button className="btn btn-ghost btn-sm" onClick={clearAll} style={{ color: 'var(--red)' }}>
                  <Trash2 size={13} /> Clear all
                </button>
              </>
            )}
          </div>
        }
      />

      {trips.length > 0 && (
        <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
          {[
            { label: 'Total trips',       value: trips.length.toString() },
            { label: 'Total distance',    value: `${totalDist.toLocaleString()} km` },
            { label: 'Total fuel cost',   value: fmtCurrency(totalCost) },
            { label: 'Total fuel used',   value: `${totalFuel.toFixed(1)} L` },
            { label: 'Avg trip cost',     value: fmtCurrency(totalCost / trips.length) },
            { label: 'Avg trip distance', value: `${(totalDist / trips.length).toFixed(0)} km` },
          ].map(s => (
            <div key={s.label} className="card card-tight">
              <div className="section-label" style={{ marginBottom: '0.2rem' }}>{s.label}</div>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text)' }}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      <Card className="card-flush">
        {trips.length === 0 ? (
          <EmptyState
            icon={<svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>}
            message="No trip records yet. Plan a trip to generate records."
            action={
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('trip')}>
                Plan a trip
              </button>
            }
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Vehicle</th><th>Date</th><th>Distance</th><th>Terrain</th>
                  <th>Traffic</th><th>Baseline MPG</th><th>Trip km/L</th>
                  <th>Fuel (L)</th><th>Cost</th>
                </tr>
              </thead>
              <tbody>
                {trips.map(t => (
                  <tr key={t.id}>
                    <td className="strong">{t.vehicle_name}</td>
                    <td>{t.created_at.slice(0, 10)}</td>
                    <td>{t.distance_km.toLocaleString()} km</td>
                    <td style={{ textTransform: 'capitalize' }}>{t.terrain}</td>
                    <td style={{ textTransform: 'capitalize' }}>{t.traffic}</td>
                    <td>{t.baseline_mpg.toFixed(1)}</td>
                    <td>{fmtKml(t.trip_kml)}</td>
                    <td>{t.fuel_litres.toFixed(2)}</td>
                    <td className="strong">{fmtCurrency(t.fuel_cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageContent>
  );
}
