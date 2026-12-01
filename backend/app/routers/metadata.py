"""GET /metadata/* — serves model info, trends, feature importances, and presets."""

from typing import Any

from fastapi import APIRouter, HTTPException

from app.model import state

router = APIRouter(prefix="/metadata", tags=["Metadata"])


def _require_metadata() -> dict[str, Any]:
    if not state.metadata:
        raise HTTPException(status_code=503, detail="Metadata not loaded.")
    return state.metadata


@router.get("")
def get_full_metadata() -> dict[str, Any]:
    """Return the complete model_metadata.json payload."""
    return _require_metadata()


@router.get("/summary")
def get_summary() -> dict[str, Any]:
    """Model name, dataset summary, and performance metrics."""
    meta = _require_metadata()
    return {
        "model_name": meta.get("model_name"),
        "target_variable": meta.get("target_variable"),
        "hyperparameters": meta.get("hyperparameters"),
        "dataset_summary": meta.get("dataset_summary"),
        "metrics": meta.get("metrics"),
    }


@router.get("/model-comparison")
def get_model_comparison() -> list[dict[str, Any]]:
    return _require_metadata().get("model_comparison", [])


@router.get("/feature-importance")
def get_feature_importance() -> dict[str, Any]:
    meta = _require_metadata()
    return {
        "grouped": meta.get("grouped_feature_importance", []),
        "top_encoded": meta.get("top_encoded_features", []),
    }


@router.get("/trends")
def get_trends() -> dict[str, Any]:
    return _require_metadata().get("trends", {})


@router.get("/evaluation")
def get_evaluation() -> dict[str, Any]:
    meta = _require_metadata()
    return {
        "actual_vs_predicted_sample": meta.get("actual_vs_predicted_sample", []),
        "residual_distribution": meta.get("residual_distribution", []),
    }


@router.get("/valid-options")
def get_valid_options() -> dict[str, Any]:
    return _require_metadata().get("valid_options", {})


@router.get("/sample-vehicles")
def get_sample_vehicles() -> list[dict[str, Any]]:
    return _require_metadata().get("sample_vehicles", [])
