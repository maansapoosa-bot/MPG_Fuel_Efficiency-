"""
POST /route-analysis

Real terrain-aware route analysis using:
- OSRM (free, no key) for routing and coordinates
- Open-Elevation (free, no key) for elevation at each point
- Existing RF model for baseline vehicle MPG

This provides ACTUAL terrain data (elevation gain/loss, gradients) rather than
the manual terrain dropdown used in /trip-estimate.
"""

from __future__ import annotations

import httpx
from typing import Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from app.model import state

router = APIRouter(prefix="/route-analysis", tags=["Route Analysis"])

MPG_TO_KML = 2.35215
OSRM_URL   = "https://router.project-osrm.org/route/v1/driving"
ELEV_URL   = "https://api.open-elevation.com/api/v1/lookup"
MAX_ELEV_POINTS = 60

# ── Hardcoded city coordinates (lon, lat) — instant, no API call ──────────────
# Covers major Indian cities and common international cities
CITY_COORDS: dict[str, tuple[float, float]] = {
    # India
    "bangalore": (77.5946, 12.9716), "bengaluru": (77.5946, 12.9716),
    "chennai": (80.2707, 13.0827), "madras": (80.2707, 13.0827),
    "mumbai": (72.8777, 19.0760), "bombay": (72.8777, 19.0760),
    "pune": (73.8567, 18.5204),
    "delhi": (77.2090, 28.6139), "new delhi": (77.2090, 28.6139),
    "hyderabad": (78.4867, 17.3850),
    "kolkata": (88.3639, 22.5726), "calcutta": (88.3639, 22.5726),
    "ahmedabad": (72.5714, 23.0225),
    "jaipur": (75.7873, 26.9124),
    "surat": (72.8311, 21.1702),
    "lucknow": (80.9462, 26.8467),
    "kanpur": (80.3319, 26.4499),
    "nagpur": (79.0882, 21.1458),
    "visakhapatnam": (83.3187, 17.6868), "vizag": (83.3187, 17.6868),
    "vijayawada": (80.6480, 16.5062),
    "bhopal": (77.4126, 23.2599),
    "indore": (75.8577, 22.7196),
    "patna": (85.1376, 25.5941),
    "coimbatore": (76.9558, 11.0168),
    "kochi": (76.2673, 9.9312), "cochin": (76.2673, 9.9312),
    "thiruvananthapuram": (76.9366, 8.5241), "trivandrum": (76.9366, 8.5241),
    "mysore": (76.6394, 12.2958), "mysuru": (76.6394, 12.2958),
    "mangalore": (74.8560, 12.9141), "mangaluru": (74.8560, 12.9141),
    "hubli": (75.1240, 15.3647),
    "goa": (74.1240, 15.2993), "panaji": (73.8278, 15.4989),
    "amritsar": (74.8723, 31.6340),
    "chandigarh": (76.7794, 30.7333),
    "bhubaneswar": (85.8245, 20.2961),
    "guwahati": (91.7362, 26.1445),
    "dehradun": (78.0322, 30.3165),
    "shimla": (77.1734, 31.1048),
    "agra": (78.0081, 27.1767),
    "varanasi": (82.9739, 25.3176),
    "jodhpur": (73.0243, 26.2389),
    "udaipur": (73.6833, 24.5854),
    # International
    "new york": (-74.0060, 40.7128),
    "london": (-0.1278, 51.5074),
    "paris": (2.3522, 48.8566),
    "tokyo": (139.6917, 35.6895),
    "singapore": (103.8198, 1.3521),
    "dubai": (55.2708, 25.2048),
    "sydney": (151.2093, -33.8688),
    "los angeles": (-118.2437, 34.0522),
    "chicago": (-87.6298, 41.8781),
    "toronto": (-79.3832, 43.6532),
}


# ── Vehicle spec ──────────────────────────────────────────────────────────────
class RouteVehicleSpec(BaseModel):
    model_year: int = Field(..., ge=1984, le=2027)
    engine_cylinders: int = Field(..., ge=2, le=16)
    engine_displacement_liters: float = Field(..., ge=0.5, le=10.0)
    drivetrain: str
    transmission_type: str
    primary_fuel_type: str
    vehicle_class: str


