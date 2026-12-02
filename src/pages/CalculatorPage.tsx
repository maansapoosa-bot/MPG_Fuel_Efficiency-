import { useState } from 'react';
import { RefreshCw, Fuel, TrendingDown, FlaskConical } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Cell, ReferenceLine,
} from 'recharts';
import { fmtKml, fmtCurrency } from '../lib/format';
import { PageContent, PageHeader, Card, InfoRow, Field, Alert, Divider, ChartTooltipStyle } from '../components/UI';

const MPG_TO_KML = 2.35215;

// ── Ethanol blend data ────────────────────────────────────────────────────────
// Source: US DOE Alternative Fuels Data Center + EPA
const ETHANOL_BLENDS = [
  { blend: 'E0',  pct: 0,  energy_ratio: 1.000, label: 'Pure Gasoline (E0)',  note: 'No ethanol — highest energy content' },
  { blend: 'E10', pct: 10, energy_ratio: 0.967, label: 'E10 (10% ethanol)',   note: 'US standard — EPA tests use E10' },
  { blend: 'E15', pct: 15, energy_ratio: 0.951, label: 'E15 (15% ethanol)',   note: 'Approved for 2001+ vehicles' },
  { blend: 'E85', pct: 85, energy_ratio: 0.735, label: 'E85 (85% ethanol)',   note: 'Flex-fuel vehicles only' },
];

// ── Fuel type prices (US average, Dec 2024) ──────────────────────────────────
const FUEL_TYPES = [
  { type: 'Regular Gasoline',   symbol: 'E10',  price_usd_gal: 3.20, price_inr_l: 95,  octane: 87 },
  { type: 'Midgrade Gasoline',  symbol: 'E10',  price_usd_gal: 3.55, price_inr_l: 102, octane: 89 },
  { type: 'Premium Gasoline',   symbol: 'E10',  price_usd_gal: 3.90, price_inr_l: 110, octane: 91 },
  { type: 'Diesel',             symbol: 'B5',   price_usd_gal: 3.75, price_inr_l: 92,  octane: null },
  { type: 'E85 Flex Fuel',      symbol: 'E85',  price_usd_gal: 2.60, price_inr_l: 65,  octane: 105 },
];

type TabType = 'cost' | 'price' | 'ethanol';

const SCENARIOS = [
  { label: 'Daily commute',   dist: 25,   mpg: 28, trips: 250 },
  { label: 'Weekly highway',  dist: 200,  mpg: 32, trips: 52  },
  { label: 'City delivery',   dist: 80,   mpg: 20, trips: 300 },
  { label: 'Cross-country',   dist: 1200, mpg: 26, trips: 4   },
];

