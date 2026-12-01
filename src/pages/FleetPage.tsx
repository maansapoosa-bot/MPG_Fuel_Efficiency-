/**
 * Fleet Insights — uses clearly labelled DEMO data.
 * Replace DEMO_FLEET with real API data when a fleet backend is available.
 */
import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';
import { Download, TrendingDown } from 'lucide-react';
import { mpgToKml, fmtMpg, fmtKml, fmtCurrency, efficiencyLabel } from '../lib/format';
import { PageContent, PageHeader, Card, Badge, ChartTooltipStyle, Alert } from '../components/UI';

// ── DEMO fleet data — clearly labelled ───────────────────────────────────────
interface FleetVehicle {
  id: string; name: string; type: string;
  year: number; mpg: number; annual_km: number; fuel_price: number;
}

const DEMO_FLEET: FleetVehicle[] = [
  { id:'1', name:'Transit Van #1',      type:'Cargo Van',     year:2021, mpg:17, annual_km:45000, fuel_price:1.78 },
  { id:'2', name:'Transit Van #2',      type:'Cargo Van',     year:2020, mpg:16, annual_km:42000, fuel_price:1.78 },
  { id:'3', name:'Sprinter #1',         type:'Cargo Van',     year:2023, mpg:20, annual_km:38000, fuel_price:1.78 },
  { id:'4', name:'Camry Fleet 01',      type:'Midsize Car',   year:2022, mpg:32, annual_km:28000, fuel_price:1.75 },
  { id:'5', name:'Camry Fleet 02',      type:'Midsize Car',   year:2022, mpg:31, annual_km:26000, fuel_price:1.75 },
  { id:'6', name:'RAV4 Fleet 01',       type:'SUV',           year:2023, mpg:30, annual_km:32000, fuel_price:1.75 },
  { id:'7', name:'F-150 Truck #1',      type:'Pickup',        year:2021, mpg:19, annual_km:40000, fuel_price:1.78 },
  { id:'8', name:'F-150 Truck #2',      type:'Pickup',        year:2019, mpg:17, annual_km:44000, fuel_price:1.78 },
  { id:'9', name:'Silverado #1',        type:'Pickup',        year:2020, mpg:18, annual_km:38000, fuel_price:1.78 },
  { id:'10', name:'Honda Civic #1',     type:'Compact Car',   year:2023, mpg:36, annual_km:22000, fuel_price:1.72 },
];

const MPG_TO_KML = 2.35215;

function annualCost(v: FleetVehicle): number {
  const kml = v.mpg / MPG_TO_KML;
  return (v.annual_km / kml) * v.fuel_price;
}

