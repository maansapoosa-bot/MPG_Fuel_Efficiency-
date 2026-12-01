"""POST /predict — returns a predicted combined MPG for the given vehicle specs."""

from fastapi import APIRouter, HTTPException

from app.model import state
from app.schemas import PredictRequest, PredictResponse

router = APIRouter(prefix="/predict", tags=["Prediction"])


@router.post("", response_model=PredictResponse)
def predict_mpg(body: PredictRequest) -> PredictResponse:
    if not state.is_ready:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    features = body.model_dump()
    predicted = state.predict(features)

    return PredictResponse(
        predicted_combined_mpg=predicted,
        input_features=features,
    )
