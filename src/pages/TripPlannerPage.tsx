import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Save, AlertTriangle, Navigation } from 'lucide-react';
import type { FullMetadata, VehicleSpec, TripEstimateRequest, TripEstimateResponse, TerrainType, TrafficType } from '../types';
import { estimateTrip } from '../api/client';
import { vehicleStore, tripStore } from '../lib/storage';
import { fmtKml, fmtMpg, fmtCurrency, fmtPct } from '../lib/format';
import VehicleSpecForm, { defaultSpec } from '../components/VehicleSpecForm';
import { PageContent, PageHeader, Card, InfoRow, Alert, Field, Spinner, ChartTooltipStyle, Divider } from '../components/UI';

interface Props { metadata: FullMetadata; }

const TERRAIN_OPTS: { value: TerrainType; label: string; desc: string }[] = [
  { value: 'flat',        label: 'Flat',         desc: 'Highway, plains' },
  { value: 'rolling',     label: 'Rolling',      desc: 'Gentle hills' },
  { value: 'hilly',       label: 'Hilly',        desc: 'Significant gradients' },
  { value: 'mountainous', label: 'Mountainous',  desc: 'Steep climbs' },
];
const TRAFFIC_OPTS: { value: TrafficType; label: string }[] = [
  { value: 'light',    label: 'Light — free flow' },
  { value: 'moderate', label: 'Moderate — some congestion' },
  { value: 'heavy',    label: 'Heavy — stop-start' },
];

