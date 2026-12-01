import { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Cell,
} from 'recharts';
import { Save, RefreshCw } from 'lucide-react';
import type { FullMetadata, VehicleSpec, PredictResponse } from '../types';
import { predictMpg } from '../api/client';
import { vehicleStore, type SavedVehicle } from '../lib/storage';
import { mpgToKml, fmtMpg, fmtKml, efficiencyLabel } from '../lib/format';
import VehicleSpecForm, { defaultSpec } from '../components/VehicleSpecForm';
import { PageContent, PageHeader, Card, InfoRow, Alert, Badge, Spinner, ChartTooltipStyle } from '../components/UI';

interface Props { metadata: FullMetadata; }

// Shorten long EPA vehicle class names for display
function shortName(n: string): string {
  return n
    .replace('Special Purpose Vehicle', 'Spec. Purpose')
    .replace('Standard Pickup Trucks', 'Std Pickup')
    .replace('Small Pickup Trucks', 'Sm Pickup')
    .replace('Standard Sport Utility Vehicle', 'Std SUV')
    .replace('Small Sport Utility Vehicle', 'Sm SUV')
    .replace('Minicompact', 'Minicomp.')
    .replace('Subcompact', 'Subcomp.')
    .replace('Two Seaters', 'Two Seater')
    .replace(' Cars', '')
    .replace(' Wagon', ' Wgn')
    .replace(' Type', '')
    .replace(' 4WD', ' 4WD')
    .replace(' 2WD', ' 2WD')
    .replace(' AWD', ' AWD')
    .trim();
}

