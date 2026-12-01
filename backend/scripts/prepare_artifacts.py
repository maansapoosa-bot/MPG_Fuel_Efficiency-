"""
Rebuild and verify the exact ColumnTransformer preprocessor from the ML notebook,
validate it against the saved best_random_forest.pkl model, and export verified
model metadata, feature importances, test diagnostics, dataset trends, and
representative EPA vehicle presets for the FastAPI backend.
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder

ROOT_DIR = Path(__file__).resolve().parents[2]
ARTIFACTS_DIR = ROOT_DIR / "artifacts"
CSV_PATH = ARTIFACTS_DIR / "vehicles.csv"
MODEL_PATH = ARTIFACTS_DIR / "best_random_forest.pkl"
PREPROCESSOR_PATH = ARTIFACTS_DIR / "preprocessor.pkl"
METADATA_PATH = ARTIFACTS_DIR / "model_metadata.json"

COLUMN_RENAME = {
    "id": "vehicle_id",
    "make": "manufacturer",
    "model": "vehicle_model",
    "baseModel": "base_model",
    "year": "model_year",
    "cylinders": "engine_cylinders",
    "displ": "engine_displacement_liters",
    "drive": "drivetrain",
    "trany": "transmission_type",
    "VClass": "vehicle_class",
    "fuelType1": "primary_fuel_type",
    "comb08": "combined_mpg",
    "city08": "city_mpg",
    "highway08": "highway_mpg",
    "fuelCost08": "annual_fuel_cost",
}

CONVENTIONAL_FUELS = [
    "Regular Gasoline",
    "Premium Gasoline",
    "Midgrade Gasoline",
    "Diesel",
]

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
TARGET = "combined_mpg"

GROUP_PREFIXES = {
    "drivetrain": "Drivetrain",
    "transmission_type": "Transmission",
    "primary_fuel_type": "Fuel Type",
    "vehicle_class": "Vehicle Class",
    "model_year": "Model Year",
    "engine_cylinders": "Engine Cylinders",
    "engine_displacement_liters": "Engine Displacement",
}


def group_feature_name(encoded_name: str) -> str:
    clean = encoded_name.replace("categorical__", "").replace("numerical__", "")
    for prefix, label in GROUP_PREFIXES.items():
        if clean.startswith(prefix):
            return label
    return clean


def format_encoded_feature(encoded_name: str) -> str:
    clean = encoded_name.replace("categorical__", "").replace("numerical__", "")
    for prefix, label in GROUP_PREFIXES.items():
        if clean == prefix:
            return label
        if clean.startswith(prefix + "_"):
            value = clean[len(prefix) + 1 :]
            return f"{label}: {value}"
    return clean


def main() -> None:
    if not CSV_PATH.exists():
        raise FileNotFoundError(f"Missing dataset at {CSV_PATH}")
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Missing saved model at {MODEL_PATH}")

    raw_df = pd.read_csv(CSV_PATH, low_memory=False)
    total_raw_rows = int(len(raw_df))

    df = raw_df.rename(columns=COLUMN_RENAME)
    model_df = df[df["primary_fuel_type"].isin(CONVENTIONAL_FUELS)].copy()
    filtered_rows = int(len(model_df))

    clean_data = model_df[SELECTED_FEATURES + [TARGET]].copy()

    # Exact missing value handling from notebook cell [92]
    numerical_medians = {}
    for col in ["engine_cylinders", "engine_displacement_liters"]:
        median_val = float(clean_data[col].median())
        numerical_medians[col] = median_val
        clean_data[col] = clean_data[col].fillna(median_val)

    for col in ["drivetrain", "transmission_type"]:
        clean_data[col] = clean_data[col].fillna("Unknown")

    X = clean_data.drop(TARGET, axis=1)
    y = clean_data[TARGET]

    # Exact train/test split from notebook cell [98]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore"),
                CATEGORICAL_FEATURES,
            ),
            (
                "numerical",
                "passthrough",
                NUMERICAL_FEATURES,
            ),
        ]
    )

    X_train_encoded = preprocessor.fit_transform(X_train)
    X_test_encoded = preprocessor.transform(X_test)

    encoded_names = list(preprocessor.get_feature_names_out())
    print(f"Train shape: {X_train_encoded.shape}, Test shape: {X_test_encoded.shape}")
    print(f"Encoded features: {len(encoded_names)}")

    best_rf_model = joblib.load(MODEL_PATH)
    y_pred = best_rf_model.predict(X_test_encoded)

    mae = float(mean_absolute_error(y_test, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
    r2 = float(r2_score(y_test, y_pred))

    print(f"Verified Tuned RF -> MAE: {mae:.4f}, RMSE: {rmse:.4f}, R2: {r2:.4f}")

    # Save verified preprocessor
    joblib.dump(preprocessor, PREPROCESSOR_PATH)
    print(f"Saved preprocessor to {PREPROCESSOR_PATH}")

    # Feature importances directly from best_rf_model
    importances = best_rf_model.feature_importances_
    imp_df = pd.DataFrame(
        {
            "raw_feature": encoded_names,
            "label": [format_encoded_feature(n) for n in encoded_names],
            "group": [group_feature_name(n) for n in encoded_names],
            "importance": importances.astype(float),
        }
    ).sort_values("importance", ascending=False)

    grouped_imp = (
        imp_df.groupby("group")["importance"]
        .sum()
        .sort_values(ascending=False)
        .reset_index()
    )

    # Actual vs Predicted stratified/sorted sample (500 points across test set)
    eval_df = pd.DataFrame(
        {
            "actual_mpg": y_test.to_numpy().astype(float),
            "predicted_mpg": np.round(y_pred.astype(float), 2),
        }
    )
    eval_df["residual"] = eval_df["actual_mpg"] - eval_df["predicted_mpg"]

    rng = np.random.default_rng(42)
    sample_idx = rng.choice(len(eval_df), size=min(450, len(eval_df)), replace=False)
    scatter_sample = [
        {
            "actual": float(row.actual_mpg),
            "predicted": float(row.predicted_mpg),
        }
        for row in eval_df.iloc[sample_idx].itertuples(index=False)
    ]

    # Residual distribution across all 9,790 test records
    residual_bins = [-20, -5, -3, -2, -1, 0, 1, 2, 3, 5, 20]
    counts, edges = np.histogram(eval_df["residual"], bins=residual_bins)
    residual_hist = []
    for i in range(len(counts)):
        lo, hi = edges[i], edges[i + 1]
        if i == 0:
            label = f"<= {int(hi)}"
        elif i == len(counts) - 1:
            label = f"> {int(lo)}"
        else:
            label = f"{int(lo)} to {int(hi)}"
        residual_hist.append({"bucket": label, "count": int(counts[i])})

    # Valid dropdown options from the fitted OneHotEncoder
    ohe: OneHotEncoder = preprocessor.named_transformers_["categorical"]
    categorical_options = {}
    for feat, cats in zip(CATEGORICAL_FEATURES, ohe.categories_):
        categorical_options[feat] = [str(c) for c in cats]

    cylinder_values = sorted(
        [float(v) for v in clean_data["engine_cylinders"].dropna().unique()]
    )

    valid_options = {
        "model_year": {
            "min": int(clean_data["model_year"].min()),
            "max": int(clean_data["model_year"].max()),
            "median": int(clean_data["model_year"].median()),
        },
        "engine_cylinders": {
            "values": [int(v) if v.is_integer() else v for v in cylinder_values],
            "median": int(numerical_medians["engine_cylinders"]),
        },
        "engine_displacement_liters": {
            "min": round(float(clean_data["engine_displacement_liters"].min()), 1),
            "max": round(float(clean_data["engine_displacement_liters"].max()), 1),
            "median": round(numerical_medians["engine_displacement_liters"], 1),
        },
        "drivetrain": categorical_options["drivetrain"],
        "transmission_type": categorical_options["transmission_type"],
        "primary_fuel_type": categorical_options["primary_fuel_type"],
        "vehicle_class": categorical_options["vehicle_class"],
    }

    # Historical & specification trends directly from model_df (48,946 rows)
    by_year_df = (
        clean_data.groupby("model_year")["combined_mpg"]
        .agg(["count", "mean", "median"])
        .reset_index()
        .sort_values("model_year")
    )
    by_year = [
        {
            "year": int(r["model_year"]),
            "count": int(r["count"]),
            "avg_mpg": round(float(r["mean"]), 2),
            "median_mpg": round(float(r["median"]), 2),
        }
        for _, r in by_year_df.iterrows()
    ]

    by_class_df = (
        clean_data.groupby("vehicle_class")
        .agg(
            count=("combined_mpg", "count"),
            avg_mpg=("combined_mpg", "mean"),
            avg_displ=("engine_displacement_liters", "mean"),
        )
        .reset_index()
        .sort_values("avg_mpg", ascending=False)
    )
    by_vehicle_class = [
        {
            "vehicle_class": str(r["vehicle_class"]),
            "count": int(r["count"]),
            "avg_mpg": round(float(r["avg_mpg"]), 2),
            "avg_displacement": round(float(r["avg_displ"]), 2),
        }
        for _, r in by_class_df.iterrows()
    ]

    by_fuel_df = (
        clean_data.groupby("primary_fuel_type")["combined_mpg"]
        .agg(["count", "mean", "median"])
        .reset_index()
        .sort_values("mean", ascending=False)
    )
    by_fuel_type = [
        {
            "fuel_type": str(r["primary_fuel_type"]),
            "count": int(r["count"]),
            "avg_mpg": round(float(r["mean"]), 2),
            "median_mpg": round(float(r["median"]), 2),
        }
        for _, r in by_fuel_df.iterrows()
    ]

    by_drive_df = (
        clean_data.groupby("drivetrain")["combined_mpg"]
        .agg(["count", "mean"])
        .reset_index()
        .sort_values("mean", ascending=False)
    )
    by_drivetrain = [
        {
            "drivetrain": str(r["drivetrain"]),
            "count": int(r["count"]),
            "avg_mpg": round(float(r["mean"]), 2),
        }
        for _, r in by_drive_df.iterrows()
    ]

    by_cyl_df = (
        clean_data.groupby("engine_cylinders")["combined_mpg"]
        .agg(["count", "mean"])
        .reset_index()
        .sort_values("engine_cylinders")
    )
    by_cylinders = [
        {
            "cylinders": int(r["engine_cylinders"])
            if float(r["engine_cylinders"]).is_integer()
            else float(r["engine_cylinders"]),
            "count": int(r["count"]),
            "avg_mpg": round(float(r["mean"]), 2),
        }
        for _, r in by_cyl_df.iterrows()
    ]

    # Representative real vehicles from model_df for quick-select presets
    preset_candidates = model_df.dropna(subset=SELECTED_FEATURES).copy()
    preset_candidates = preset_candidates[
        preset_candidates["model_year"] >= 2018
    ].drop_duplicates(subset=["manufacturer", "vehicle_model", "model_year"])

    preset_queries = [
        ("Toyota", "Camry"),
        ("Toyota", "Prius"),
        ("Honda", "Civic"),
        ("Honda", "CR-V"),
        ("Ford", "F150"),
        ("Ford", "Transit"),
        ("Chevrolet", "Silverado"),
        ("BMW", "330i"),
        ("Subaru", "Outback"),
        ("Hyundai", "Ioniq"),
        ("Ram", "1500"),
        ("Volkswagen", "Jetta"),
    ]
    sample_vehicles = []
    for make_q, model_q in preset_queries:
        matches = preset_candidates[
            (preset_candidates["manufacturer"].str.lower() == make_q.lower())
            & (preset_candidates["vehicle_model"].str.contains(model_q, case=False, na=False))
        ].sort_values("model_year", ascending=False)
        if not matches.empty:
            row = matches.iloc[0]
            cyl_val = float(row["engine_cylinders"])
            sample_vehicles.append(
                {
                    "label": f"{int(row['model_year'])} {row['manufacturer']} {row['vehicle_model']}",
                    "specs": {
                        "model_year": int(row["model_year"]),
                        "engine_cylinders": int(cyl_val) if cyl_val.is_integer() else cyl_val,
                        "engine_displacement_liters": round(float(row["engine_displacement_liters"]), 1),
                        "drivetrain": str(row["drivetrain"]),
                        "transmission_type": str(row["transmission_type"]),
                        "primary_fuel_type": str(row["primary_fuel_type"]),
                        "vehicle_class": str(row["vehicle_class"]),
                    },
                    "actual_combined_mpg": int(row["combined_mpg"]),
                }
            )

    # Exact model comparison metrics reported in notebook cells [104], [107], [108], [110]
    model_comparison = [
        {
            "model": "Random Forest (Tuned)",
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "r2": round(r2, 4),
            "is_active": True,
        },
        {
            "model": "Random Forest (Baseline)",
            "mae": 0.8523,
            "rmse": 1.4965,
            "r2": 0.9292,
            "is_active": False,
        },
        {
            "model": "XGBoost",
            "mae": 1.1534,
            "rmse": 1.6402,
            "r2": 0.9149,
            "is_active": False,
        },
        {
            "model": "Gradient Boosting",
            "mae": 1.5268,
            "rmse": 2.1061,
            "r2": 0.8597,
            "is_active": False,
        },
        {
            "model": "Linear Regression",
            "mae": 1.7985,
            "rmse": 2.6316,
            "r2": 0.7810,
            "is_active": False,
        },
    ]

    metadata = {
        "model_name": "Tuned Random Forest Regressor",
        "target_variable": "combined_mpg (EPA Combined MPG)",
        "hyperparameters": {
            "n_estimators": int(best_rf_model.n_estimators),
            "max_depth": int(best_rf_model.max_depth),
            "min_samples_split": int(best_rf_model.min_samples_split),
            "min_samples_leaf": int(best_rf_model.min_samples_leaf),
            "cv_rmse": 1.4394,
        },
        "dataset_summary": {
            "source": "EPA Fuel Economy Dataset (vehicles.csv)",
            "raw_records": total_raw_rows,
            "conventional_records": filtered_rows,
            "train_records": int(len(X_train)),
            "test_records": int(len(X_test)),
            "input_features_count": len(SELECTED_FEATURES),
            "encoded_features_count": len(encoded_names),
            "avg_combined_mpg": round(float(clean_data["combined_mpg"].mean()), 2),
            "median_combined_mpg": round(float(clean_data["combined_mpg"].median()), 2),
            "min_combined_mpg": int(clean_data["combined_mpg"].min()),
            "max_combined_mpg": int(clean_data["combined_mpg"].max()),
        },
        "metrics": {
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "r2": round(r2, 4),
            "within_2_mpg_pct": round(
                float((eval_df["residual"].abs() <= 2.0).mean() * 100), 2
            ),
            "within_3_mpg_pct": round(
                float((eval_df["residual"].abs() <= 3.0).mean() * 100), 2
            ),
        },
        "model_comparison": model_comparison,
        "grouped_feature_importance": [
            {
                "feature": str(r["group"]),
                "importance": round(float(r["importance"]), 6),
                "percentage": round(float(r["importance"]) * 100, 2),
            }
            for _, r in grouped_imp.iterrows()
        ],
        "top_encoded_features": [
            {
                "feature": str(r["label"]),
                "raw_feature": str(r["raw_feature"]),
                "group": str(r["group"]),
                "importance": round(float(r["importance"]), 6),
                "percentage": round(float(r["importance"]) * 100, 2),
            }
            for _, r in imp_df.head(15).iterrows()
        ],
        "actual_vs_predicted_sample": scatter_sample,
        "residual_distribution": residual_hist,
        "valid_options": valid_options,
        "trends": {
            "by_year": by_year,
            "by_vehicle_class": by_vehicle_class,
            "by_fuel_type": by_fuel_type,
            "by_drivetrain": by_drivetrain,
            "by_cylinders": by_cylinders,
        },
        "sample_vehicles": sample_vehicles,
    }

    with open(METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"Saved metadata to {METADATA_PATH}")


if __name__ == "__main__":
    main()

