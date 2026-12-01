import { useMemo } from 'react';
import { LineChart, Line, CartesianGrid, Tooltip, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { ArrowRight, Gauge, Navigation, TrendingUp, Fuel, DollarSign } from 'lucide-react';
import type { FullMetadata } from '../types';
import type { Page } from '../App';
import { vehicleStore, tripStore } from '../lib/storage';
import { mpgToKml, fmtMpg, fmtKml, fmtCurrency, efficiencyLabel } from '../lib/format';
import { PageContent, PageHeader, Card, StatBlock, Badge, EmptyState, ChartTooltipStyle } from '../components/UI';

interface Props { metadata: FullMetadata; onNavigate: (p: Page) => void; }

export default function OverviewPage({ metadata, onNavigate }: Props) {
  const vehicles  = vehicleStore.all();
  const trips     = tripStore.all();
  const { dataset_summary: ds, metrics, trends } = metadata;

  const avgMpg = useMemo(() => {
    if (!vehicles.length) return ds.avg_combined_mpg;
    return vehicles.reduce((s, v) => s + v.predicted_mpg, 0) / vehicles.length;
  }, [vehicles, ds.avg_combined_mpg]);

  const recentTripCost = useMemo(() => {
    if (!trips.length) return null;
    return trips.slice(0, 5).reduce((s, t) => s + t.fuel_cost, 0);
  }, [trips]);

  const yearTrend = trends.by_year.filter(y => y.year >= 2005).slice(-15);

  return (
    <PageContent>
      <PageHeader
        title="Overview"
        subtitle="Your fuel efficiency intelligence dashboard."
        actions={
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('predictor')}>
            New Prediction <ArrowRight size={13} />
          </button>
        }
      />

      {/* Quick actions */}
      <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
        {[
          { icon: <Gauge size={18} />, title: 'Predict MPG', desc: 'Get an instant fuel efficiency estimate for any vehicle.', page: 'predictor' as Page, cta: 'Open predictor' },
          { icon: <Navigation size={18} />, title: 'Plan a Trip', desc: 'Estimate fuel cost for a route with terrain and traffic.', page: 'trip' as Page, cta: 'Plan trip' },
          { icon: <TrendingUp size={18} />, title: 'Compare Vehicles', desc: 'Side-by-side efficiency and cost comparison.', page: 'predictor' as Page, cta: 'Compare' },
        ].map(c => (
          <button key={c.title} className="card" onClick={() => onNavigate(c.page)}
            style={{ textAlign: 'left', cursor: 'pointer', border: '1px solid var(--border)', transition: 'box-shadow .12s, border-color .12s' }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--green)'; el.style.boxShadow = '0 2px 8px rgba(26,107,60,.1)'; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border)'; el.style.boxShadow = ''; }}>
            <div style={{ color: 'var(--orange)', marginBottom: '0.6rem' }}>{c.icon}</div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.2rem', color: 'var(--text)' }}>{c.title}</div>
            <p style={{ fontSize: '0.8rem', marginBottom: '0.75rem' }}>{c.desc}</p>
            <span style={{ fontSize: '0.78rem', color: 'var(--orange)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              {c.cta} <ArrowRight size={12} />
            </span>
          </button>
        ))}
      </div>

      {/* Key stats */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="section-label" style={{ marginBottom: '1rem' }}>Model performance</div>
        <div className="grid-4">
          <StatBlock label="R² Score"       value={metrics.r2.toFixed(3)}     sub="Variance explained" />
          <StatBlock label="Avg Error"      value={`±${metrics.mae.toFixed(2)} MPG`} sub="Mean absolute error" />
          <StatBlock label="Within ±2 MPG" value={`${metrics.within_2_mpg_pct}%`}   sub="Of all predictions" accent />
          <StatBlock label="Training set"   value={ds.train_records.toLocaleString()} sub="EPA vehicles" />
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
        {/* My vehicles summary */}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
            <h3>My Vehicles</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('vehicles')}>
              View all <ArrowRight size={12} />
            </button>
          </div>
          {vehicles.length === 0 ? (
            <EmptyState
              icon={<Fuel size={28} />}
              message="No saved vehicles yet. Run a prediction to add one."
              action={
                <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('predictor')}>
                  Predict a vehicle
                </button>
              }
            />
          ) : (
            <div>
              {vehicles.slice(0, 4).map(v => {
                const eff = efficiencyLabel(v.predicted_mpg);
                return (
                  <div key={v.id} className="info-row">
                    <span className="lbl" style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 500, color: 'var(--text)', fontSize: '0.85rem' }}>{v.name}</span>
                      <span style={{ fontSize: '0.72rem' }}>{v.spec.model_year} · {v.spec.vehicle_class}</span>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="val">{fmtMpg(v.predicted_mpg)} MPG</span>
                      <Badge cls={eff.cls}>{eff.label}</Badge>
                    </span>
                  </div>
                );
              })}
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Average: {fmtMpg(avgMpg)} MPG ({fmtKml(mpgToKml(avgMpg))} km/L)
              </div>
            </div>
          )}
        </Card>

        {/* Recent trips */}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
            <h3>Recent Trips</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('reports')}>
              All reports <ArrowRight size={12} />
            </button>
          </div>
          {trips.length === 0 ? (
            <EmptyState
              icon={<Navigation size={28} />}
              message="No trip estimates yet. Use the Trip Planner to get started."
              action={
                <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('trip')}>
                  Plan a trip
                </button>
              }
            />
          ) : (
            <div>
              {trips.slice(0, 4).map(t => (
                <div key={t.id} className="info-row">
                  <span className="lbl" style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 500, color: 'var(--text)', fontSize: '0.85rem' }}>{t.vehicle_name}</span>
                    <span style={{ fontSize: '0.72rem' }}>{t.distance_km.toLocaleString()} km · {t.terrain}</span>
                  </span>
                  <span className="val">{fmtCurrency(t.fuel_cost)}</span>
                </div>
              ))}
              {recentTripCost !== null && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Last 5 trips: {fmtCurrency(recentTripCost)} total fuel cost
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Efficiency trend */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h3>Fleet MPG Trend</h3>
            <p style={{ fontSize: '0.78rem', marginTop: '0.1rem' }}>EPA average combined MPG by model year (2005–present)</p>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            {[
              { label: 'Avg (2005)', value: fmtMpg(yearTrend[0]?.avg_mpg ?? 0) },
              { label: 'Avg (latest)', value: fmtMpg(yearTrend[yearTrend.length - 1]?.avg_mpg ?? 0) },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.label}</div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text)' }}>{s.value}</div>
              </div>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={yearTrend} margin={{ left: -10, right: 10, bottom: 0, top: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="year" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickCount={6} />
            <YAxis domain={['auto', 'auto']} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <Tooltip {...ChartTooltipStyle} formatter={(v: unknown) => [`${Number(v).toFixed(1)} MPG`, 'Avg MPG']} />
            <Line type="monotone" dataKey="avg_mpg" stroke="var(--orange)" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Dataset note */}
      <div style={{ marginTop: '1.5rem', padding: '0.75rem 1rem', background: 'var(--surface2)', borderRadius: 'var(--r)', border: '1px solid var(--border)', fontSize: '0.775rem', color: 'var(--text-muted)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <DollarSign size={13} style={{ flexShrink: 0 }} />
        Model trained on EPA Fuel Economy data ({ds.conventional_records.toLocaleString()} conventional-fuel vehicles, 1984–2027). Predictions use a tuned Random Forest Regressor (R² {metrics.r2.toFixed(3)}).
      </div>
    </PageContent>
  );
}