export default function CalculatorPage() {
  const [tab, setTab] = useState<TabType>('cost');

  // Tab 1 state
  const [distKm,    setDistKm]    = useState(150);
  const [mpg,       setMpg]       = useState(28);
  const [pricePerL, setPricePerL] = useState(1.80);
  const [trips,     setTrips]     = useState(52);

  // Tab 2 state
  const [priceMpg,     setPriceMpg]     = useState(28);
  const [priceAnnualKm,setPriceAnnualKm] = useState(15000);
  const [currency,     setCurrency]     = useState<'usd' | 'inr'>('usd');

  // Tab 3 state
  const [ethanolMpg,   setEthanolMpg]   = useState(30);
  const [ethanolPrice, setEthanolPrice] = useState(3.50); // USD/gal
  const [annualMiles,  setAnnualMiles]  = useState(12000);

  // ── Tab 1 calculations ──────────────────────────────────────────────────────
  const kml          = mpg / MPG_TO_KML;
  const litresNeeded = distKm / kml;
  const tripCost     = litresNeeded * pricePerL;
  const annualCost   = tripCost * trips;
  const costPerKm    = pricePerL / kml;
  const co2PerTrip   = litresNeeded * 2.31;

  const sensitivityRows = [-6, -3, 0, 3, 6].map(delta => {
    const m2 = Math.max(1, mpg + delta);
    const kml2 = m2 / MPG_TO_KML;
    const annual = (distKm / kml2) * pricePerL * trips;
    return { mpg: m2, kml: kml2, annual, diff: annual - annualCost, delta };
  });

  // ── Tab 2 calculations ──────────────────────────────────────────────────────
  const priceMpgKml   = priceMpg / MPG_TO_KML;
  const annualKm      = priceAnnualKm;
  const annualLitres  = annualKm / priceMpgKml;

  const fuelCompData = FUEL_TYPES.map(f => {
    const priceL = currency === 'usd'
      ? f.price_usd_gal / 3.785
      : f.price_inr_l;
    const annual = annualLitres * priceL;
    return { ...f, priceL, annual };
  });

  const cheapest   = Math.min(...fuelCompData.map(f => f.annual));
  const mostExpensive = Math.max(...fuelCompData.map(f => f.annual));

  // ── Tab 3 calculations ──────────────────────────────────────────────────────
  // EPA tests on E10. If base MPG comes from predictor, it's already E10.
  const e10Mpg = ethanolMpg; // baseline is E10

  const ethanolData = ETHANOL_BLENDS.map(b => {
    // Adjust relative to E10
    const e10Ratio = ETHANOL_BLENDS.find(x => x.blend === 'E10')!.energy_ratio;
    const adjustedMpg  = e10Mpg * (b.energy_ratio / e10Ratio);
    const gallonsPerYear = annualMiles / adjustedMpg;

    // Price adjustment: ethanol is cheaper per gallon but less energy
    // E85 price is typically 70-75% of regular gasoline price
    const blendPriceFactor = b.blend === 'E85' ? 0.74 : b.blend === 'E15' ? 0.98 : b.blend === 'E0' ? 1.02 : 1.00;
    const blendPrice = ethanolPrice * blendPriceFactor;
    const annualCostBlend = gallonsPerYear * blendPrice;
    const e10Annual = (annualMiles / e10Mpg) * ethanolPrice;
    const saving = e10Annual - annualCostBlend;

    return {
      blend:       b.blend,
      label:       b.label,
      note:        b.note,
      pct:         b.pct,
      adjustedMpg: round(adjustedMpg, 2),
      kml:         round(adjustedMpg / MPG_TO_KML, 2),
      gallonsYear: round(gallonsPerYear, 1),
      litresYear:  round(gallonsPerYear * 3.785, 1),
      priceGal:    round(blendPrice, 2),
      annualCost:  round(annualCostBlend, 2),
      saving:      round(saving, 2),
      mpgDrop:     round(((e10Mpg - adjustedMpg) / e10Mpg) * 100, 1),
      isBaseline:  b.blend === 'E10',
    };
  });

  function round(n: number, d: number) { return Math.round(n * 10**d) / 10**d; }

  const TABS: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'cost',    label: 'Fuel Cost',         icon: <Fuel size={14} /> },
    { id: 'price',   label: 'Price Comparison',  icon: <TrendingDown size={14} /> },
    { id: 'ethanol', label: 'Ethanol Impact',    icon: <FlaskConical size={14} /> },
  ];

  return (
    <PageContent>
      <PageHeader
        title="Fuel Cost Calculator"
        subtitle="Calculate fuel costs, compare fuel type prices, and understand how ethanol blends affect real-world efficiency."
      />

      {/* Tab selector */}
      <div style={{
        display: 'flex', background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)', padding: 3, gap: 3, marginBottom: '1.5rem',
        width: 'fit-content',
      }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            padding: '0.45rem 1.1rem', borderRadius: 'var(--r)', border: 'none',
            background: tab === t.id ? 'var(--orange)' : 'transparent',
            color: tab === t.id ? '#fff' : 'var(--text-muted)',
            fontWeight: tab === t.id ? 600 : 400,
            fontSize: '0.85rem', cursor: 'pointer', transition: 'all .12s',
            fontFamily: 'inherit',
          }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: Fuel Cost ─────────────────────────────────────────────── */}
      {tab === 'cost' && (
        <>
          <Card style={{ marginBottom: '1rem' }}>
            <div className="section-label" style={{ marginBottom: '0.6rem' }}>Quick scenarios</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {SCENARIOS.map(s => (
                <button key={s.label} className="btn btn-secondary btn-sm"
                  onClick={() => { setDistKm(s.dist); setMpg(s.mpg); setTrips(s.trips); }}>
                  {s.label}
                </button>
              ))}
            </div>
          </Card>

          <div className="grid-2" style={{ alignItems: 'start' }}>
            <Card>
              <h3 style={{ marginBottom: '1rem' }}>Parameters</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <Field label="Distance per trip (km)" required hint="One-way distance in km">
                  <input type="number" min={0.1} max={50000} step={1} value={distKm} onChange={e => setDistKm(+e.target.value)} />
                </Field>
                <Field label="Fuel economy (MPG)" required hint={`= ${fmtKml(mpg / MPG_TO_KML)} km/L — use the Predictor`}>
                  <input type="number" min={1} max={150} step={0.5} value={mpg} onChange={e => setMpg(+e.target.value)} />
                </Field>
                <Field label="Fuel price per litre">
                  <input type="number" min={0.1} max={10} step={0.05} value={pricePerL} onChange={e => setPricePerL(+e.target.value)} />
                </Field>
                <Field label="Trips per year" hint="250 = daily commute, 52 = weekly">
                  <input type="number" min={1} max={365} step={1} value={trips} onChange={e => setTrips(+e.target.value)} />
                </Field>
                <Alert type="info">MPG is US EPA standard (E10 fuel). 1 MPG = {(1/MPG_TO_KML).toFixed(4)} km/L.</Alert>
                <Divider margin="0.25rem 0" />
                <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}
                  onClick={() => { setDistKm(150); setMpg(28); setPricePerL(1.80); setTrips(52); }}>
                  <RefreshCw size={13} /> Reset
                </button>
              </div>
            </Card>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <Card style={{ borderLeft: '3px solid var(--orange)' }}>
                <h3 style={{ marginBottom: '0.875rem' }}>Results</h3>
                <InfoRow label="Litres per trip"  value={`${litresNeeded.toFixed(2)} L`} />
                <InfoRow label="Trip fuel cost"   value={fmtCurrency(tripCost)} strong />
                <InfoRow label="Annual fuel cost" value={fmtCurrency(annualCost)} strong />
                <InfoRow label="Cost per km"      value={`${fmtCurrency(costPerKm)}/km`} />
                <InfoRow label="CO₂ per trip"     value={`${co2PerTrip.toFixed(1)} kg`} />
                <InfoRow label="Annual CO₂"       value={`${(co2PerTrip * trips / 1000).toFixed(2)} tonnes`} />
                <InfoRow label="Efficiency"       value={`${fmtKml(kml)} km/L`} />
              </Card>

              <Card>
                <h4 style={{ marginBottom: '0.875rem' }}>MPG sensitivity — annual cost</h4>
                <table className="tbl">
                  <thead>
                    <tr><th>MPG</th><th>km/L</th><th>Annual cost</th><th>vs current</th></tr>
                  </thead>
                  <tbody>
                    {sensitivityRows.map(r => (
                      <tr key={r.delta}>
                        <td className={r.delta === 0 ? 'strong' : ''}>{r.mpg.toFixed(1)}</td>
                        <td>{fmtKml(r.kml)}</td>
                        <td className={r.delta === 0 ? 'strong' : ''}>{fmtCurrency(r.annual)}</td>
                        <td style={{ color: r.diff < 0 ? 'var(--green)' : r.diff > 0 ? 'var(--red)' : 'var(--text-muted)', fontWeight: r.delta === 0 ? 600 : 400 }}>
                          {r.delta === 0 ? '—' : (r.diff < 0 ? '' : '+') + fmtCurrency(r.diff)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>
          </div>
        </>
      )}

      {/* ── TAB 2: Fuel Price Comparison ─────────────────────────────────── */}
      {tab === 'price' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Card>
            <h3 style={{ marginBottom: '1rem' }}>Parameters</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: '0.875rem' }}>
              <Field label="Vehicle fuel economy (MPG)" hint="From the predictor or your vehicle manual">
                <input type="number" min={1} max={150} step={0.5} value={priceMpg} onChange={e => setPriceMpg(+e.target.value)} />
              </Field>
              <Field label="Annual distance (km)">
                <input type="number" min={1000} max={200000} step={500} value={priceAnnualKm} onChange={e => setPriceAnnualKm(+e.target.value)} />
              </Field>
              <Field label="Currency">
                <select value={currency} onChange={e => setCurrency(e.target.value as 'usd' | 'inr')}>
                  <option value="usd">USD (US prices)</option>
                  <option value="inr">INR (India prices)</option>
                </select>
              </Field>
            </div>
            <div style={{ marginTop: '0.75rem' }}>
              <Alert type="info">
                Prices are typical averages ({currency === 'usd' ? 'US, Dec 2024' : 'India, Dec 2024'}). Update them to match your local pump prices for accurate results.
              </Alert>
            </div>
          </Card>

          {/* Bar chart */}
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h3>Annual fuel cost by fuel type</h3>
                <p style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>
                  Based on {priceMpg} MPG and {priceAnnualKm.toLocaleString()} km/year
                </p>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Cheapest saves {fmtCurrency(mostExpensive - cheapest)}/yr vs most expensive
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={fuelCompData} margin={{ bottom: 5, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="type" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} angle={-15} textAnchor="end" height={50} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickFormatter={(v: number) => currency === 'usd' ? `$${(v/1000).toFixed(1)}k` : `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip {...ChartTooltipStyle}
                  formatter={(v: unknown) => [
                    currency === 'usd' ? `$${Number(v).toFixed(0)}` : `₹${Number(v).toFixed(0)}`,
                    'Annual cost'
                  ]} />
                <ReferenceLine y={cheapest} stroke="var(--green)" strokeDasharray="4 2"
                  label={{ value: 'Cheapest', fill: 'var(--green)', fontSize: 10, position: 'right' }} />
                <Bar dataKey="annual" radius={[4, 4, 0, 0]}>
                  {fuelCompData.map((f, i) => (
                    <Cell key={i}
                      fill={f.annual === cheapest ? 'rgba(22,163,74,.8)' : f.annual === mostExpensive ? 'rgba(220,38,38,.7)' : 'rgba(232,65,26,.65)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Detail table */}
          <Card className="card-flush">
            <div style={{ overflowX: 'auto' }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Fuel Type</th>
                    <th>Blend</th>
                    <th>Octane</th>
                    <th>Price / {currency === 'usd' ? 'gallon' : 'litre'}</th>
                    <th>Annual litres</th>
                    <th>Annual cost</th>
                    <th>vs Regular</th>
                  </tr>
                </thead>
                <tbody>
                  {fuelCompData.map((f, i) => {
                    const regularCost = fuelCompData[0].annual;
                    const diff = f.annual - regularCost;
                    return (
                      <tr key={i}>
                        <td className="strong">{f.type}</td>
                        <td><span className="badge badge-neutral">{f.symbol}</span></td>
                        <td>{f.octane ?? '—'}</td>
                        <td>{currency === 'usd' ? `$${(f.priceL * 3.785).toFixed(2)}` : `₹${f.priceL.toFixed(0)}`}</td>
                        <td>{annualLitres.toFixed(0)} L</td>
                        <td className="strong">{currency === 'usd' ? `$${f.annual.toFixed(0)}` : `₹${f.annual.toFixed(0)}`}</td>
                        <td style={{ color: diff < 0 ? 'var(--green)' : diff > 0 ? 'var(--red)' : 'var(--text-muted)', fontWeight: 500 }}>
                          {diff === 0 ? '—' : (diff < 0 ? '' : '+') + (currency === 'usd' ? `$${Math.abs(diff).toFixed(0)}` : `₹${Math.abs(diff).toFixed(0)}`)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Alert type="warn">
            Premium gasoline does NOT improve MPG in vehicles not designed for it. Only use premium if your vehicle manufacturer requires it.
          </Alert>
        </div>
      )}

      {/* ── TAB 3: Ethanol Impact ─────────────────────────────────────────── */}
      {tab === 'ethanol' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* Explanation */}
          <Card style={{ background: 'var(--surface2)', borderLeft: '3px solid var(--orange)' }}>
            <h4 style={{ marginBottom: '0.75rem' }}>Why ethanol reduces MPG</h4>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.7, color: 'var(--text-sec)' }}>
              Ethanol contains <strong style={{ color: 'var(--text)' }}>less energy per litre than gasoline</strong> (21.4 MJ/L vs 34.8 MJ/L).
              When blended with gasoline, the mixture has lower energy density, so your engine burns more fuel to travel the same distance.
              The EPA tests vehicles on <strong style={{ color: 'var(--orange)' }}>E10 (10% ethanol)</strong> — so your predicted MPG already assumes E10.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.75rem', marginTop: '1rem' }}>
              {ETHANOL_BLENDS.map(b => (
                <div key={b.blend} style={{ padding: '0.65rem', background: 'var(--surface)', borderRadius: 'var(--r)', border: '1px solid var(--border)', textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--orange)' }}>{b.blend}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{b.pct}% ethanol</div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text)', marginTop: '0.3rem' }}>
                    {((b.energy_ratio / ETHANOL_BLENDS[1].energy_ratio - 1) * 100).toFixed(1)}% vs E10
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Inputs */}
          <Card>
            <h3 style={{ marginBottom: '1rem' }}>Your vehicle</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: '0.875rem' }}>
              <Field label="Predicted/rated MPG (E10 basis)" hint="From the MPG Predictor or your vehicle rating">
                <input type="number" min={1} max={150} step={0.5} value={ethanolMpg} onChange={e => setEthanolMpg(+e.target.value)} />
              </Field>
              <Field label="Regular gasoline price ($/gallon)" hint="E85 price auto-adjusted to ~74% of this">
                <input type="number" min={0.5} max={10} step={0.05} value={ethanolPrice} onChange={e => setEthanolPrice(+e.target.value)} />
              </Field>
              <Field label="Annual miles driven">
                <input type="number" min={1000} max={200000} step={500} value={annualMiles} onChange={e => setAnnualMiles(+e.target.value)} />
              </Field>
            </div>
          </Card>

          {/* MPG comparison chart */}
          <Card>
            <h3 style={{ marginBottom: '0.25rem' }}>Adjusted MPG by ethanol blend</h3>
            <p style={{ fontSize: '0.78rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
              E10 is the baseline (EPA test standard). E0 gives slightly more MPG; E85 significantly less.
            </p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={ethanolData} margin={{ right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="blend" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} domain={[0, ethanolMpg * 1.1]} label={{ value: 'MPG', angle: -90, position: 'insideLeft', fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip {...ChartTooltipStyle}
                  formatter={(v: unknown) => [`${Number(v).toFixed(2)} MPG`, 'Adjusted MPG']} />
                <ReferenceLine y={ethanolMpg} stroke="var(--orange)" strokeDasharray="4 2"
                  label={{ value: `E10 baseline (${ethanolMpg} MPG)`, fill: 'var(--orange)', fontSize: 10, position: 'right' }} />
                <Bar dataKey="adjustedMpg" radius={[4, 4, 0, 0]}>
                  {ethanolData.map((d, i) => (
                    <Cell key={i} fill={d.isBaseline ? 'var(--orange)' : d.blend === 'E0' ? 'var(--green)' : d.blend === 'E85' ? 'var(--red)' : '#93c5fd'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Detailed table */}
          <Card className="card-flush">
            <div style={{ overflowX: 'auto' }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Blend</th>
                    <th>Ethanol %</th>
                    <th>Adjusted MPG</th>
                    <th>km/L</th>
                    <th>MPG drop vs E10</th>
                    <th>Gallons/year</th>
                    <th>Price/gal</th>
                    <th>Annual cost</th>
                    <th>vs E10</th>
                  </tr>
                </thead>
                <tbody>
                  {ethanolData.map(d => (
                    <tr key={d.blend} style={{ background: d.isBaseline ? 'rgba(232,65,26,.04)' : 'transparent' }}>
                      <td className="strong">
                        {d.blend}
                        {d.isBaseline && <span className="badge badge-orange" style={{ marginLeft: 6, fontSize: '0.65rem' }}>EPA baseline</span>}
                      </td>
                      <td>{d.pct}%</td>
                      <td style={{ fontWeight: d.isBaseline ? 700 : 400 }}>{d.adjustedMpg}</td>
                      <td>{d.kml}</td>
                      <td style={{ color: d.mpgDrop > 0 ? 'var(--red)' : 'var(--green)', fontWeight: 500 }}>
                        {d.mpgDrop === 0 ? '—' : d.mpgDrop > 0 ? `-${d.mpgDrop}%` : `+${Math.abs(d.mpgDrop)}%`}
                      </td>
                      <td>{d.gallonsYear}</td>
                      <td>${d.priceGal.toFixed(2)}</td>
                      <td className="strong">${d.annualCost.toFixed(0)}</td>
                      <td style={{ color: d.saving > 0 ? 'var(--green)' : d.saving < 0 ? 'var(--red)' : 'var(--text-muted)', fontWeight: 500 }}>
                        {d.saving === 0 ? '—' : d.saving > 0 ? `Save $${d.saving.toFixed(0)}` : `+$${Math.abs(d.saving).toFixed(0)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Key insight */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Card style={{ background: 'rgba(22,163,74,.04)', border: '1px solid rgba(22,163,74,.2)' }}>
              <h4 style={{ color: 'var(--green)', marginBottom: '0.5rem' }}>E0 vs E10</h4>
              <p style={{ fontSize: '0.82rem', lineHeight: 1.6 }}>
                Pure gasoline (E0) gives ~{ethanolData[0] ? Math.abs(ethanolData[0].mpgDrop).toFixed(1) : '3'}% better MPG than E10.
                However E0 is rarely available at regular pumps in the US.
                Most pump gasoline is E10 by default.
              </p>
            </Card>
            <Card style={{ background: 'rgba(232,65,26,.04)', border: '1px solid rgba(232,65,26,.15)' }}>
              <h4 style={{ color: 'var(--orange)', marginBottom: '0.5rem' }}>E85 break-even</h4>
              <p style={{ fontSize: '0.82rem', lineHeight: 1.6 }}>
                E85 reduces MPG by ~{ethanolData[3] ? Math.abs(ethanolData[3].mpgDrop).toFixed(0) : '27'}% but costs ~26% less per gallon.
                {ethanolData[3]?.saving > 0
                  ? ` At current prices, E85 saves $${ethanolData[3].saving.toFixed(0)}/year for your vehicle.`
                  : ` At current prices, E85 costs $${ethanolData[3] ? Math.abs(ethanolData[3].saving).toFixed(0) : '—'} more/year.`}
                {' '}Only available for flex-fuel vehicles.
              </p>
            </Card>
          </div>

          <Alert type="warn">
            E85 can only be used in flex-fuel vehicles (FFV). Using E85 in a non-flex-fuel vehicle will damage your engine.
            Check your owner's manual before using any fuel blend above E15.
          </Alert>
        </div>
      )}
    </PageContent>
  );
}
