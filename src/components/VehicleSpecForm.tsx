/**
 * Reusable vehicle specification form.
 * Renders the 7 fields the RF model expects, populated from ValidOptions.
 */
import type { ValidOptions, VehicleSpec } from '../types';
import { Field } from './UI';

interface Props {
  value: VehicleSpec;
  options: ValidOptions;
  onChange: (spec: VehicleSpec) => void;
  disabled?: boolean;
}

export function defaultSpec(opts: ValidOptions): VehicleSpec {
  return {
    model_year:                  2022,
    engine_cylinders:            4,
    engine_displacement_liters:  2.5,
    drivetrain:                  opts.drivetrain.find(d => d.includes('Front')) ?? opts.drivetrain[0],
    transmission_type:           opts.transmission_type.find(t => t.toLowerCase().startsWith('automatic')) ?? opts.transmission_type[0],
    primary_fuel_type:           'Regular Gasoline',
    vehicle_class:               opts.vehicle_class.find(c => c.includes('Midsize')) ?? opts.vehicle_class[0],
  };
}

export default function VehicleSpecForm({ value, options, onChange, disabled }: Props) {
  function set<K extends keyof VehicleSpec>(k: K, v: VehicleSpec[K]) {
    onChange({ ...value, [k]: v });
  }

  const years = Array.from(
    { length: options.model_year.max - options.model_year.min + 1 },
    (_, i) => options.model_year.max - i,
  );

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '0.875rem' }}>
      <Field label="Model Year" required>
        <select value={value.model_year} disabled={disabled}
          onChange={e => set('model_year', +e.target.value)}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </Field>

      <Field label="Engine Cylinders" required>
        <select value={value.engine_cylinders} disabled={disabled}
          onChange={e => set('engine_cylinders', +e.target.value)}>
          {options.engine_cylinders.values.map(c =>
            <option key={c} value={c}>{c} cyl</option>
          )}
        </select>
      </Field>

      <Field label={`Displacement — ${value.engine_displacement_liters.toFixed(1)} L`} required>
        <input type="range" disabled={disabled}
          min={options.engine_displacement_liters.min}
          max={options.engine_displacement_liters.max}
          step={0.1}
          value={value.engine_displacement_liters}
          onChange={e => set('engine_displacement_liters', parseFloat(e.target.value))}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
          <span>{options.engine_displacement_liters.min}L</span>
          <span>{options.engine_displacement_liters.max}L</span>
        </div>
      </Field>

      <Field label="Drivetrain" required>
        <select value={value.drivetrain} disabled={disabled}
          onChange={e => set('drivetrain', e.target.value)}>
          {options.drivetrain.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </Field>

      <Field label="Fuel Type" required>
        <select value={value.primary_fuel_type} disabled={disabled}
          onChange={e => set('primary_fuel_type', e.target.value)}>
          {options.primary_fuel_type.map(f => <option key={f} value={f}>{f}</option>)}
        </select>
      </Field>

      <Field label="Vehicle Class" required>
        <select value={value.vehicle_class} disabled={disabled}
          onChange={e => set('vehicle_class', e.target.value)}>
          {options.vehicle_class.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>

      <Field label="Transmission" required>
        <select value={value.transmission_type} disabled={disabled}
          onChange={e => set('transmission_type', e.target.value)}>
          {options.transmission_type.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </Field>
    </div>
  );
}
