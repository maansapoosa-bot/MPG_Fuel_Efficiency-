"""
FastAPI application for the Fuel Efficiency MPG Predictor.

Start with:
    cd backend
    uvicorn app.main:app --reload --port 8000
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.model import state
from app.routers import compare, fuel_cost, metadata, predict, trip
from app.schemas import HealthResponse


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    state.load()
    print("Model, preprocessor, and metadata loaded.")
    yield


app = FastAPI(
    title="Fuel Efficiency MPG Predictor",
    description="Predicts EPA Combined MPG using a tuned Random Forest Regressor.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "https://*.vercel.app",          # Vercel preview deployments
        "https://mpg-fuel-efficiency.vercel.app",  # update with your actual domain
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(predict.router)
app.include_router(compare.router)
app.include_router(fuel_cost.router)
app.include_router(trip.router)
app.include_router(metadata.router)


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health() -> HealthResponse:
    return HealthResponse(
        status="ok" if state.is_ready else "degraded",
        model_loaded=state.rf_model is not None,
        preprocessor_loaded=state.preprocessor is not None,
        metadata_loaded=bool(state.metadata),
    )


@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    return {"message": "Fuel Efficiency API v2", "docs": "/docs", "health": "/health"}
