"""POST /fuel-cost — calculate fuel cost and CO2 for a given trip."""

from fastapi import APIRouter

from app.schemas import FuelCostRequest, FuelCostResponse

router = APIRouter(prefix="/fuel-cost", tags=["Fuel Cost"])

CO2_LBS_PER_GALLON = 19.6  # EPA average for gasoline/diesel


@router.post("", response_model=FuelCostResponse)
def calculate_fuel_cost(body: FuelCostRequest) -> FuelCostResponse:
    gallons = round(body.distance_miles / body.mpg, 3)
    trip_cost = round(gallons * body.fuel_price_per_gallon, 2)
    annual_cost = round(trip_cost * body.trips_per_year, 2)
    cost_per_mile = round(body.fuel_price_per_gallon / body.mpg, 4)
    co2 = round(gallons * CO2_LBS_PER_GALLON, 2)

    return FuelCostResponse(
        gallons_needed=gallons,
        trip_fuel_cost=trip_cost,
        annual_fuel_cost=annual_cost,
        cost_per_mile=cost_per_mile,
        co2_lbs_per_trip=co2,
    )
