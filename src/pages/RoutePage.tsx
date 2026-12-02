import { useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { MapPin, Navigation, AlertTriangle } from 'lucide-react';
import type { FullMetadata, VehicleSpec } from '../types';
import { estimateRoute } from '../api/client';
import { vehicleStore } from '../lib/storage';
import { fmtKml, fmtMpg, fmtCurrency, fmtPct } from '../lib/format';
import VehicleSpecForm, { defaultSpec } from '../components/VehicleSpecForm';
import { PageContent, PageHeader, Card, InfoRow, Alert, Field, Spinner, ChartTooltipStyle, Divider } from '../components/UI';

interface RouteResult {
  origin: string; destination: string;
  distance_km: number; duration_min: number;
  start_elevation_m: number; end_elevation_m: number;
  total_elevation_gain_m: number; total_elevation_loss_m: number;
  avg_gradient_pct: number; max_gradient_pct: number;
  elevation_profile: { distance_km: number; elevation_m: number }[];
  baseline_mpg: number; baseline_kml: number;
  terrain_factor: number;
  estimated_trip_kml: number; fuel_required_litres: number; estimated_fuel_cost: number;
  flat_fuel_litres: number; flat_fuel_cost: number; extra_fuel_pct: number;
  disclaimer: string;
}

interface Props { metadata: FullMetadata; }

export default function RoutePage({ metadata }: Props) {
  const { valid_options } = metadata;
  const savedVehicles = vehicleStore.all();

  const [origin, setOrigin]           = useState('');
  const [destination, setDestination] = useState('');
  const [fuelPrice, setFuelPrice]     = useState(1.80);
  const [vehicleSource, setVehicleSource] = useState<'saved' | 'manual'>(
    savedVehicles.length > 0 ? 'saved' : 'manual'
  );
  const [selectedId, setSelectedId]   = useState(savedVehicles[0]?.id ?? '');
  const [spec, setSpec]               = useState<VehicleSpec>(() => savedVehicles[0]?.spec ?? defaultSpec(valid_options));
  const [result, setResult]           = useState<RouteResult | null>(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate() {
    const e: Record<string, string> = {};
    if (!origin.trim())      e.origin      = 'Enter a starting location';
    if (!destination.trim()) e.destination = 'Enter a destination';
    if (fuelPrice <= 0)      e.fuelPrice   = 'Enter a valid fuel price';
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function analyse() {
    if (!validate()) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const r = await estimateRoute({
        origin: origin.trim(),
        destination: destination.trim(),
        fuel_price_per_litre: fuelPrice,
        vehicle: spec,
      });
      setResult(r as RouteResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Route analysis failed');
    } finally { setLoading(false); }
  }

  function handleSavedVehicle(id: string) {
    setSelectedId(id);
    const v = savedVehicles.find(sv => sv.id === id);
    if (v) setSpec({ ...v.spec });
    setResult(null);
  }

  const EXAMPLES = [
    { from: 'Bangalore', to: 'Chennai' },
    { from: 'Mumbai', to: 'Pune' },
    { from: 'Delhi', to: 'Jaipur' },
    { from: 'Hyderabad', to: 'Vijayawada' },
  ];

  return (
    <PageContent>
      <PageHeader
        title="Route Analysis"
        subtitle="Enter a start and end location to get real elevation data, terrain statistics, and an accurate fuel estimate for your route."
      />

      {/* How it works */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {[
          { n: '1', t: 'Enter locations', d: 'City names or addresses anywhere in the world' },
          { n: '2', t: 'Real route data', d: 'OSRM calculates actual road distance and path' },
          { n: '3', t: 'Elevation profile', d: 'Open-Elevation (NASA SRTM) gives real altitude data' },
          { n: '4', t: 'Fuel estimate', d: 'RF model baseline + gradient-based terrain factor' },
        ].map(s => (
          <div key={s.n} style={{ flex: '1', minWidth: 180, padding: '0.75rem 1rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
            <div style={{ width: 24, height: 24, background: 'var(--orange)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, color: '#fff', marginBottom: '0.4rem' }}>{s.n}</div>
            <div style={{ fontWeight: 600, fontSize: '0.825rem', color: 'var(--text)', marginBottom: '0.15rem' }}>{s.t}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-sec)' }}>{s.d}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1rem', alignItems: 'start' }}>

        {/* LEFT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Route inputs */}
          <Card>
            <h3 style={{ marginBottom: '1rem' }}>Route</h3>

            {/* Example routes */}
            <div style={{ marginBottom: '0.875rem' }}>
              <div className="section-label" style={{ marginBottom: '0.4rem' }}>Example routes</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {EXAMPLES.map(e => (
                  <button key={e.from} className="btn btn-secondary btn-sm"
                    onClick={() => { setOrigin(e.from); setDestination(e.to); setResult(null); }}>
                    {e.from} → {e.to}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem', marginBottom: '0.875rem' }}>
              <Field label="From" required error={errors.origin}>
                <div style={{ position: 'relative' }}>
                  <MapPin size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                  <input
                    type="text" placeholder="e.g. Bangalore"
                    value={origin} onChange={e => { setOrigin(e.target.value); setResult(null); }}
                    style={{ paddingLeft: '2rem' }}
                  />
                </div>
              </Field>
              <Field label="To" required error={errors.destination}>
                <div style={{ position: 'relative' }}>
                  <Navigation size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--orange)', pointerEvents: 'none' }} />
                  <input
                    type="text" placeholder="e.g. Chennai"
                    value={destination} onChange={e => { setDestination(e.target.value); setResult(null); }}
                    style={{ paddingLeft: '2rem' }}
                  />
                </div>
              </Field>
            </div>

            <Field label="Fuel price per litre" error={errors.fuelPrice}>
              <input type="number" min={0.1} max={10} step={0.05} value={fuelPrice}
                onChange={e => { setFuelPrice(+e.target.value); setResult(null); }} />
            </Field>
          </Card>

          {/* Vehicle */}
          <Card>
            <h3 style={{ marginBottom: '1rem' }}>Vehicle</h3>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              {(['saved', 'manual'] as const).map(opt => (
                <button key={opt} onClick={() => { setVehicleSource(opt); setResult(null); }}
                  className={`btn btn-sm ${vehicleSource === opt ? 'btn-primary' : 'btn-secondary'}`}
                  disabled={opt === 'saved' && savedVehicles.length === 0}>
                  {opt === 'saved' ? 'Saved vehicle' : 'Enter manually'}
                </button>
              ))}
            </div>
            {vehicleSource === 'saved' ? (
              <Field label="Select vehicle">
                <select value={selectedId} onChange={e => handleSavedVehicle(e.target.value)}>
                  {savedVehicles.map(v => <option key={v.id} value={v.id}>{v.name} — {fmtMpg(v.predicted_mpg)} MPG</option>)}
                </select>
              </Field>
            ) : (
              <VehicleSpecForm value={spec} options={valid_options}
                onChange={v => { setSpec(v); setResult(null); }} />
            )}
          </Card>

          <Divider />
          <button className="btn btn-primary btn-lg btn-full" onClick={analyse} disabled={loading}>
            {loading ? <><Spinner /> Analysing route… (fetching elevation data)</> : 'Analyse Route'}
          </button>
          {error && <Alert type="error">{error}</Alert>}

          {/* Elevation chart */}
          {result && result.elevation_profile.length > 2 && (
            <Card>
              <div style={{ marginBottom: '0.875rem' }}>
                <h3>Elevation Profile</h3>
                <p style={{ fontSize: '0.78rem', marginTop: '0.2rem', color: 'var(--text-muted)' }}>
                  {result.origin} → {result.destination} · NASA SRTM elevation data
                </p>
              </div>
              <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '0.875rem', flexWrap: 'wrap' }}>
                {[
                  { l: 'Start', v: `${result.start_elevation_m}m` },
                  { l: 'End',   v: `${result.end_elevation_m}m` },
                  { l: 'Gain',  v: `+${result.total_elevation_gain_m.toFixed(0)}m` },
                  { l: 'Loss',  v: `-${result.total_elevation_loss_m.toFixed(0)}m` },
                  { l: 'Avg gradient', v: `${result.avg_gradient_pct}%` },
                  { l: 'Max gradient', v: `${result.max_gradient_pct}%` },
                ].map(s => (
                  <div key={s.l}>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.l}</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)' }}>{s.v}</div>
                  </div>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={result.elevation_profile} margin={{ left: -10, right: 10 }}>
                  <defs>
                    <linearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--orange)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--orange)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="distance_km" tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    tickFormatter={(v: number) => `${v.toFixed(0)}km`} tickCount={6} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    tickFormatter={(v: number) => `${v.toFixed(0)}m`} />
                  <Tooltip {...ChartTooltipStyle}
                    formatter={(v: unknown) => [`${Number(v).toFixed(0)}m`, 'Elevation']}
                    labelFormatter={(l: unknown) => `${Number(l).toFixed(1)} km`} />
                  <Area type="monotone" dataKey="elevation_m"
                    stroke="var(--orange)" strokeWidth={2}
                    fill="url(#elevGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          )}
        </div>

        {/* RIGHT: results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!result && !loading && (
            <Card>
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Navigation size={28} style={{ opacity: .3, marginBottom: '0.5rem' }} />
                <p style={{ fontSize: '0.85rem' }}>Enter a route and click Analyse.</p>
                <p style={{ fontSize: '0.78rem', marginTop: '0.3rem' }}>
                  Works for any two cities worldwide.
                </p>
              </div>
            </Card>
          )}

          {loading && (
            <Card>
              <div style={{ padding: '1.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Spinner size="lg" />
                <p style={{ fontSize: '0.82rem', marginTop: '0.75rem' }}>
                  Fetching route and elevation data…
                </p>
                <p style={{ fontSize: '0.75rem', marginTop: '0.3rem' }}>
                  This may take 5–10 seconds
                </p>
              </div>
            </Card>
          )}

          {result && (
            <>
              {/* Route summary */}
              <Card style={{ borderLeft: '3px solid var(--orange)' }}>
                <div className="section-label" style={{ marginBottom: '0.75rem' }}>Route summary</div>
                <InfoRow label="From" value={result.origin} />
                <InfoRow label="To" value={result.destination} />
                <InfoRow label="Distance" value={`${result.distance_km.toLocaleString()} km`} strong />
                <InfoRow label="Drive time" value={`~${Math.round(result.duration_min)} min`} />
              </Card>

              {/* Fuel estimate */}
              <Card style={{ borderLeft: '3px solid var(--orange)' }}>
                <div className="section-label" style={{ marginBottom: '0.75rem' }}>Fuel estimate</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.875rem' }}>
                  {[
                    { l: 'Fuel required', v: `${result.fuel_required_litres.toFixed(2)} L`, accent: true },
                    { l: 'Fuel cost', v: fmtCurrency(result.estimated_fuel_cost), accent: true },
                    { l: 'Trip efficiency', v: `${fmtKml(result.estimated_trip_kml)} km/L` },
                    { l: 'Extra vs flat', v: `+${result.extra_fuel_pct}%`, warn: result.extra_fuel_pct > 15 },
                  ].map(s => (
                    <div key={s.l} style={{ padding: '0.6rem', background: 'var(--surface2)', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '0.15rem' }}>{s.l}</div>
                      <div style={{ fontWeight: 700, color: s.accent ? 'var(--orange)' : s.warn ? 'var(--amber)' : 'var(--text)', fontSize: '1rem' }}>{s.v}</div>
                    </div>
                  ))}
                </div>
                <InfoRow label="Baseline MPG (model)" value={`${fmtMpg(result.baseline_mpg)} MPG`} />
                <InfoRow label="Baseline km/L" value={`${fmtKml(result.baseline_kml)} km/L`} />
                <InfoRow label="Terrain factor" value={fmtPct((1 - result.terrain_factor) * 100) + ' reduction'} />
                <InfoRow label="Flat route fuel" value={`${result.flat_fuel_litres.toFixed(2)} L (${fmtCurrency(result.flat_fuel_cost)})`} />
              </Card>

              {/* Terrain stats */}
              <Card>
                <div className="section-label" style={{ marginBottom: '0.75rem' }}>Terrain data (NASA SRTM)</div>
                <InfoRow label="Start elevation" value={`${result.start_elevation_m}m`} />
                <InfoRow label="End elevation" value={`${result.end_elevation_m}m`} />
                <InfoRow label="Total climb" value={`+${result.total_elevation_gain_m.toFixed(0)}m`} strong />
                <InfoRow label="Total descent" value={`-${result.total_elevation_loss_m.toFixed(0)}m`} />
                <InfoRow label="Avg gradient" value={`${result.avg_gradient_pct}%`} />
                <InfoRow label="Max gradient" value={`${result.max_gradient_pct}%`} />
              </Card>

              {/* Disclaimer */}
              <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem', background: 'var(--amber-dim)', borderRadius: 'var(--r)', border: '1px solid rgba(245,158,11,.25)', fontSize: '0.75rem', color: '#d97706' }}>
                <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{result.disclaimer}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </PageContent>
  );
}
