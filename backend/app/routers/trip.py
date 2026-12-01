"""
POST /trip-estimate

Calculates indicative trip-level fuel estimates from a baseline vehicle MPG
prediction plus documented terrain/traffic adjustment factors.

IMPORTANT: The existing Random Forest model predicts vehicle-level baseline MPG
from EPA specifications. It was NOT trained on terrain, gradient, traffic, or
trip-level fuel consumption data. The adjustments applied here use explicitly
documented multipliers, NOT ML predictions. Results are labelled accordingly.

Conversion: km/L = US MPG / 2.35215
"""

from __future__ import annotations
from typing import Literal
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException
from app.model import state

router = APIRouter(prefix="/trip-estimate", tags=["Trip Planner"])

MPG_TO_KML = 2.35215  # 1 US MPG = 2.35215 km/L

# ---------------------------------------------------------------------------
# Terrain adjustment factors (multipliers applied to baseline km/L)
# Source: documented engineering assumptions for indicative estimates only.
# Replace with a trained trip-level model when suitable data is available.
# ---------------------------------------------------------------------------
TERRAIN_FACTORS: dict[str, float] = {
    "flat":        1.00,   # no adjustment
    "rolling":     0.93,   # ~7% reduction — moderate undulation
    "hilly":       0.84,   # ~16% reduction — significant gradient changes
    "mountainous": 0.72,   # ~28% reduction — sustained climbs/descents
}

TRAFFIC_FACTORS: dict[str, float] = {
    "light":    1.00,   # free-flow, no adjustment
    "moderate": 0.90,   # ~10% reduction — stop-start cycles
    "heavy":    0.78,   # ~22% reduction — urban congestion
}

# Speed efficiency curve: optimal ~80–90 km/h, penalty above and below
def speed_factor(speed_kmh: float) -> float:
    """
    Approximate aerodynamic drag + stop-start penalty.
    Returns a multiplier relative to 85 km/h baseline.
    """
    if speed_kmh <= 0:
        return 1.0
    optimal = 85.0
    if speed_kmh < optimal:
        # Below optimal: stop-start, idling penalty (mostly urban)
        penalty = 0.004 * (optimal - speed_kmh)
    else:
        # Above optimal: aerodynamic drag increases as v^2
        penalty = 0.003 * (speed_kmh - optimal)
    return max(0.5, 1.0 - penalty)


class TripEstimateRequest(BaseModel):
    # Vehicle baseline — predicted by RF model on the backend
    model_year: int = Field(..., ge=1984, le=2027)
    engine_cylinders: int = Field(..., ge=2, le=16)
    engine_displacement_liters: float = Field(..., ge=0.5, le=10.0)
    drivetrain: str
    transmission_type: str
    primary_fuel_type: str
    vehicle_class: str

    # Trip details
    distance_km: float = Field(..., ge=0.1, le=50_000, description="Trip distance in km")
    terrain: Literal["flat", "rolling", "hilly", "mountainous"] = "flat"
    average_gradient_pct: float = Field(0.0, ge=0.0, le=30.0, description="Average road gradient %")
    traffic: Literal["light", "moderate", "heavy"] = "light"
    average_speed_kmh: float = Field(80.0, ge=5.0, le=200.0)
    fuel_price_per_litre: float = Field(1.80, ge=0.10, le=10.0, description="Fuel price in local currency per litre")


class TripEstimateResponse(BaseModel):
    # Baseline
    baseline_mpg: float
    baseline_kml: float

    # Trip-adjusted
    estimated_trip_kml: float
    fuel_required_litres: float
    estimated_fuel_cost: float

    # Factor breakdown (multiplicative)
    terrain_factor: float
    traffic_factor: float
    speed_factor: float
    gradient_factor: float
    combined_adjustment_factor: float

    # Comparison
    efficiency_loss_pct: float          # % reduction vs baseline
    comparison_flat_light_cost: float   # same trip at flat/light/optimal speed

    # Metadata
    distance_km: float
    fuel_price_per_litre: float
    estimation_method: str              # always "documented_assumptions_v1"
    disclaimer: str


@router.post("", response_model=TripEstimateResponse)
def trip_estimate(body: TripEstimateRequest) -> TripEstimateResponse:
    if not state.is_ready:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    # 1. Get baseline MPG from the actual RF model
    vehicle_features = {
        "model_year":                  body.model_year,
        "engine_cylinders":            body.engine_cylinders,
        "engine_displacement_liters":  body.engine_displacement_liters,
        "drivetrain":                  body.drivetrain,
        "transmission_type":           body.transmission_type,
        "primary_fuel_type":           body.primary_fuel_type,
        "vehicle_class":               body.vehicle_class,
    }
    baseline_mpg = state.predict(vehicle_features)
    baseline_kml = round(baseline_mpg / MPG_TO_KML, 4)

    # 2. Apply adjustment factors (documented, not ML-predicted)
    t_factor = TERRAIN_FACTORS[body.terrain]
    tr_factor = TRAFFIC_FACTORS[body.traffic]
    sp_factor = round(speed_factor(body.average_speed_kmh), 4)

    # Additional gradient penalty: each 1% average gradient above 2% costs ~1.5%
    grad_penalty = max(0.0, (body.average_gradient_pct - 2.0) * 0.015)
    g_factor = round(max(0.50, 1.0 - grad_penalty), 4)

    combined = round(t_factor * tr_factor * sp_factor * g_factor, 4)

    # 3. Trip efficiency and cost
    trip_kml = round(baseline_kml * combined, 4)
    fuel_litres = round(body.distance_km / trip_kml, 3) if trip_kml > 0 else 0.0
    fuel_cost = round(fuel_litres * body.fuel_price_per_litre, 2)

    # 4. Flat/light baseline for comparison
    flat_kml = baseline_kml  # terrain=flat, traffic=light, speed=85 → all factors = 1.0
    flat_litres = round(body.distance_km / flat_kml, 3) if flat_kml > 0 else 0.0
    flat_cost = round(flat_litres * body.fuel_price_per_litre, 2)

    efficiency_loss_pct = round((1.0 - combined) * 100, 2)

    return TripEstimateResponse(
        baseline_mpg=baseline_mpg,
        baseline_kml=round(baseline_kml, 2),
        estimated_trip_kml=round(trip_kml, 2),
        fuel_required_litres=fuel_litres,
        estimated_fuel_cost=fuel_cost,
        terrain_factor=t_factor,
        traffic_factor=tr_factor,
        speed_factor=sp_factor,
        gradient_factor=g_factor,
        combined_adjustment_factor=combined,
        efficiency_loss_pct=efficiency_loss_pct,
        comparison_flat_light_cost=flat_cost,
        distance_km=body.distance_km,
        fuel_price_per_litre=body.fuel_price_per_litre,
        estimation_method="documented_assumptions_v1",
        disclaimer=(
            "Trip fuel estimates use documented adjustment factors applied to the "
            "EPA baseline MPG from the trained Random Forest model. They are "
            "indicative only. The RF model was not trained on trip-level, terrain, "
            "or traffic data. Real-world consumption will vary."
        ),
    )