export default function PredictorPage({ metadata }: Props) {
  const { valid_options, sample_vehicles, metrics, dataset_summary: ds, grouped_feature_importance } = metadata;

  const [spec, setSpec]         = useState<VehicleSpec>(() => defaultSpec(valid_options));
  const [result, setResult]     = useState<PredictResponse | null>(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [saveName, setSaveName] = useState('');
  const [saved, setSaved]       = useState(false);

  async function predict() {
    setLoading(true); setError(null); setResult(null); setSaved(false);
    try {
      const r = await predictMpg(spec);
      setResult(r);
      setSaveName(`${spec.model_year} ${shortName(spec.vehicle_class)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Prediction failed');
    } finally { setLoading(false); }
  }

  function saveVehicle() {
    if (!result || !saveName.trim()) return;
    const v: SavedVehicle = {
      id: `v_${Date.now()}`,
      name: saveName.trim(),
      spec,
      predicted_mpg: result.predicted_combined_mpg,
      saved_at: new Date().toISOString(),
    };
    vehicleStore.add(v);
    setSaved(true);
  }

  function loadPreset(idx: number) {
    setSpec({ ...sample_vehicles[idx].specs });
    setResult(null); setSaved(false);
  }

  const mpg = result?.predicted_combined_mpg ?? 0;
  const kml = mpgToKml(mpg);
  const eff = efficiencyLabel(mpg);

  // Top 12 classes sorted by avg MPG descending, with shortened names
  const compData = metadata.trends.by_vehicle_class
    .map(c => ({ full: c.vehicle_class, name: shortName(c.vehicle_class), avg: c.avg_mpg }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 12);

  // Determine which bar matches the selected vehicle class
  const selectedClass = shortName(spec.vehicle_class);

  return (
    <PageContent>
      <PageHeader
        title="Vehicle MPG Predictor"
        subtitle="Enter vehicle specifications to get a predicted EPA-style combined fuel economy estimate from the trained Random Forest model."
      />

      {/* Presets */}
      <Card style={{ marginBottom: '1rem' }}>
        <div className="section-label" style={{ marginBottom: '0.6rem' }}>Quick load — real EPA vehicles</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {sample_vehicles.map((v, i) => (
            <button key={i} className="btn btn-secondary btn-sm" onClick={() => loadPreset(i)}>
              {v.label}
              <span style={{ color: 'var(--orange)', fontWeight: 600, marginLeft: 4 }}>{v.actual_combined_mpg} mpg</span>
            </button>
          ))}
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 290px', gap: '1rem', alignItems: 'start' }}>

        {/* ── Left column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Spec form */}
          <Card>
            <h3 style={{ marginBottom: '1rem' }}>Vehicle Specifications</h3>
            <VehicleSpecForm
              value={spec}
              options={valid_options}
              onChange={v => { setSpec(v); setResult(null); setSaved(false); }}
              disabled={loading}
            />
            <hr className="divider" />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={predict} disabled={loading}>
                {loading ? <><Spinner /> Predicting…</> : 'Predict MPG'}
              </button>
              <button className="btn btn-secondary" title="Reset"
                onClick={() => { setSpec(defaultSpec(valid_options)); setResult(null); setSaved(false); }}
                disabled={loading}>
                <RefreshCw size={15} />
              </button>
            </div>
            {error && <div style={{ marginTop: '0.75rem' }}><Alert type="error">{error}</Alert></div>}
          </Card>

          {/* Result card */}
          {result && (
            <Card style={{ borderLeft: '3px solid var(--orange)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div>
                  <div className="section-label">Predicted combined MPG</div>
                  <div style={{ fontSize: '3.5rem', fontWeight: 900, letterSpacing: '-.04em', color: 'var(--orange)', lineHeight: 1, marginTop: '0.15rem' }}>
                    {fmtMpg(mpg)}
                  </div>
                  <div style={{ fontSize: '0.95rem', color: 'var(--text-sec)', marginTop: '0.3rem' }}>
                    {fmtKml(kml)} km/L
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                  <Badge cls={eff.cls}>{eff.label}</Badge>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                    vs fleet avg {ds.avg_combined_mpg.toFixed(1)} MPG
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                {[
                  { l: 'Est. City',    v: `~${Math.round(mpg * 0.88)}` },
                  { l: 'Combined',     v: fmtMpg(mpg) },
                  { l: 'Est. Hwy',     v: `~${Math.round(mpg * 1.14)}` },
                ].map(c => (
                  <div key={c.l} style={{
                    padding: '0.6rem 0.5rem', background: 'var(--surface2)',
                    borderRadius: 'var(--r)', textAlign: 'center',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: '0.2rem' }}>{c.l}</div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>{c.v}</div>
                  </div>
                ))}
              </div>

              <Alert type="info">
                EPA-model estimate. City/highway splits are approximate. Real-world mileage varies by driving conditions.
              </Alert>

              <hr className="divider" />

              {!saved ? (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    value={saveName}
                    onChange={e => setSaveName(e.target.value)}
                    placeholder="Name this vehicle…"
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-secondary" onClick={saveVehicle} disabled={!saveName.trim()}>
                    <Save size={14} /> Save
                  </button>
                </div>
              ) : (
                <Alert type="success">Saved to My Vehicles.</Alert>
              )}
            </Card>
          )}

          {/* Class comparison — top 12 vertical bar chart */}
          <Card>
            <div style={{ marginBottom: '1rem' }}>
              <h3>MPG by vehicle class — top 12</h3>
              <p style={{ fontSize: '0.78rem', marginTop: '0.2rem', color: 'var(--text-muted)' }}>
                EPA combined average · {result ? 'your prediction shown as reference line' : 'select a vehicle class to compare'}
              </p>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={compData}
                margin={{ top: 8, right: 16, bottom: 60, left: 0 }}
              >
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                  angle={-40}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  domain={[0, 50]}
                  label={{ value: 'MPG', angle: -90, position: 'insideLeft', fill: 'var(--text-muted)', fontSize: 11, offset: 8 }}
                />
                <Tooltip
                  {...ChartTooltipStyle}
                  formatter={(v: unknown) => [`${Number(v).toFixed(1)} MPG`, 'Avg MPG']}
                />
                {result && (
                  <ReferenceLine
                    y={mpg}
                    stroke="var(--orange)"
                    strokeDasharray="5 3"
                    strokeWidth={2}
                    label={{
                      value: `${fmtMpg(mpg)} MPG (your vehicle)`,
                      position: 'insideTopRight',
                      fill: 'var(--orange)',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  />
                )}
                <Bar dataKey="avg" radius={[3, 3, 0, 0]}>
                  {compData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.name === selectedClass ? 'var(--orange)' : 'rgba(232,65,26,.2)'}
                      stroke={entry.name === selectedClass ? 'var(--orange)' : 'rgba(232,65,26,.4)'}
                      strokeWidth={entry.name === selectedClass ? 1.5 : 0.5}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* ── Right sidebar ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Card>
            <h4 style={{ marginBottom: '0.875rem' }}>Model accuracy</h4>
            <InfoRow label="R² Score"          value={metrics.r2.toFixed(4)} />
            <InfoRow label="Mean abs. error"   value={`${metrics.mae.toFixed(3)} MPG`} />
            <InfoRow label="Within ±2 MPG"     value={`${metrics.within_2_mpg_pct}%`} strong />
            <InfoRow label="Within ±3 MPG"     value={`${metrics.within_3_mpg_pct}%`} />
            <InfoRow label="Training vehicles" value={ds.train_records.toLocaleString()} />
            <InfoRow label="MPG range"         value={`${ds.min_combined_mpg}–${ds.max_combined_mpg}`} />
          </Card>

          <Card>
            <h4 style={{ marginBottom: '0.875rem' }}>Feature importance</h4>
            {grouped_feature_importance.map((f, i) => {
              const colors = ['#e8411a','#3b82f6','#22c55e','#a78bfa','#f59e0b','#ec4899','#06b6d4'];
              return (
                <div key={f.feature} style={{ marginBottom: i < grouped_feature_importance.length - 1 ? '0.75rem' : 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.775rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--text-sec)' }}>{f.feature}</span>
                    <span style={{ fontWeight: 700, color: 'var(--text)' }}>{f.percentage.toFixed(1)}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${f.percentage}%`, background: colors[i % colors.length] }} />
                  </div>
                </div>
              );
            })}
          </Card>

          {/* Result breakdown when available */}
          {result && (
            <Card style={{ background: 'var(--surface2)', border: '1px solid var(--border2)' }}>
              <h4 style={{ marginBottom: '0.875rem' }}>Your vehicle vs fleet</h4>
              <div style={{ textAlign: 'center', padding: '0.75rem 0', marginBottom: '0.75rem' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: '0.3rem' }}>
                  vs avg ({ds.avg_combined_mpg.toFixed(1)} MPG)
                </div>
                <div style={{
                  fontSize: '1.5rem', fontWeight: 800,
                  color: mpg > ds.avg_combined_mpg ? 'var(--green)' : 'var(--red)',
                }}>
                  {mpg > ds.avg_combined_mpg ? '+' : ''}{(mpg - ds.avg_combined_mpg).toFixed(1)} MPG
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {mpg > ds.avg_combined_mpg ? 'above average' : 'below average'}
                </div>
              </div>
              <InfoRow label="Your prediction" value={`${fmtMpg(mpg)} MPG`} strong />
              <InfoRow label="Fleet average"   value={`${ds.avg_combined_mpg.toFixed(1)} MPG`} />
              <InfoRow label="Best class avg"  value={`${compData[0]?.avg.toFixed(1) ?? '—'} MPG`} />
            </Card>
          )}
        </div>
      </div>
    </PageContent>
  );
}
