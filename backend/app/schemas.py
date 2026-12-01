"""Pydantic request/response models for the Fuel Efficiency API."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------------------------
# Shared vehicle spec (base for PredictRequest and CompareRequest vehicles)
# ---------------------------------------------------------------------------

class VehicleSpec(BaseModel):
    model_year: int = Field(..., ge=1984, le=2027)
    engine_cylinders: int = Field(..., ge=2, le=16)
    engine_displacement_liters: float = Field(..., ge=0.5, le=10.0)
    drivetrain: str
    transmission_type: str
    primary_fuel_type: str
    vehicle_class: str

    @field_validator("engine_displacement_liters")
    @classmethod
    def round_displacement(cls, v: float) -> float:
        return round(v, 1)


# ---------------------------------------------------------------------------
# Predict
# ---------------------------------------------------------------------------

class PredictRequest(VehicleSpec):
    model_config = {
        "json_schema_extra": {
            "example": {
                "model_year": 2022,
                "engine_cylinders": 4,
                "engine_displacement_liters": 2.5,
                "drivetrain": "Front-Wheel Drive",
                "transmission_type": "Automatic (S8)",
                "primary_fuel_type": "Regular Gasoline",
                "vehicle_class": "Midsize Cars",
            }
        }
    }


class PredictResponse(BaseModel):
    predicted_combined_mpg: float
    input_features: dict[str, Any]


# ---------------------------------------------------------------------------
# Compare
# ---------------------------------------------------------------------------

class CompareRequest(BaseModel):
    vehicle_a: VehicleSpec = Field(..., description="First vehicle")
    vehicle_b: VehicleSpec = Field(..., description="Second vehicle")
    fuel_price_per_gallon: float = Field(3.50, ge=0.5, le=20.0)
    annual_miles: int = Field(15000, ge=1000, le=200000)


class VehicleResult(BaseModel):
    predicted_mpg: float
    annual_gallons: float
    annual_fuel_cost: float


class CompareResponse(BaseModel):
    vehicle_a: VehicleResult
    vehicle_b: VehicleResult
    mpg_difference: float
    annual_cost_difference: float
    more_efficient: str   # "A" | "B" | "equal"
    annual_savings: float
    five_year_savings: float


# ---------------------------------------------------------------------------
# Fuel cost
# ---------------------------------------------------------------------------

class FuelCostRequest(BaseModel):
    distance_miles: float = Field(..., ge=1.0, le=1_000_000)
    mpg: float = Field(..., ge=1.0, le=150.0)
    fuel_price_per_gallon: float = Field(3.50, ge=0.1, le=20.0)
    trips_per_year: int = Field(1, ge=1, le=365)


class FuelCostResponse(BaseModel):
    gallons_needed: float
    trip_fuel_cost: float
    annual_fuel_cost: float
    cost_per_mile: float
    co2_lbs_per_trip: float    # 19.6 lb CO2 per gallon (EPA average)


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    preprocessor_loaded: bool
    metadata_loaded: bool
