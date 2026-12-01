import axios, { type AxiosError } from 'axios';
import type {
  CompareRequest, CompareResponse,
  FullMetadata,
  FuelCostRequest, FuelCostResponse,
  PredictRequest, PredictResponse,
  TripEstimateRequest, TripEstimateResponse,
} from '../types';

// In production (Vercel), set VITE_API_URL to your Render backend URL.
// Locally it falls back to localhost:8000.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 90_000,  // 90s — covers worst-case Render free tier cold start
});

function extractMessage(err: unknown): string {
  const ae = err as AxiosError<{ detail?: string }>;
  return ae?.response?.data?.detail ?? ae?.message ?? 'Request failed';
}

async function post<T>(url: string, body: unknown): Promise<T> {
  try { return (await api.post<T>(url, body)).data; }
  catch (e) { throw new Error(extractMessage(e)); }
}

async function get<T>(url: string): Promise<T> {
  try { return (await api.get<T>(url)).data; }
  catch (e) { throw new Error(extractMessage(e)); }
}

export const fetchMetadata    = ()                        => get<FullMetadata>('/metadata');
export const predictMpg       = (b: PredictRequest)       => post<PredictResponse>('/predict', b);
export const compareVehicles  = (b: CompareRequest)       => post<CompareResponse>('/compare', b);
export const calcFuelCost     = (b: FuelCostRequest)      => post<FuelCostResponse>('/fuel-cost', b);
export const estimateTrip     = (b: TripEstimateRequest)  => post<TripEstimateResponse>('/trip-estimate', b);
export const checkHealth      = ()                        => get<{ status: string }>('/health');
# Tue Dec  1 11:25:33 IST 2026
