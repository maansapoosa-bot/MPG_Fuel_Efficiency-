"""
Singleton model state: loads the RF model, ColumnTransformer preprocessor,
and model_metadata.json once at startup and exposes them app-wide.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

ROOT_DIR = Path(__file__).resolve().parents[2]  # repo root: backend/app/ -> backend/ -> repo
ARTIFACTS_DIR = ROOT_DIR / "artifacts"


class ModelState:
    rf_model: Any = None
    preprocessor: Any = None
    metadata: dict[str, Any] = {}

    # Feature definitions — must match prepare_artifacts.py exactly
    NUMERICAL_FEATURES = [
        "model_year",
        "engine_cylinders",
        "engine_displacement_liters",
    ]
    CATEGORICAL_FEATURES = [
        "drivetrain",
        "transmission_type",
        "primary_fuel_type",
        "vehicle_class",
    ]
    SELECTED_FEATURES = NUMERICAL_FEATURES + CATEGORICAL_FEATURES

    # Medians used during training (from prepare_artifacts.py notebook cell [92])
    # Loaded from metadata at startup so they stay in sync.
    _cylinders_median: float = 6.0
    _displacement_median: float = 3.0

    def load(self) -> None:
        model_path = ARTIFACTS_DIR / "best_random_forest.pkl"
        pre_path = ARTIFACTS_DIR / "preprocessor.pkl"
        meta_path = ARTIFACTS_DIR / "model_metadata.json"

        for p in (model_path, pre_path, meta_path):
            if not p.exists():
                raise FileNotFoundError(
                    f"Required artifact not found: {p}. "
                    "Run backend/scripts/prepare_artifacts.py first."
                )

        self.rf_model = joblib.load(model_path)
        self.preprocessor = joblib.load(pre_path)
        with open(meta_path, encoding="utf-8") as f:
            self.metadata = json.load(f)

        # Pull training medians from metadata so imputation is always consistent
        vo = self.metadata.get("valid_options", {})
        self._cylinders_median = float(vo.get("engine_cylinders", {}).get("median", 6))
        self._displacement_median = float(
            vo.get("engine_displacement_liters", {}).get("median", 3.0)
        )

    @property
    def is_ready(self) -> bool:
        return (
            self.rf_model is not None
            and self.preprocessor is not None
            and bool(self.metadata)
        )

    def predict(self, features: dict[str, Any]) -> float:
        """
        Apply the same preprocessing used in training (median imputation,
        ColumnTransformer) then run the RF model.
        """
        row = dict(features)

        # Median imputation for numerical features (mirrors notebook cell [92])
        if row.get("engine_cylinders") is None:
            row["engine_cylinders"] = self._cylinders_median
        if row.get("engine_displacement_liters") is None:
            row["engine_displacement_liters"] = self._displacement_median

        # "Unknown" fill for categoricals
        for col in ("drivetrain", "transmission_type"):
            if not row.get(col):
                row[col] = "Unknown"

        df = pd.DataFrame([row], columns=self.SELECTED_FEATURES)
        X_encoded = self.preprocessor.transform(df)
        prediction = self.rf_model.predict(X_encoded)
        return round(float(prediction[0]), 2)


# Module-level singleton — shared across the FastAPI app
state = ModelState()