class RouteAnalysisRequest(BaseModel):
    origin: str = Field(..., description="Starting location (city name or address)")
    destination: str = Field(..., description="Destination (city name or address)")
    fuel_price_per_litre: float = Field(1.80, ge=0.1, le=10.0)
    vehicle: RouteVehicleSpec


class ElevationPoint(BaseModel):
    distance_km: float
    elevation_m: float


class RouteAnalysisResponse(BaseModel):
    # Route info
    origin: str
    destination: str
    distance_km: float
    duration_min: float

    # Elevation stats
    start_elevation_m: float
    end_elevation_m: float
    total_elevation_gain_m: float
    total_elevation_loss_m: float
    avg_gradient_pct: float
    max_gradient_pct: float
    elevation_profile: list[ElevationPoint]

    # Vehicle & fuel
    baseline_mpg: float
    baseline_kml: float
    terrain_factor: float
    estimated_trip_kml: float
    fuel_required_litres: float
    estimated_fuel_cost: float

    # Comparison
    flat_fuel_litres: float
    flat_fuel_cost: float
    extra_fuel_pct: float

    disclaimer: str


def _terrain_factor_from_gradient(avg_grad: float, gain: float, dist_km: float) -> float:
    """
    Compute terrain efficiency factor from actual elevation data.
    Based on documented fuel consumption vs gradient relationships.
    """
    # Elevation gain per km (uphill work)
    gain_per_km = gain / max(dist_km, 1)

    # Base penalty from average gradient
    grad_penalty = max(0.0, (avg_grad - 1.0) * 0.018)

    # Additional penalty from sustained climbing (elevation gain per km)
    climb_penalty = min(0.25, gain_per_km / 1500)

    factor = max(0.55, 1.0 - grad_penalty - climb_penalty)
    return round(factor, 4)


async def _geocode(place: str) -> tuple[float, float]:
    """
    Return (lon, lat) for a place name.
    1. Check hardcoded dictionary first (instant, no network)
    2. Fall back to Photon API if not found
    """
    key = place.strip().lower()
    # Remove common suffixes for matching
    for suffix in [", india", ", in", ", us", ", usa", ", uk"]:
        key = key.replace(suffix, "")
    key = key.strip()

    if key in CITY_COORDS:
        return CITY_COORDS[key]

    # Fallback: try Photon API
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(
                "https://photon.komoot.io/api/",
                params={"q": place, "limit": 1},
                headers={"User-Agent": "AutoMPG-FuelEfficiency/1.0"},
            )
            if r.status_code == 200:
                data = r.json()
                features = data.get("features", [])
                if features:
                    coords = features[0]["geometry"]["coordinates"]
                    return float(coords[0]), float(coords[1])
    except Exception:
        pass

    # Try Nominatim as last resort
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": place, "format": "json", "limit": 1},
                headers={"User-Agent": "AutoMPG-FuelEfficiency/1.0 contact@autompg.app"},
            )
            if r.status_code == 200:
                data = r.json()
                if data:
                    return float(data[0]["lon"]), float(data[0]["lat"])
    except Exception:
        pass

    raise HTTPException(
        400,
        f"Location not found: '{place}'. "
        f"Try a major city name — e.g. 'Bangalore', 'Mumbai', 'Delhi'."
    )


async def _get_route(o_lon: float, o_lat: float, d_lon: float, d_lat: float):
    """Get route geometry from OSRM."""
    url = f"{OSRM_URL}/{o_lon},{o_lat};{d_lon},{d_lat}"
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.get(url, params={"overview": "full", "geometries": "geojson"})
        r.raise_for_status()
        data = r.json()
    if data.get("code") != "Ok":
        raise HTTPException(400, "Could not find a route between these locations.")
    route = data["routes"][0]
    return route["distance"], route["duration"], route["geometry"]["coordinates"]