export default function FleetPage() {
  const [sortBy, setSortBy] = useState<'mpg'|'cost'|'name'>('mpg');

  const enriched = DEMO_FLEET.map(v => ({
    ...v,
    kml:  mpgToKml(v.mpg),
    cost: annualCost(v),
    litres: v.annual_km / (v.mpg / MPG_TO_KML),
    eff: efficiencyLabel(v.mpg),
  })).sort((a, b) =>
    sortBy === 'mpg'  ? b.mpg - a.mpg :
    sortBy === 'cost' ? b.cost - a.cost :
    a.name.localeCompare(b.name)
  );

  const totalCost   = enriched.reduce((s, v) => s + v.cost, 0);
  const totalFuel   = enriched.reduce((s, v) => s + v.litres, 0);
  const avgMpg      = enriched.reduce((s, v) => s + v.mpg, 0) / enriched.length;
  const highConsumers = enriched.filter(v => v.mpg < 20);

  // Type-grouped avg MPG
  const byType = Object.entries(
    enriched.reduce<Record<string, number[]>>((acc, v) => {
      (acc[v.type] ??= []).push(v.mpg); return acc;
    }, {})
  ).map(([type, vals]) => ({ type, avg: vals.reduce((s, x) => s + x, 0) / vals.length }))
   .sort((a, b) => b.avg - a.avg);

  // Cost breakdown chart
  const costChart = [...enriched].sort((a, b) => b.cost - a.cost).slice(0, 8).map(v => ({
    name: v.name.replace(' Fleet','').replace(' #','#'),
    cost: v.cost,
    mpg:  v.mpg,
  }));

  function downloadCSV() {
    const h = 'Vehicle,Type,Year,MPG,km/L,Annual km,Annual fuel (L),Annual cost\n';
    const rows = enriched.map(v =>
      [v.name, v.type, v.year, v.mpg, fmtKml(v.kml), v.annual_km, v.litres.toFixed(0), v.cost.toFixed(2)].join(',')
    ).join('\n');
    const blob = new Blob([h + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'fleet_report.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <PageContent>
      <PageHeader
        title="Fleet Insights"
        subtitle="Fuel efficiency and cost analysis across your fleet."
        actions={
          <button className="btn btn-secondary btn-sm" onClick={downloadCSV}>
            <Download size={13} /> Export CSV
          </button>
        }
      />

      <Alert type="warn" >
        Demo data — 10 sample vehicles. Connect a fleet database to see real vehicle records.
      </Alert>

      {/* Summary stats */}
      <div className="grid-4" style={{ margin: '1.25rem 0' }}>
        {[
          { l: 'Total vehicles',   v: enriched.length.toString() },
          { l: 'Total annual cost',v: fmtCurrency(totalCost) },
          { l: 'Total fuel used',  v: `${(totalFuel/1000).toFixed(1)}k L/yr` },
          { l: 'Fleet avg MPG',    v: fmtMpg(avgMpg) },
        ].map(s => (
          <div key={s.l} className="card card-tight">
            <div className="section-label" style={{ marginBottom: '0.2rem' }}>{s.l}</div>
            <div style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--text)' }}>{s.v}</div>
          </div>
        ))}
      </div>

      {/* High consumers */}
      {highConsumers.length > 0 && (
        <Card style={{ marginBottom: '1rem', borderLeft: '3px solid var(--amber)' }}>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
            <TrendingDown size={16} style={{ color: 'var(--amber)' }} />
            <h4>{highConsumers.length} high-consumption vehicle{highConsumers.length > 1 ? 's' : ''} identified (&lt;20 MPG)</h4>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {highConsumers.map(v => (
              <span key={v.id} className="badge badge-amber">{v.name} — {v.mpg} MPG</span>
            ))}
          </div>
        </Card>
      )}

      <div className="grid-2" style={{ marginBottom: '1rem' }}>
        {/* Annual cost chart */}
        <Card>
          <h3 style={{ marginBottom: '1rem' }}>Annual fuel cost by vehicle</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={costChart} layout="vertical" margin={{ left: 10, right: 50 }}>
              <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={(v: number) => `$${(v/1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" width={110} tick={{ fill: 'var(--text-sec)', fontSize: 10 }} />
              <Tooltip {...ChartTooltipStyle} formatter={(v: unknown) => [fmtCurrency(Number(v)), 'Annual cost']} />
              <Bar dataKey="cost" radius={[0, 3, 3, 0]}>
                {costChart.map((d, i) => <Cell key={i} fill={d.mpg < 20 ? '#fee2e2' : '#d4e8db'} stroke={d.mpg < 20 ? 'var(--red)' : 'var(--green)'} strokeWidth={1} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* MPG by type */}
        <Card>
          <h3 style={{ marginBottom: '1rem' }}>Average MPG by vehicle type</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={byType} margin={{ left: -10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="type" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} angle={-20} textAnchor="end" />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Tooltip {...ChartTooltipStyle} formatter={(v: unknown) => [`${Number(v).toFixed(1)} MPG`, 'Avg MPG']} />
              <Bar dataKey="avg" fill="rgba(232,65,26,.12)" stroke="var(--orange)" strokeWidth={1} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Fleet table */}
      <Card className="card-flush">
        <div style={{ padding: '0.875rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3>Vehicle detail</h3>
          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Sort:
            {(['mpg','cost','name'] as const).map(s => (
              <button key={s} onClick={() => setSortBy(s)}
                className={`btn btn-sm ${sortBy === s ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '2px 8px', fontSize: '0.75rem' }}>
                {s === 'mpg' ? 'MPG' : s === 'cost' ? 'Cost' : 'Name'}
              </button>
            ))}
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Vehicle</th><th>Type</th><th>Year</th>
                <th>MPG</th><th>km/L</th><th>Annual km</th>
                <th>Fuel/yr (L)</th><th>Annual cost</th><th>Rating</th>
              </tr>
            </thead>
            <tbody>
              {enriched.map(v => (
                <tr key={v.id}>
                  <td className="strong">{v.name}</td>
                  <td>{v.type}</td>
                  <td>{v.year}</td>
                  <td style={{ fontWeight: 600 }}>{fmtMpg(v.mpg)}</td>
                  <td>{fmtKml(v.kml)}</td>
                  <td>{v.annual_km.toLocaleString()}</td>
                  <td>{v.litres.toFixed(0)}</td>
                  <td className="strong">{fmtCurrency(v.cost)}</td>
                  <td><Badge cls={v.eff.cls}>{v.eff.label}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PageContent>
  );
}
