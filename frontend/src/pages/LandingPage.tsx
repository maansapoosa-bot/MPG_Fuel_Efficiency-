import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, Gauge, Navigation, Calculator, Truck, ChevronRight, ArrowRight, Fuel, Map } from 'lucide-react';
import type { FullMetadata } from '../types';
import type { Page } from '../App';
import { ChartTooltipStyle } from '../components/UI';

interface Props { metadata: FullMetadata; onNavigate: (p: Page) => void; }

export default function LandingPage({ metadata, onNavigate }: Props) {
  const { metrics, dataset_summary: ds, trends, grouped_feature_importance } = metadata;
  const yearTrend = trends.by_year.filter(y => y.year >= 2000).slice(-20);

  const features = [
    { icon: <Gauge size={20} />, color: '#e8411a', bg: 'rgba(232,65,26,.1)', title: 'MPG Predictor', desc: 'Predict EPA combined MPG from 7 vehicle specifications using the trained Random Forest model.', cta: 'Predict now', page: 'predictor' as Page },
    { icon: <Navigation size={20} />, color: '#2563eb', bg: 'rgba(37,99,235,.08)', title: 'Trip Planner', desc: 'Calculate trip fuel requirements and costs with terrain, traffic, and speed adjustments.', cta: 'Plan a trip', page: 'trip' as Page },
    { icon: <Map size={20} />, color: '#0891b2', bg: 'rgba(8,145,178,.08)', title: 'Route Analysis', desc: 'Real elevation data from NASA SRTM — accurate terrain-based fuel estimates for any route.', cta: 'Analyse route', page: 'route' as Page },
    { icon: <Calculator size={20} />, color: '#16a34a', bg: 'rgba(22,163,74,.08)', title: 'Cost Calculator', desc: 'Estimate annual fuel expenditure and compare costs at different fuel efficiencies.', cta: 'Calculate', page: 'calculator' as Page },
    { icon: <Truck size={20} />, color: '#7c3aed', bg: 'rgba(124,58,237,.08)', title: 'Fleet Insights', desc: 'Compare fuel efficiency across your fleet and identify high-consumption vehicles.', cta: 'View fleet', page: 'fleet' as Page },
  ];

  const COLORS = ['#e8411a','#2563eb','#16a34a','#7c3aed','#d97706','#0891b2','#ec4899'];

  return (
    <div>
      {/* ── Hero with real car image ─────────────────────────── */}
      <section className="hero">
        <div className="hero-bg-img" />
        <div className="hero-bg-gradient" />

        {/* Right side — car image */}
        <div style={{
          position: 'absolute', right: 0, top: 0, bottom: 0, width: '50%',
          backgroundImage: 'url(https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=80&auto=format&fit=crop)',
          backgroundSize: 'cover', backgroundPosition: 'center',
          maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,.6) 30%, rgba(0,0,0,.85) 100%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,.6) 30%, rgba(0,0,0,.85) 100%)',
        }} />

        <div className="hero-content" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'center' }}>
          {/* Left text */}
          <div>
            <div className="hero-eyebrow">
              <TrendingUp size={12} /> Fuel Costs Are Rising
            </div>
            <h1 className="hero-title">
              Are You Tracking<br />
              <span className="accent">Every Drop?</span>
            </h1>
            <p className="hero-subtitle">
              Predict vehicle fuel efficiency from specifications using a Random Forest model
              trained on {ds.conventional_records.toLocaleString()} EPA vehicles.
            </p>

            <div className="feature-pills">
              <span className="pill pill-orange"><Gauge size={12} /> Model Year</span>
              <span className="pill pill-blue"><span>⚙</span> Displacement</span>
              <span className="pill pill-green"><Fuel size={12} /> Fuel Type</span>
              <span className="pill pill-purple"><span>≡</span> Cylinders</span>
            </div>

            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={() => onNavigate('predictor')}
                style={{ fontSize: '0.9rem', padding: '0.75rem 1.75rem' }}>
                Predict MPG <ArrowRight size={15} />
              </button>
              <button className="btn btn-lg" onClick={() => onNavigate('trip')}
                style={{ background: 'rgba(255,255,255,.1)', color: '#e2e8f0', border: '1px solid rgba(255,255,255,.2)', fontSize: '0.9rem', padding: '0.75rem 1.75rem' }}>
                Trip Planner
              </button>
            </div>

            <div className="hero-metrics">
              {[
                { label: 'R² Score', val: metrics.r2.toFixed(3) },
                { label: 'MAE', val: `±${metrics.mae.toFixed(2)} MPG` },
                { label: 'Within ±2 MPG', val: `${metrics.within_2_mpg_pct}%` },
              ].map(m => (
                <div key={m.label} className="hero-metric">
                  <ChevronRight size={12} />
                  <strong>{m.val}</strong>
                  <span>· {m.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right — decorative stat card over the car image */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{
              background: 'rgba(255,255,255,.07)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,.12)',
              borderRadius: 16, padding: '1.5rem', width: 240,
            }}>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.1em', marginBottom: '1rem' }}>Model accuracy</div>
              {[
                { l: 'R² Score', v: metrics.r2.toFixed(4), color: '#e8411a' },
                { l: 'Mean Abs. Error', v: `${metrics.mae.toFixed(3)} MPG`, color: '#60a5fa' },
                { l: 'Within ±2 MPG', v: `${metrics.within_2_mpg_pct}%`, color: '#4ade80' },
                { l: 'Within ±3 MPG', v: `${metrics.within_3_mpg_pct}%`, color: '#4ade80' },
                { l: 'Training data', v: ds.train_records.toLocaleString(), color: '#a78bfa' },
              ].map(s => (
                <div key={s.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid rgba(255,255,255,.07)', fontSize: '0.8rem' }}>
                  <span style={{ color: '#94a3b8' }}>{s.l}</span>
                  <span style={{ fontWeight: 700, color: s.color }}>{s.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats strip ─────────────────────────────────────────── */}
      <div className="stats-strip">
        <div className="stats-strip-inner">
          {[
            { val: ds.conventional_records.toLocaleString(), label: 'EPA Vehicles' },
            { val: metrics.r2.toFixed(3),                    label: 'R² Score' },
            { val: `${metrics.within_2_mpg_pct}%`,           label: 'Within ±2 MPG' },
            { val: `${ds.min_combined_mpg}–${ds.max_combined_mpg}`, label: 'MPG Range' },
            { val: `±${metrics.mae.toFixed(2)}`,             label: 'Avg Error (MPG)' },
          ].map(s => (
            <div key={s.label} className="strip-stat">
              <div className="strip-stat-value">{s.val}</div>
              <div className="strip-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Features grid with image banner ─────────────────────── */}
      <section style={{ background: 'var(--bg)', padding: '4rem 2rem' }}>
        <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto' }}>

          {/* Section header with background image */}
          <div style={{
            position: 'relative', borderRadius: 12, overflow: 'hidden',
            marginBottom: '2rem', padding: '2rem',
            background: '#111827',
          }}>
            <div style={{
              position: 'absolute', inset: 0,
              backgroundImage: 'url(https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=70&auto=format&fit=crop)',
              backgroundSize: 'cover', backgroundPosition: 'center 60%',
              opacity: 0.2,
            }} />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="cluster-label" style={{ color: '#fb923c', marginBottom: '0.4rem' }}>Platform features</div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-.02em', color: '#f8fafc' }}>
                Everything you need to manage fuel costs
              </h2>
            </div>
          </div>

          <div className="features-grid">
            {features.map(f => (
              <div key={f.page} className="feature-cell" onClick={() => onNavigate(f.page)}>
                <div className="feature-icon" style={{ background: f.bg, color: f.color }}>
                  {f.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.3rem', color: 'var(--text)' }}>{f.title}</div>
                  <p style={{ fontSize: '0.82rem', lineHeight: 1.6 }}>{f.desc}</p>
                </div>
                <div style={{ fontSize: '0.78rem', color: f.color, fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: 'auto' }}>
                  {f.cta} <ArrowRight size={12} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trend chart with fuel pump image ────────────────────── */}
      <section style={{ background: 'var(--bg-alt)', padding: '4rem 2rem' }}>
        <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto' }}>

          {/* Two column: chart + fuel pump image */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem', alignItems: 'start', marginBottom: '1.5rem' }}>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <div className="cluster-label" style={{ marginBottom: '0.25rem' }}>EPA Fleet trend</div>
                  <h3>Average MPG by Model Year</h3>
                  <p style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>2000–present, conventional-fuel vehicles</p>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  {[
                    { l: '2000', v: `${yearTrend[0]?.avg_mpg.toFixed(1)} MPG` },
                    { l: 'Latest', v: `${yearTrend[yearTrend.length-1]?.avg_mpg.toFixed(1)} MPG` },
                  ].map(s => (
                    <div key={s.l} style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.l}</div>
                      <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>{s.v}</div>
                    </div>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={yearTrend} margin={{ left: -10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="year" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickCount={6} />
                  <YAxis domain={['auto', 'auto']} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip {...ChartTooltipStyle} formatter={(v: unknown) => [`${Number(v).toFixed(1)} MPG`, 'Avg MPG']} />
                  <Line type="monotone" dataKey="avg_mpg" stroke="var(--orange)" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Fuel pump image card */}
            <div style={{
              borderRadius: 12, overflow: 'hidden', position: 'relative', minHeight: 320,
              backgroundImage: 'url(https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&q=80&auto=format&fit=crop)',
              backgroundSize: 'cover', backgroundPosition: 'center',
              boxShadow: '0 4px 16px rgba(15,23,42,.12)',
            }}>
              <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, rgba(10,15,30,.85) 0%, rgba(10,15,30,.2) 60%, transparent 100%)',
              }} />
              <div style={{ position: 'absolute', bottom: '1.25rem', left: '1.25rem', right: '1.25rem' }}>
                <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.1em', marginBottom: '0.3rem' }}>Dataset source</div>
                <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.95rem' }}>EPA Fuel Economy Data</div>
                <div style={{ color: '#94a3b8', fontSize: '0.78rem', marginTop: '0.2rem' }}>
                  {ds.conventional_records.toLocaleString()} vehicles · 1984–2027
                </div>
              </div>
            </div>
          </div>

          {/* Feature importance */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h3>What drives fuel efficiency?</h3>
                <p style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>Grouped feature importance from the trained model</p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('predictor')}>
                Try the predictor <ArrowRight size={12} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: '1rem' }}>
              {grouped_feature_importance.map((f, i) => (
                <div key={f.feature}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.775rem', marginBottom: '0.3rem' }}>
                    <span style={{ color: 'var(--text-sec)' }}>{f.feature}</span>
                    <span style={{ fontWeight: 700, color: 'var(--text)' }}>{f.percentage.toFixed(1)}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${f.percentage}%`, background: COLORS[i % COLORS.length] }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Bottom CTA with highway image ───────────────────────── */}
      <section style={{ position: 'relative', background: '#0f172a', padding: '5rem 2rem', textAlign: 'center', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'url(https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1400&q=70&auto=format&fit=crop)',
          backgroundSize: 'cover', backgroundPosition: 'center',
          opacity: 0.15,
        }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 520, margin: '0 auto' }}>
          <div className="cluster-label" style={{ color: '#fb923c', marginBottom: '0.75rem' }}>Get started</div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-.03em', marginBottom: '0.75rem', color: '#f8fafc' }}>
            Know your vehicle's real fuel cost
          </h2>
          <p style={{ color: '#64748b', marginBottom: '2rem', fontSize: '0.95rem' }}>
            Trained on {ds.conventional_records.toLocaleString()} EPA vehicles.
            Accurate to ±{metrics.mae.toFixed(2)} MPG on average.
          </p>
          <div style={{ display: 'flex', gap: '0.875rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-lg" onClick={() => onNavigate('predictor')}
              style={{ padding: '0.75rem 2rem', fontSize: '0.95rem' }}>
              Predict MPG <ArrowRight size={15} />
            </button>
            <button className="btn btn-lg" onClick={() => onNavigate('route')}
              style={{ background: 'rgba(255,255,255,.08)', color: '#cbd5e1', border: '1px solid rgba(255,255,255,.15)', padding: '0.75rem 2rem', fontSize: '0.95rem' }}>
              Route Analysis
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
