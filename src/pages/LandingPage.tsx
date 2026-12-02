import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, Gauge, Navigation, Calculator, Truck, ArrowRight, Fuel, Map, Zap, Shield, BarChart2 } from 'lucide-react';
import type { FullMetadata } from '../types';
import type { Page } from '../App';
import { ChartTooltipStyle } from '../components/UI';

interface Props { metadata: FullMetadata; onNavigate: (p: Page) => void; }

export default function LandingPage({ metadata, onNavigate }: Props) {
  const { metrics, dataset_summary: ds, trends, grouped_feature_importance } = metadata;
  const yearTrend = trends.by_year.filter(y => y.year >= 2000).slice(-20);

  const COLORS = ['#e8411a', '#2563eb', '#16a34a', '#7c3aed', '#d97706', '#0891b2', '#ec4899'];

  const features = [
    { icon: <Gauge size={22} />, color: '#e8411a', title: 'MPG Predictor', desc: 'Predict EPA combined MPG from 7 vehicle specifications using the trained Random Forest model.', cta: 'Predict now', page: 'predictor' as Page },
    { icon: <Navigation size={22} />, color: '#2563eb', title: 'Trip Planner', desc: 'Calculate trip fuel requirements and costs with terrain, traffic, and speed adjustments.', cta: 'Plan a trip', page: 'trip' as Page },
    { icon: <Map size={22} />, color: '#0891b2', title: 'Route Analysis', desc: 'Real elevation data from NASA SRTM — accurate terrain-based fuel estimates for any route worldwide.', cta: 'Analyse route', page: 'route' as Page },
    { icon: <Calculator size={22} />, color: '#16a34a', title: 'Cost Calculator', desc: 'Compare fuel costs across fuel types, calculate annual spend, and analyse ethanol blend impacts.', cta: 'Calculate', page: 'calculator' as Page },
    { icon: <Truck size={22} />, color: '#7c3aed', title: 'Fleet Insights', desc: 'Compare efficiency across your fleet, identify high-consumption vehicles, and reduce fuel spend.', cta: 'View fleet', page: 'fleet' as Page },
  ];

  return (
    <div>
      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section style={{ position: 'relative', minHeight: 560, display: 'flex', alignItems: 'center', overflow: 'hidden', background: '#0a0e1a' }}>
        {/* Background car photo */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'url(https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1600&q=80&auto=format&fit=crop)',
          backgroundSize: 'cover', backgroundPosition: 'center 35%',
          opacity: 0.35,
        }} />
        {/* Gradient overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(100deg, rgba(10,14,26,.98) 0%, rgba(10,14,26,.88) 50%, rgba(10,14,26,.55) 100%)',
        }} />
        {/* Orange accent line at bottom */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(90deg, var(--orange) 0%, transparent 60%)' }} />

        <div style={{ position: 'relative', zIndex: 2, maxWidth: 'var(--max-w)', margin: '0 auto', padding: '5rem 2rem', width: '100%' }}>
          <div style={{ maxWidth: 620 }}>
            {/* Eyebrow */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              padding: '5px 14px', borderRadius: 4,
              background: 'rgba(232,65,26,.15)', border: '1px solid rgba(232,65,26,.35)',
              color: '#fb923c', fontSize: '0.72rem', fontWeight: 700,
              letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: '1.5rem',
            }}>
              <TrendingUp size={11} /> Fuel Costs Are Rising
            </div>

            {/* Headline */}
            <h1 style={{
              fontSize: 'clamp(2.4rem, 5vw, 3.5rem)', fontWeight: 900,
              letterSpacing: '-.03em', lineHeight: 1.08, color: '#f8fafc',
              marginBottom: '1.25rem',
            }}>
              Predict Every<br />
              <span style={{ color: 'var(--orange)' }}>Drop of Fuel.</span>
            </h1>

            {/* Sub */}
            <p style={{ fontSize: '1.05rem', color: '#94a3b8', maxWidth: 500, lineHeight: 1.7, marginBottom: '2.25rem' }}>
              A Random Forest model trained on <strong style={{ color: '#cbd5e1' }}>{ds.conventional_records.toLocaleString()} EPA vehicles</strong> — predict MPG, plan trips, compare fuel costs, and analyse routes with real terrain data.
            </p>

            {/* CTA buttons */}
            <div style={{ display: 'flex', gap: '0.875rem', flexWrap: 'wrap', marginBottom: '3rem' }}>
              <button onClick={() => onNavigate('predictor')} className="btn btn-primary"
                style={{ padding: '0.8rem 2rem', fontSize: '0.95rem', fontWeight: 600, borderRadius: 8 }}>
                Predict MPG <ArrowRight size={16} />
              </button>
              <button onClick={() => onNavigate('route')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.8rem 2rem', fontSize: '0.95rem', fontWeight: 500, borderRadius: 8, background: 'rgba(255,255,255,.08)', color: '#e2e8f0', border: '1px solid rgba(255,255,255,.15)', cursor: 'pointer', fontFamily: 'inherit' }}>
                Route Analysis <Map size={15} />
              </button>
            </div>

            {/* Model stats row */}
            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,.08)' }}>
              {[
                { icon: <Zap size={14} />, val: metrics.r2.toFixed(3), label: 'R² Accuracy' },
                { icon: <Shield size={14} />, val: `${metrics.within_2_mpg_pct}%`, label: 'Within ±2 MPG' },
                { icon: <BarChart2 size={14} />, val: `±${metrics.mae.toFixed(2)}`, label: 'Avg Error (MPG)' },
                { icon: <Fuel size={14} />, val: ds.train_records.toLocaleString(), label: 'Training vehicles' },
              ].map(s => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ color: 'var(--orange)', opacity: .7 }}>{s.icon}</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#f1f5f9', lineHeight: 1 }}>{s.val}</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '0.1rem', letterSpacing: '.04em' }}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS STRIP ─────────────────────────────────────────── */}
      <div style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        borderTop: '1px solid var(--border)',
      }}>
        <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto', padding: '1.75rem 2rem', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem' }}>
          {[
            { val: ds.conventional_records.toLocaleString(), label: 'EPA Vehicles', color: 'var(--orange)' },
            { val: metrics.r2.toFixed(3),                    label: 'R² Score',     color: '#2563eb' },
            { val: `${metrics.within_2_mpg_pct}%`,           label: '±2 MPG Accuracy', color: '#16a34a' },
            { val: `${ds.min_combined_mpg}–${ds.max_combined_mpg}`, label: 'MPG Range', color: '#7c3aed' },
            { val: `±${metrics.mae.toFixed(2)} MPG`,         label: 'Mean Abs. Error', color: '#d97706' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center', padding: '0.5rem' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-.02em', color: s.color, lineHeight: 1, marginBottom: '0.3rem' }}>{s.val}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.08em' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── FEATURES ────────────────────────────────────────────── */}
      <section style={{ background: 'var(--bg)', padding: '5rem 2rem' }}>
        <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--orange)', marginBottom: '0.6rem' }}>
              Platform modules
            </div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-.02em', marginBottom: '0.6rem' }}>
              Everything you need to manage fuel costs
            </h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: 480, margin: '0 auto', fontSize: '0.9rem' }}>
              From individual vehicle predictions to fleet-level analytics — built on real EPA data and open-source elevation services.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
            {features.map(f => (
              <div key={f.page} onClick={() => onNavigate(f.page)} style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '1.5rem',
                cursor: 'pointer',
                transition: 'transform .15s, box-shadow .15s, border-color .15s',
                display: 'flex', flexDirection: 'column', gap: '0.875rem',
                borderTop: `3px solid ${f.color}`,
              }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-3px)'; el.style.boxShadow = '0 8px 24px rgba(15,23,42,.1)'; el.style.borderColor = f.color; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = ''; el.style.borderColor = 'var(--border)'; el.style.borderTopColor = f.color; }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: 10,
                  background: `${f.color}12`,
                  border: `1px solid ${f.color}25`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: f.color, flexShrink: 0,
                }}>
                  {f.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text)', marginBottom: '0.35rem' }}>{f.title}</div>
                  <p style={{ fontSize: '0.83rem', lineHeight: 1.6, color: 'var(--text-muted)' }}>{f.desc}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: f.color, fontWeight: 600, marginTop: 'auto' }}>
                  {f.cta} <ArrowRight size={13} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CHART + IMAGE SECTION ───────────────────────────────── */}
      <section style={{ background: 'var(--bg-alt)', padding: '5rem 2rem' }}>
        <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto' }}>

          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--orange)', marginBottom: '0.6rem' }}>
              Data insights
            </div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-.02em' }}>
              40 years of EPA fuel economy data
            </h2>
          </div>

          {/* Two column */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.5rem', marginBottom: '1.5rem', alignItems: 'stretch' }}>

            {/* Chart card */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '1.5rem', boxShadow: '0 2px 8px rgba(15,23,42,.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ marginBottom: '0.2rem' }}>Fleet MPG Trend</h3>
                  <p style={{ fontSize: '0.78rem' }}>Average combined MPG · 2000–present</p>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  {[
                    { l: '2000 avg', v: `${yearTrend[0]?.avg_mpg.toFixed(1)} MPG` },
                    { l: 'Latest avg', v: `${yearTrend[yearTrend.length - 1]?.avg_mpg.toFixed(1)} MPG` },
                  ].map(s => (
                    <div key={s.l} style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.l}</div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text)' }}>{s.v}</div>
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

            {/* Fuel pump image */}
            <div style={{
              borderRadius: 12, overflow: 'hidden', position: 'relative',
              minHeight: 280,
              backgroundImage: 'url(https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&q=80&auto=format&fit=crop)',
              backgroundSize: 'cover', backgroundPosition: 'center',
              boxShadow: '0 4px 16px rgba(15,23,42,.12)',
            }}>
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,14,26,.9) 0%, rgba(10,14,26,.3) 55%, transparent 100%)' }} />
              <div style={{ position: 'absolute', bottom: '1.5rem', left: '1.5rem', right: '1.5rem' }}>
                <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.1em', marginBottom: '0.4rem' }}>Source</div>
                <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1rem', marginBottom: '0.3rem' }}>EPA Fuel Economy Dataset</div>
                <div style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{ds.conventional_records.toLocaleString()} vehicles · 1984–2027</div>
                <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {['Regular Gasoline', 'Premium', 'Diesel', 'Midgrade'].map(f => (
                    <span key={f} style={{ fontSize: '0.68rem', padding: '2px 8px', background: 'rgba(255,255,255,.1)', borderRadius: 99, color: '#cbd5e1', border: '1px solid rgba(255,255,255,.12)' }}>{f}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Feature importance */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '1.5rem', boxShadow: '0 2px 8px rgba(15,23,42,.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h3 style={{ marginBottom: '0.2rem' }}>What drives fuel efficiency?</h3>
                <p style={{ fontSize: '0.78rem' }}>Grouped feature importance from the trained Random Forest model</p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('predictor')}>
                Try the predictor <ArrowRight size={12} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
              {grouped_feature_importance.map((f, i) => (
                <div key={f.feature}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.3rem' }}>
                    <span style={{ color: 'var(--text-sec)', fontWeight: 500 }}>{f.feature}</span>
                    <span style={{ fontWeight: 700, color: COLORS[i % COLORS.length] }}>{f.percentage.toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--surface3)', borderRadius: 99, overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <div style={{ height: '100%', borderRadius: 99, background: COLORS[i % COLORS.length], width: `${f.percentage}%`, transition: 'width .6s ease' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ────────────────────────────────────────── */}
      <section style={{ background: 'var(--surface)', padding: '5rem 2rem', borderTop: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 'var(--max-w)', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--orange)', marginBottom: '0.6rem' }}>
              How it works
            </div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-.02em' }}>Three steps to know your fuel cost</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem' }}>
            {[
              { n: '01', title: 'Enter vehicle specs', desc: 'Model year, engine size, cylinders, fuel type, drivetrain, transmission, and vehicle class.', icon: <Gauge size={24} />, color: 'var(--orange)' },
              { n: '02', title: 'Get instant prediction', desc: 'The Random Forest model predicts EPA combined MPG in milliseconds — from 48,946 vehicles trained.', icon: <Zap size={24} />, color: '#2563eb' },
              { n: '03', title: 'Plan and compare', desc: 'Use the Trip Planner, Route Analysis, and Cost Calculator to make informed fuel decisions.', icon: <BarChart2 size={24} />, color: '#16a34a' },
            ].map(s => (
              <div key={s.n} style={{ textAlign: 'center' }}>
                <div style={{ width: 60, height: 60, borderRadius: 14, background: `${s.color}10`, border: `1px solid ${s.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', color: s.color }}>
                  {s.icon}
                </div>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: s.color, letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: '0.4rem' }}>Step {s.n}</div>
                <h4 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.5rem' }}>{s.title}</h4>
                <p style={{ fontSize: '0.85rem', lineHeight: 1.65, color: 'var(--text-muted)', maxWidth: 240, margin: '0 auto' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BOTTOM ──────────────────────────────────────────── */}
      <section style={{ position: 'relative', overflow: 'hidden', background: '#0a0e1a', padding: '5rem 2rem', textAlign: 'center' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'url(https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1400&q=70&auto=format&fit=crop)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.12 }} />
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 60% 80% at 50% 50%, rgba(232,65,26,.06) 0%, transparent 70%)' }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 540, margin: '0 auto' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 900, letterSpacing: '-.03em', color: '#f8fafc', marginBottom: '0.75rem', lineHeight: 1.15 }}>
            Start predicting your<br />vehicle's fuel efficiency
          </h2>
          <p style={{ color: '#64748b', marginBottom: '2.5rem', fontSize: '0.95rem', lineHeight: 1.65 }}>
            {ds.conventional_records.toLocaleString()} EPA vehicles trained · R² {metrics.r2.toFixed(3)} · ±{metrics.mae.toFixed(2)} MPG average error
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => onNavigate('predictor')}
              style={{ padding: '0.85rem 2.25rem', fontSize: '1rem', fontWeight: 600, borderRadius: 8 }}>
              Predict MPG <ArrowRight size={16} />
            </button>
            <button onClick={() => onNavigate('trip')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.85rem 2.25rem', fontSize: '1rem', fontWeight: 500, borderRadius: 8, background: 'rgba(255,255,255,.07)', color: '#cbd5e1', border: '1px solid rgba(255,255,255,.14)', cursor: 'pointer', fontFamily: 'inherit', transition: 'background .12s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,.12)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,.07)'}>
              Trip Planner <Navigation size={15} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
