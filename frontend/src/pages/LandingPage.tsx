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
    {
      icon: <Gauge size={20} />,
      color: '#e8411a',
      bg: 'rgba(232,65,26,.12)',
      title: 'MPG Predictor',
      desc: 'Get an instant EPA-style combined MPG estimate for any vehicle using our trained Random Forest model.',
      cta: 'Predict now',
      page: 'predictor' as Page,
    },
    {
      icon: <Navigation size={20} />,
      color: '#3b82f6',
      bg: 'rgba(59,130,246,.12)',
      title: 'Trip Planner',
      desc: 'Calculate trip fuel requirements and costs with terrain, traffic, and speed adjustments.',
      cta: 'Plan a trip',
      page: 'trip' as Page,
    },
    {
      icon: <Calculator size={20} />,
      color: '#22c55e',
      bg: 'rgba(34,197,94,.12)',
      title: 'Cost Calculator',
      desc: 'Estimate annual fuel expenditure and compare costs at different fuel efficiencies.',
      cta: 'Calculate',
      page: 'calculator' as Page,
    },
    {
      icon: <Truck size={20} />,
      color: '#a78bfa',
      bg: 'rgba(139,92,246,.12)',
      title: 'Fleet Insights',
      desc: 'Compare fuel efficiency across your fleet and identify high-consumption vehicles.',
      cta: 'View fleet',
      page: 'fleet' as Page,
    },
    {
      icon: <Map size={20} />,
      color: '#06b6d4',
      bg: 'rgba(6,182,212,.12)',
      title: 'Route Analysis',
      desc: 'Enter any two cities to get real elevation data, terrain statistics, and accurate fuel estimates.',
      cta: 'Analyse route',
      page: 'route' as Page,
    },
  ];

  return (
    <div>
      {/* ── Hero ────────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-bg" />
        <div className="hero-content">
          <div className="hero-eyebrow">
            <TrendingUp size={12} /> Fuel Costs Are Rising
          </div>

          <h1 className="hero-title">
            Are You Tracking<br />
            <span className="accent">Every Drop?</span>
          </h1>

          <p className="hero-subtitle">
            Unmonitored fuel usage drains your budget fast. AutoMPG predicts vehicle
            fuel consumption using a trained Random Forest model — just enter your
            vehicle specifications.
          </p>

          {/* Feature pills */}
          <div className="feature-pills">
            <span className="pill pill-orange">
              <Gauge size={12} /> Model Year · Year
            </span>
            <span className="pill pill-blue">
              <span style={{ fontSize: '0.7rem' }}>⚙</span> Displacement · Litres
            </span>
            <span className="pill pill-green">
              <span style={{ fontSize: '0.7rem' }}>≡</span> Cylinders · Count
            </span>
            <span className="pill pill-purple">
              <Fuel size={12} /> Fuel Type
            </span>
          </div>

          {/* CTAs */}
          <div className="hero-actions">
            <button className="btn btn-primary btn-xl" onClick={() => onNavigate('predictor')}>
              Predict Fuel Consumption <ArrowRight size={16} />
            </button>
            <button className="btn btn-outline btn-xl" onClick={() => onNavigate('trip')} style={{ color: '#ccc', borderColor: '#444' }}>
              Trip Planner
            </button>
          </div>

          {/* Model metrics strip */}
          <div className="hero-metrics">
            {[
              { icon: <ChevronRight size={13} />, label: 'R² Score', val: metrics.r2.toFixed(3) },
              { icon: <ChevronRight size={13} />, label: 'MAE', val: `${metrics.mae.toFixed(3)} MPG` },
              { icon: <ChevronRight size={13} />, label: 'Within ±2 MPG', val: `${metrics.within_2_mpg_pct}%` },
              { icon: <ChevronRight size={13} />, label: 'Training Vehicles', val: ds.train_records.toLocaleString() },
            ].map(m => (
              <div key={m.label} className="hero-metric">
                {m.icon}
                <strong>{m.val}</strong>
                <span>· {m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats strip ─────────────────────────────────────────── */}
      <div className="stats-strip">
        <div className="stats-strip-inner">
          {[
            { val: ds.conventional_records.toLocaleString(),         label: 'EPA Vehicles' },
            { val: `${metrics.r2.toFixed(3)}`,                       label: 'R² Accuracy' },
            { val: `${metrics.within_2_mpg_pct}%`,                   label: 'Within ±2 MPG' },
            { val: `${ds.min_combined_mpg}–${ds.max_combined_mpg}`,  label: 'MPG Range' },
            { val: `±${metrics.mae.toFixed(2)}`,                      label: 'Avg Error (MPG)' },
          ].map(s => (
            <div key={s.label} className="strip-stat">
              <div className="strip-stat-value">{s.val}</div>
              <div className="strip-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Features grid ───────────────────────────────────────── */}
      <section className="features-section">
        <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto' }}>
          <div style={{ marginBottom: '2rem' }}>
            <div className="cluster-label">What you can do</div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-.02em', marginTop: '0.3rem' }}>
              Fuel intelligence, end to end
            </h2>
          </div>
          <div className="features-grid">
            {features.map(f => (
              <div key={f.page} className="feature-cell" onClick={() => onNavigate(f.page)}>
                <div className="feature-icon" style={{ background: f.bg, color: f.color }}>
                  {f.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.3rem' }}>{f.title}</div>
                  <p style={{ fontSize: '0.82rem', lineHeight: 1.6, color: 'var(--text-sec)' }}>{f.desc}</p>
                </div>
                <div style={{ fontSize: '0.8rem', color: f.color, fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: 'auto' }}>
                  {f.cta} <ArrowRight size={12} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trend chart section ──────────────────────────────────── */}
      <section className="cluster-section">
        <div className="cluster-header">
          <div className="cluster-label">Instrument Cluster</div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-.02em', marginTop: '0.3rem', maxWidth: 480 }}>
            EPA Fleet Fuel Economy Trend
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.4rem', maxWidth: 500 }}>
            Average combined MPG across all EPA conventional-fuel vehicles from 2000 to present.
            Fuel efficiency has improved steadily — but individual vehicles vary widely.
          </p>
        </div>
        <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '2rem' }}>
                {[
                  { l: '2000 avg', v: `${yearTrend[0]?.avg_mpg.toFixed(1) ?? '—'} MPG` },
                  { l: 'Latest avg', v: `${yearTrend[yearTrend.length-1]?.avg_mpg.toFixed(1) ?? '—'} MPG` },
                  { l: 'Dataset avg', v: `${ds.avg_combined_mpg.toFixed(1)} MPG` },
                ].map(s => (
                  <div key={s.l}>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.07em' }}>{s.l}</div>
                    <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text)' }}>{s.v}</div>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('predictor')}>
                Predict your vehicle <ArrowRight size={12} />
              </button>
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

          {/* Feature importance */}
          <div className="card" style={{ marginTop: '1rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <h3>What drives fuel efficiency?</h3>
              <p style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>Relative importance of each input feature in the trained model</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: '1rem' }}>
              {grouped_feature_importance.map((f, i) => {
                const colors = ['#e8411a','#3b82f6','#22c55e','#a78bfa','#f59e0b','#ec4899','#06b6d4'];
                return (
                  <div key={f.feature}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.775rem', marginBottom: '0.3rem' }}>
                      <span style={{ color: 'var(--text-sec)' }}>{f.feature}</span>
                      <span style={{ fontWeight: 700, color: 'var(--text)' }}>{f.percentage.toFixed(1)}%</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${f.percentage}%`, background: colors[i % colors.length] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA bottom ──────────────────────────────────────────── */}
      <section style={{ background: 'var(--bg)', padding: '4rem 2rem', textAlign: 'center' }}>
        <div style={{ maxWidth: 500, margin: '0 auto' }}>
          <div className="cluster-label" style={{ marginBottom: '0.75rem' }}>Get started</div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 900, letterSpacing: '-.03em', marginBottom: '0.75rem' }}>
            Know your vehicle's fuel cost
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
            Trained on {ds.conventional_records.toLocaleString()} EPA vehicles.
            Predictions accurate to ±{metrics.mae.toFixed(2)} MPG on average.
          </p>
          <div style={{ display: 'flex', gap: '0.875rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-xl" onClick={() => onNavigate('predictor')}>
              Predict MPG <ArrowRight size={16} />
            </button>
            <button className="btn btn-outline btn-xl" onClick={() => onNavigate('trip')} style={{ borderColor: 'var(--border2)', color: 'var(--text-sec)' }}>
              Plan a trip
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
