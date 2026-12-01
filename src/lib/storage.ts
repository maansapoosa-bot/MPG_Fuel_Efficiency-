/**
 * Client-side persistence for saved vehicles and trip history.
 * Uses localStorage so the app works without a user-auth backend.
 */
import type { VehicleSpec } from '../types';

export interface SavedVehicle {
  id: string;
  name: string;         // e.g. "My 2022 Camry"
  spec: VehicleSpec;
  predicted_mpg: number;
  saved_at: string;     // ISO timestamp
}

export interface TripRecord {
  id: string;
  vehicle_name: string;
  distance_km: number;
  terrain: string;
  traffic: string;
  baseline_mpg: number;
  trip_kml: number;
  fuel_litres: number;
  fuel_cost: number;
  fuel_price_per_litre: number;
  created_at: string;
}

const VEHICLES_KEY = 'milewise_vehicles';
const TRIPS_KEY    = 'milewise_trips';

function load<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as T[];
  } catch {
    return [];
  }
}

function save<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

export const vehicleStore = {
  all:    ()                      => load<SavedVehicle>(VEHICLES_KEY),
  add:    (v: SavedVehicle)       => save(VEHICLES_KEY, [...load<SavedVehicle>(VEHICLES_KEY), v]),
  remove: (id: string)            => save(VEHICLES_KEY, load<SavedVehicle>(VEHICLES_KEY).filter(v => v.id !== id)),
  update: (v: SavedVehicle)       => save(VEHICLES_KEY, load<SavedVehicle>(VEHICLES_KEY).map(x => x.id === v.id ? v : x)),
};

export const tripStore = {
  all:    ()               => load<TripRecord>(TRIPS_KEY),
  add:    (t: TripRecord)  => save(TRIPS_KEY, [t, ...load<TripRecord>(TRIPS_KEY)].slice(0, 50)),
  clear:  ()               => save(TRIPS_KEY, []),
};