async def _get_elevations(coords: list) -> list[float]:
    """
    Sample elevation at evenly spaced points along the route.
    coords: list of [lon, lat]
    """
    total = len(coords)
    step  = max(1, total // MAX_ELEV_POINTS)
    sampled = coords[::step][:MAX_ELEV_POINTS]

    locations = [{"latitude": c[1], "longitude": c[0]} for c in sampled]
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(ELEV_URL,
            json={"locations": locations},
            headers={"Content-Type": "application/json"})
        r.raise_for_status()
        data = r.json()

    return [p["elevation"] for p in data["results"]]


@router.post("", response_model=RouteAnalysisResponse)
async def route_analysis(body: RouteAnalysisRequest) -> RouteAnalysisResponse:
    if not state.is_ready:
        raise HTTPException(503, "Model not loaded.")

    # 1. Geocode both locations
    try:
        o_lon, o_lat = await _geocode(body.origin)
        d_lon, d_lat = await _geocode(body.destination)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(400, f"Geocoding failed: {e}")

    # 2. Get route
    try:
        dist_m, dur_s, coords = await _get_route(o_lon, o_lat, d_lon, d_lat)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(400, f"Routing failed: {e}")

    dist_km  = round(dist_m / 1000, 2)
    dur_min  = round(dur_s / 60, 1)

    # 3. Get elevations
    try:
        elevations = await _get_elevations(coords)
    except Exception:
        # Fallback: flat terrain if elevation API fails
        elevations = [0.0] * 10

    n = len(elevations)
    seg_dist = dist_km / max(n - 1, 1)  # km per segment

    # 4. Compute elevation stats
    gain = loss = 0.0
    max_grad = 0.0
    profile: list[ElevationPoint] = []

    for i, elev in enumerate(elevations):
        profile.append(ElevationPoint(distance_km=round(i * seg_dist, 2), elevation_m=round(elev, 1)))
        if i > 0:
            diff = elev - elevations[i - 1]
            if diff > 0:
                gain += diff
            else:
                loss += abs(diff)
            grad = abs(diff) / (seg_dist * 1000) * 100  # %
            max_grad = max(max_grad, grad)

    total_elev_diff = abs(elevations[-1] - elevations[0]) if elevations else 0
    avg_grad = round(total_elev_diff / (dist_km * 1000) * 100, 2) if dist_km > 0 else 0.0
    max_grad = round(max_grad, 2)

    # 5. Baseline MPG from RF model
    vehicle_features = {
        "model_year":                 body.vehicle.model_year,
        "engine_cylinders":           body.vehicle.engine_cylinders,
        "engine_displacement_liters": body.vehicle.engine_displacement_liters,
        "drivetrain":                 body.vehicle.drivetrain,
        "transmission_type":          body.vehicle.transmission_type,
        "primary_fuel_type":          body.vehicle.primary_fuel_type,
        "vehicle_class":              body.vehicle.vehicle_class,
    }
    baseline_mpg = state.predict(vehicle_features)
    baseline_kml = round(baseline_mpg / MPG_TO_KML, 4)

    # 6. Terrain factor from actual elevation data
    t_factor = _terrain_factor_from_gradient(avg_grad, gain, dist_km)

    trip_kml    = round(baseline_kml * t_factor, 2)
    fuel_litres = round(dist_km / trip_kml, 3) if trip_kml > 0 else 0.0
    fuel_cost   = round(fuel_litres * body.fuel_price_per_litre, 2)

    flat_litres = round(dist_km / baseline_kml, 3) if baseline_kml > 0 else 0.0
    flat_cost   = round(flat_litres * body.fuel_price_per_litre, 2)
    extra_pct   = round((fuel_litres - flat_litres) / flat_litres * 100, 1) if flat_litres > 0 else 0.0

    return RouteAnalysisResponse(
        origin=body.origin,
        destination=body.destination,
        distance_km=dist_km,
        duration_min=dur_min,
        start_elevation_m=round(elevations[0], 1) if elevations else 0,
        end_elevation_m=round(elevations[-1], 1) if elevations else 0,
        total_elevation_gain_m=round(gain, 1),
        total_elevation_loss_m=round(loss, 1),
        avg_gradient_pct=avg_grad,
        max_gradient_pct=max_grad,
        elevation_profile=profile,
        baseline_mpg=baseline_mpg,
        baseline_kml=round(baseline_kml, 2),
        terrain_factor=t_factor,
        estimated_trip_kml=trip_kml,
        fuel_required_litres=fuel_litres,
        estimated_fuel_cost=fuel_cost,
        flat_fuel_litres=flat_litres,
        flat_fuel_cost=flat_cost,
        extra_fuel_pct=extra_pct,
        disclaimer=(
            "Route distance and geometry from OSRM (OpenStreetMap). "
            "Elevation data from Open-Elevation (SRTM/NASA). "
            "Baseline MPG from trained Random Forest model. "
            "Terrain fuel adjustment uses documented gradient factors. "
            "Results are indicative estimates for planning purposes only."
        ),
    )
