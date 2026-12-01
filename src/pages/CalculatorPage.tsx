import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fmtKml, fmtCurrency } from '../lib/format';
import { PageContent, PageHeader, Card, InfoRow, Field, Alert, Divider } from '../components/UI';

const MPG_TO_KML = 2.35215;

const SCENARIOS = [
  { label: 'Daily commute',  dist: 25,   mpg: 28, trips: 250 },
  { label: 'Weekly highway', dist: 200,  mpg: 32, trips: 52  },
  { label: 'City delivery',  dist: 80,   mpg: 20, trips: 300 },
  { label: 'Cross-country',  dist: 1200, mpg: 26, trips: 4   },
];

export default function CalculatorPage() {
  const [distKm,    setDistKm]    = useState(150);
  const [mpg,       setMpg]       = useState(28);
  const [pricePerL, setPricePerL] = useState(1.80);
  const [trips,     setTrips]     = useState(52);
  const [errors,    setErrors]    = useState<Record<string, string>>({});


  const kml = mpg / MPG_TO_KML;
  const litresNeeded = distKm / kml;
  const tripCost     = litresNeeded * pricePerL;
  const annualCost   = tripCost * trips;
  const costPerKm    = pricePerL / kml;
  const co2PerTrip   = litresNeeded * 2.31;
  const hasResult    = distKm > 0 && mpg > 0 && pricePerL > 0 && trips > 0;

  const sensitivityRows = [-6, -3, 0, 3, 6].map(delta => {
    const m2 = Math.max(1, mpg + delta);
    const kml2 = m2 / MPG_TO_KML;
    const annual = (distKm / kml2) * pricePerL * trips;
    return { mpg: m2, kml: kml2, annual, diff: annual - annualCost, delta };
  });

  return (
    <PageContent>
      <PageHeader
        title="Fuel Cost Calculator"
        subtitle="Estimate trip and annual fuel costs. Uses US MPG and litres per kilometre."
      />

      <Card style={{ marginBottom: '1rem' }}>
        <div className="section-label" style={{ marginBottom: '0.6rem' }}>Quick scenarios</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {SCENARIOS.map(s => (
            <button key={s.label} className="btn btn-secondary btn-sm"
              onClick={() => { setDistKm(s.dist); setMpg(s.mpg); setTrips(s.trips); setErrors({}); }}>
              {s.label}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <Card>
          <h3 style={{ marginBottom: '1rem' }}>Parameters</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <Field label="Distance per trip (km)" required error={errors.dist}
              hint="One-way distance in kilometres">
              <input type="number" min={0.1} max={50000} step={1} value={distKm}
                onChange={e => setDistKm(+e.target.value)} />
            </Field>
            <Field label="Fuel economy (MPG)" required error={errors.mpg}
              hint={`= ${fmtKml(mpg / MPG_TO_KML)} km/L — use the Predictor to get this value`}>
              <input type="number" min={1} max={150} step={0.5} value={mpg}
                onChange={e => setMpg(+e.target.value)} />
            </Field>
            <Field label="Fuel price per litre" required error={errors.price}>
              <input type="number" min={0.1} max={10} step={0.05} value={pricePerL}
                onChange={e => setPricePerL(+e.target.value)} />
            </Field>
            <Field label="Trips per year" error={errors.trips}
              hint="e.g. 250 for daily commute, 52 for weekly">
              <input type="number" min={1} max={365} step={1} value={trips}
                onChange={e => setTrips(+e.target.value)} />
            </Field>
            <Alert type="info">
              Units: km for distance, litres for fuel. MPG is US gallons/mile (EPA). 1 MPG ≈ {(1/MPG_TO_KML).toFixed(4)} km/L.
            </Alert>
            <Divider margin="0.25rem 0" />
            <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}
              onClick={() => { setDistKm(150); setMpg(28); setPricePerL(1.80); setTrips(52); setErrors({}); }}>
              <RefreshCw size={13} /> Reset
            </button>
          </div>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {hasResult && (
            <>
              <Card style={{ borderLeft: '3px solid var(--orange)' }}>
                <h3 style={{ marginBottom: '0.875rem' }}>Results</h3>
                <InfoRow label="Litres per trip"   value={`${litresNeeded.toFixed(2)} L`} />
                <InfoRow label="Trip fuel cost"    value={fmtCurrency(tripCost)} strong />
                <InfoRow label="Annual fuel cost"  value={fmtCurrency(annualCost)} strong />
                <InfoRow label="Cost per km"       value={`${fmtCurrency(costPerKm)}/km`} />
                <InfoRow label="CO₂ per trip"      value={`${co2PerTrip.toFixed(1)} kg`} />
                <InfoRow label="Annual CO₂"        value={`${(co2PerTrip * trips / 1000).toFixed(2)} tonnes`} />
                <InfoRow label="Efficiency"        value={`${fmtKml(kml)} km/L`} />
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
            </>
          )}
        </div>
      </div>
    </PageContent>
  );
}
