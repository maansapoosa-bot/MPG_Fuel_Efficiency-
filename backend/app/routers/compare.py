"""POST /compare — predict and compare two vehicles side-by-side."""

from fastapi import APIRouter, HTTPException

from app.model import state
from app.schemas import CompareRequest, CompareResponse, VehicleResult

router = APIRouter(prefix="/compare", tags=["Comparison"])

CO2_LBS_PER_GALLON = 19.6  # EPA average for gasoline


@router.post("", response_model=CompareResponse)
def compare_vehicles(body: CompareRequest) -> CompareResponse:
    if not state.is_ready:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    mpg_a = state.predict(body.vehicle_a.model_dump())
    mpg_b = state.predict(body.vehicle_b.model_dump())

    gallons_a = round(body.annual_miles / mpg_a, 2)
    gallons_b = round(body.annual_miles / mpg_b, 2)
    cost_a = round(gallons_a * body.fuel_price_per_gallon, 2)
    cost_b = round(gallons_b * body.fuel_price_per_gallon, 2)

    mpg_diff = round(mpg_a - mpg_b, 2)
    cost_diff = round(abs(cost_a - cost_b), 2)

    if mpg_a > mpg_b:
        more_efficient = "A"
        annual_savings = round(cost_b - cost_a, 2)
    elif mpg_b > mpg_a:
        more_efficient = "B"
        annual_savings = round(cost_a - cost_b, 2)
    else:
        more_efficient = "equal"
        annual_savings = 0.0

    return CompareResponse(
        vehicle_a=VehicleResult(
            predicted_mpg=mpg_a,
            annual_gallons=gallons_a,
            annual_fuel_cost=cost_a,
        ),
        vehicle_b=VehicleResult(
            predicted_mpg=mpg_b,
            annual_gallons=gallons_b,
            annual_fuel_cost=cost_b,
        ),
        mpg_difference=mpg_diff,
        annual_cost_difference=cost_diff,
        more_efficient=more_efficient,
        annual_savings=annual_savings,
        five_year_savings=round(annual_savings * 5, 2),
    )