export default function TripPlannerPage({ metadata }: Props) {
  const { valid_options } = metadata;
  const savedVehicles = vehicleStore.all();

  const [vehicleSource, setVehicleSource] = useState<'saved' | 'manual'>(savedVehicles.length > 0 ? 'saved' : 'manual');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(savedVehicles[0]?.id ?? '');
  const [spec, setSpec]   = useState<VehicleSpec>(() => savedVehicles[0]?.spec ?? defaultSpec(valid_options));

  const [distance, setDistance]   = useState<number>(150);
  const [terrain,  setTerrain]    = useState<TerrainType>('flat');
  const [gradient, setGradient]   = useState<number>(0);
  const [traffic,  setTraffic]    = useState<TrafficType>('light');
  const [speed,    setSpeed]      = useState<number>(80);
  const [fuelPrice,setFuelPrice]  = useState<number>(1.80);

  const [result,  setResult]  = useState<TripEstimateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [saved,   setSaved]   = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!distance || distance < 0.1) e.distance = 'Enter a valid distance';
    if (speed < 5 || speed > 200)    e.speed    = 'Speed must be between 5 and 200 km/h';
    if (fuelPrice <= 0)              e.fuelPrice = 'Enter a valid fuel price';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function estimate() {
    if (!validate()) return;
    setLoading(true); setError(null); setResult(null); setSaved(false);
    const payload: TripEstimateRequest = {
      ...spec,
      distance_km:           distance,
      terrain,
      average_gradient_pct:  gradient,
      traffic,
      average_speed_kmh:     speed,
      fuel_price_per_litre:  fuelPrice,
    };
    try {
      setResult(await estimateTrip(payload));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Estimation failed');
    } finally { setLoading(false); }
  }

  function saveTrip() {
    if (!result) return;
    const vName = vehicleSource === 'saved'
      ? savedVehicles.find(v => v.id === selectedVehicleId)?.name ?? 'Vehicle'
      : `${spec.model_year} ${spec.vehicle_class}`;
    tripStore.add({
      id:               `t_${Date.now()}`,
      vehicle_name:     vName,
      distance_km:      result.distance_km,
      terrain,
      traffic,
      baseline_mpg:     result.baseline_mpg,
      trip_kml:         result.estimated_trip_kml,
      fuel_litres:      result.fuel_required_litres,
      fuel_cost:        result.estimated_fuel_cost,
      fuel_price_per_litre: result.fuel_price_per_litre,
      created_at:       new Date().toISOString(),
    });
    setSaved(true);
  }

  function handleSavedVehicleChange(id: string) {
    setSelectedVehicleId(id);
    const v = savedVehicles.find(sv => sv.id === id);
    if (v) setSpec({ ...v.spec });
    setResult(null); setSaved(false);
  }

  // Factor chart data
  const factorData = result ? [
    { name: 'Terrain',  factor: result.terrain_factor,  impact: (1 - result.terrain_factor) * 100 },
    { name: 'Traffic',  factor: result.traffic_factor,  impact: (1 - result.traffic_factor) * 100 },
    { name: 'Speed',    factor: result.speed_factor,    impact: (1 - result.speed_factor) * 100 },
    { name: 'Gradient', factor: result.gradient_factor, impact: (1 - result.gradient_factor) * 100 },
  ] : [];

  return (
    <PageContent>
      <PageHeader
        title="Trip Planner"
        subtitle="Estimate fuel requirements and costs for a specific route. Results are indicative — the baseline uses the trained ML model; terrain and traffic use documented adjustment factors."
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1rem', alignItems: 'start' }}>
        {/* LEFT: inputs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Vehicle */}
          <Card>
            <h3 style={{ marginBottom: '1rem' }}>Vehicle</h3>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              {(['saved', 'manual'] as const).map(opt => (
                <button key={opt} onClick={() => { setVehicleSource(opt); setResult(null); setSaved(false); }}
                  className={`btn btn-sm ${vehicleSource === opt ? 'btn-primary' : 'btn-secondary'}`}
                  disabled={opt === 'saved' && savedVehicles.length === 0}>
                  {opt === 'saved' ? 'Saved vehicle' : 'Enter manually'}
                </button>
              ))}
            </div>

            {vehicleSource === 'saved' ? (
              <Field label="Select vehicle">
                <select value={selectedVehicleId} onChange={e => handleSavedVehicleChange(e.target.value)}>
                  {savedVehicles.map(v => <option key={v.id} value={v.id}>{v.name} — {fmtMpg(v.predicted_mpg)} MPG</option>)}
                </select>
              </Field>
            ) : (
              <VehicleSpecForm value={spec} options={valid_options} onChange={v => { setSpec(v); setResult(null); setSaved(false); }} />
            )}
          </Card>

          {/* Trip details */}
          <Card>
            <h3 style={{ marginBottom: '1rem' }}>Trip Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px,1fr))', gap: '0.875rem' }}>

              <Field label="Distance (km)" required error={errors.distance}>
                <input type="number" min={0.1} max={50000} step={1} value={distance}
                  onChange={e => { setDistance(+e.target.value); setResult(null); }} />
              </Field>

              <Field label="Terrain">
                <select value={terrain} onChange={e => { setTerrain(e.target.value as TerrainType); setResult(null); }}>
                  {TERRAIN_OPTS.map(t => <option key={t.value} value={t.value}>{t.label} — {t.desc}</option>)}
                </select>
              </Field>

              <Field label={`Avg gradient — ${gradient.toFixed(0)}%`} hint="Average road slope. 0% = flat, 5–10% = hilly.">
                <input type="range" min={0} max={20} step={0.5} value={gradient}
                  onChange={e => { setGradient(+e.target.value); setResult(null); }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  <span>0%</span><span>20%</span>
                </div>
              </Field>

              <Field label="Traffic">
                <select value={traffic} onChange={e => { setTraffic(e.target.value as TrafficType); setResult(null); }}>
                  {TRAFFIC_OPTS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>

              <Field label={`Average speed — ${speed} km/h`} error={errors.speed} hint="Optimal efficiency ~85 km/h">
                <input type="range" min={20} max={160} step={5} value={speed}
                  onChange={e => { setSpeed(+e.target.value); setResult(null); }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  <span>20</span><span>160 km/h</span>
                </div>
              </Field>

              <Field label="Fuel price (per litre)" required error={errors.fuelPrice}>
                <input type="number" min={0.1} max={10} step={0.05} value={fuelPrice}
                  onChange={e => { setFuelPrice(+e.target.value); setResult(null); }} />
              </Field>
            </div>

            <Divider />
            <button className="btn btn-primary btn-lg btn-full" onClick={estimate} disabled={loading}>
              {loading ? <><Spinner /> Calculating…</> : 'Estimate Trip Fuel'}
            </button>
            {error && <div style={{ marginTop: '0.75rem' }}><Alert type="error">{error}</Alert></div>}
          </Card>
        </div>

        {/* RIGHT: results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!result && !loading && (
            <Card>
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Navigation size={28} style={{ opacity: .3, marginBottom: '0.5rem' }} />
                <p style={{ fontSize: '0.85rem' }}>Fill in the trip details and click Estimate.</p>
              </div>
            </Card>
          )}

          {result && (
            <>
              {/* Key results */}
              <Card style={{ borderLeft: '3px solid var(--orange)' }}>
                <div className="section-label" style={{ marginBottom: '0.75rem' }}>Trip estimate</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                  {[
                    { l: 'Fuel required',   v: `${result.fuel_required_litres.toFixed(2)} L`,   accent: true },
                    { l: 'Estimated cost',  v: fmtCurrency(result.estimated_fuel_cost),          accent: true },
                    { l: 'Trip efficiency', v: `${fmtKml(result.estimated_trip_kml)} km/L` },
                    { l: 'Efficiency loss', v: fmtPct(result.efficiency_loss_pct),               warn: result.efficiency_loss_pct > 20 },
                  ].map(s => (
                    <div key={s.l} style={{ padding: '0.65rem 0.75rem', background: 'var(--surface2)', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '0.15rem' }}>{s.l}</div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', color: s.accent ? 'var(--green)' : s.warn ? 'var(--amber)' : 'var(--text)' }}>{s.v}</div>
                    </div>
                  ))}
                </div>

                <InfoRow label="Baseline MPG (RF model)" value={`${fmtMpg(result.baseline_mpg)} MPG`} />
                <InfoRow label="Baseline km/L" value={`${fmtKml(result.baseline_kml)} km/L`} />
                <InfoRow label="Trip km/L" value={`${fmtKml(result.estimated_trip_kml)} km/L`} strong />
                <InfoRow label="Flat/light baseline cost" value={fmtCurrency(result.comparison_flat_light_cost)} />
                <InfoRow label="Extra cost vs flat/light" value={fmtCurrency(result.estimated_fuel_cost - result.comparison_flat_light_cost)} />

                <Divider />
                {!saved ? (
                  <button className="btn btn-secondary btn-sm" onClick={saveTrip}>
                    <Save size={13} /> Save trip
                  </button>
                ) : (
                  <Alert type="success">Trip saved to Reports.</Alert>
                )}
              </Card>

              {/* Factor breakdown chart */}
              <Card>
                <h4 style={{ marginBottom: '0.75rem' }}>Efficiency adjustment factors</h4>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={factorData} layout="vertical" margin={{ left: 10, right: 30 }}>
                    <XAxis type="number" domain={[0, 35]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                      tickFormatter={(v: number) => `${v}%`} />
                    <YAxis type="category" dataKey="name" width={65} tick={{ fill: 'var(--text-sec)', fontSize: 11 }} />
                    <Tooltip {...ChartTooltipStyle}
                      formatter={(v: unknown) => [`${Number(v).toFixed(1)}% reduction`, 'Impact']} />
                    <Bar dataKey="impact" radius={[0, 3, 3, 0]}>
                      {factorData.map((d, i) => (
                        <Cell key={i} fill={d.impact > 15 ? '#c0392b30' : d.impact > 5 ? '#b4530930' : '#1a6b3c30'}
                          stroke={d.impact > 15 ? 'var(--red)' : d.impact > 5 ? 'var(--amber)' : 'var(--green)'}
                          strokeWidth={1} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  Combined factor: {fmtPct((1 - result.combined_adjustment_factor) * 100)} total reduction
                </div>
              </Card>

              {/* Disclaimer */}
              <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem', background: 'var(--amber-bg)', borderRadius: 'var(--r)', border: '1px solid #fcd34d', fontSize: '0.775rem', color: '#92400e' }}>
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{result.disclaimer}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </PageContent>
  );
}
