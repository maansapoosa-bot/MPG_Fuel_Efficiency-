// ── Vehicle spec ─────────────────────────────────────────────────────────────
export interface VehicleSpec {
  model_year: number;
  engine_cylinders: number;
  engine_displacement_liters: number;
  drivetrain: string;
  transmission_type: string;
  primary_fuel_type: string;
  vehicle_class: string;
}

// ── Predict ───────────────────────────────────────────────────────────────────
export type PredictRequest = VehicleSpec;
export interface PredictResponse {
  predicted_combined_mpg: number;
  input_features: VehicleSpec;
}

// ── Compare ───────────────────────────────────────────────────────────────────
export interface CompareRequest {
  vehicle_a: VehicleSpec;
  vehicle_b: VehicleSpec;
  fuel_price_per_gallon: number;
  annual_miles: number;
}
export interface VehicleResult {
  predicted_mpg: number;
  annual_gallons: number;
  annual_fuel_cost: number;
}
export interface CompareResponse {
  vehicle_a: VehicleResult;
  vehicle_b: VehicleResult;
  mpg_difference: number;
  annual_cost_difference: number;
  more_efficient: 'A' | 'B' | 'equal';
  annual_savings: number;
  five_year_savings: number;
}

// ── Trip estimate ─────────────────────────────────────────────────────────────
export type TerrainType  = 'flat' | 'rolling' | 'hilly' | 'mountainous';
export type TrafficType  = 'light' | 'moderate' | 'heavy';

export interface TripEstimateRequest extends VehicleSpec {
  distance_km: number;
  terrain: TerrainType;
  average_gradient_pct: number;
  traffic: TrafficType;
  average_speed_kmh: number;
  fuel_price_per_litre: number;
}
export interface TripEstimateResponse {
  baseline_mpg: number;
  baseline_kml: number;
  estimated_trip_kml: number;
  fuel_required_litres: number;
  estimated_fuel_cost: number;
  terrain_factor: number;
  traffic_factor: number;
  speed_factor: number;
  gradient_factor: number;
  combined_adjustment_factor: number;
  efficiency_loss_pct: number;
  comparison_flat_light_cost: number;
  distance_km: number;
  fuel_price_per_litre: number;
  estimation_method: string;
  disclaimer: string;
}

// ── Fuel cost ─────────────────────────────────────────────────────────────────
export interface FuelCostRequest {
  distance_miles: number;
  mpg: number;
  fuel_price_per_gallon: number;
  trips_per_year: number;
}
export interface FuelCostResponse {
  gallons_needed: number;
  trip_fuel_cost: number;
  annual_fuel_cost: number;
  cost_per_mile: number;
  co2_lbs_per_trip: number;
}

// ── Metadata ──────────────────────────────────────────────────────────────────
export interface ValidOptions {
  model_year: { min: number; max: number; median: number };
  engine_cylinders: { values: number[]; median: number };
  engine_displacement_liters: { min: number; max: number; median: number };
  drivetrain: string[];
  transmission_type: string[];
  primary_fuel_type: string[];
  vehicle_class: string[];
}
export interface ModelMetrics {
  mae: number; rmse: number; r2: number;
  within_2_mpg_pct: number; within_3_mpg_pct: number;
}
export interface DatasetSummary {
  source: string; raw_records: number; conventional_records: number;
  train_records: number; test_records: number;
  avg_combined_mpg: number; median_combined_mpg: number;
  min_combined_mpg: number; max_combined_mpg: number;
  input_features_count: number; encoded_features_count: number;
}
export interface ModelComparison { model: string; mae: number; rmse: number; r2: number; is_active: boolean; }
export interface FeatureImportanceItem { feature: string; importance: number; percentage: number; group?: string; }
export interface TrendByYear  { year: number; count: number; avg_mpg: number; median_mpg: number; }
export interface TrendByClass { vehicle_class: string; count: number; avg_mpg: number; avg_displacement: number; }
export interface ScatterPoint { actual: number; predicted: number; }
export interface ResidualBucket { bucket: string; count: number; }
export interface SampleVehicle { label: string; specs: VehicleSpec; actual_combined_mpg: number; }
export interface FullMetadata {
  model_name: string; target_variable: string;
  hyperparameters: { n_estimators: number; max_depth: number; min_samples_split: number; min_samples_leaf: number; cv_rmse: number; };
  dataset_summary: DatasetSummary;
  metrics: ModelMetrics;
  model_comparison: ModelComparison[];
  grouped_feature_importance: FeatureImportanceItem[];
  top_encoded_features: FeatureImportanceItem[];
  actual_vs_predicted_sample: ScatterPoint[];
  residual_distribution: ResidualBucket[];
  valid_options: ValidOptions;
  trends: { by_year: TrendByYear[]; by_vehicle_class: TrendByClass[]; by_fuel_type: { fuel_type: string; count: number; avg_mpg: number; median_mpg: number; }[]; by_drivetrain: { drivetrain: string; count: number; avg_mpg: number; }[]; by_cylinders: { cylinders: number; count: number; avg_mpg: number; }[]; };
  sample_vehicles: SampleVehicle[];
}
