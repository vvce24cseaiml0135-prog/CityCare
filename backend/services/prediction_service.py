"""Member 1: Maintenance Demand Prediction (Regression) Service."""
import json
import os
from typing import Any, Dict, List
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeRegressor

from services.data_service import load_active_dataset
from utils.preprocessing import build_preprocessor, split_feature_types

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
os.makedirs(MODELS_DIR, exist_ok=True)

REG_MODEL_PATH = os.path.join(MODELS_DIR, "regression_best_model.joblib")
REG_META_PATH = os.path.join(MODELS_DIR, "regression_meta.json")


def train_regression_models(
    feature_cols: List[str],
    target_col: str,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Dict[str, Any]:
    df = load_active_dataset()

    if target_col not in df.columns:
        raise ValueError(f"Target column '{target_col}' not found in dataset.")
    if target_col in feature_cols:
        feature_cols = [c for c in feature_cols if c != target_col]
    if not feature_cols:
        raise ValueError("Please select at least one feature column.")

    # Drop rows with missing target
    df_clean = df.dropna(subset=[target_col]).copy()
    df_clean[target_col] = pd.to_numeric(df_clean[target_col], errors="coerce")
    df_clean = df_clean.dropna(subset=[target_col])

    if len(df_clean) < 15:
        raise ValueError("Not enough valid rows (minimum 15) to train regression models.")

    X = df_clean[feature_cols]
    y = df_clean[target_col].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state
    )

    num_cols, cat_cols = split_feature_types(df_clean, feature_cols)

    candidates = {
        "Linear Regression": LinearRegression(),
        "Decision Tree Regressor": DecisionTreeRegressor(max_depth=8, random_state=random_state),
        "Random Forest Regressor": RandomForestRegressor(n_estimators=100, max_depth=12, random_state=random_state),
    }

    results = []
    best_name = None
    best_r2 = -float("inf")
    best_pipeline = None
    best_predictions = None

    for name, estimator in candidates.items():
        preprocessor = build_preprocessor(num_cols, cat_cols, scale_numeric=(name == "Linear Regression"))
        pipe = Pipeline(steps=[("preprocessor", preprocessor), ("model", estimator)])
        # Fit ONLY on training data to avoid data leakage
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)

        mae = float(mean_absolute_error(y_test, y_pred))
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
        r2 = float(r2_score(y_test, y_pred))

        results.append({
            "model": name,
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "r2_score": round(r2, 4),
        })

        if r2 > best_r2:
            best_r2 = r2
            best_name = name
            best_pipeline = pipe
            best_predictions = y_pred

    # Save best model with Joblib
    joblib.dump(best_pipeline, REG_MODEL_PATH)

    # Feature schema for prediction form
    feature_schema = []
    for col in feature_cols:
        if col in num_cols:
            feature_schema.append({
                "name": col,
                "type": "numeric",
                "default": round(float(df_clean[col].median()), 2) if df_clean[col].notna().any() else 0.0,
            })
        else:
            options = sorted(df_clean[col].dropna().astype(str).unique().tolist())[:50]
            feature_schema.append({
                "name": col,
                "type": "categorical",
                "options": options,
                "default": options[0] if options else "",
            })

    actual_vs_predicted = [
        {"index": i + 1, "actual": round(float(a), 3), "predicted": round(float(p), 3)}
        for i, (a, p) in enumerate(zip(y_test[:60], best_predictions[:60]))
    ]

    meta = {
        "best_model": best_name,
        "target_col": target_col,
        "feature_cols": feature_cols,
        "feature_schema": feature_schema,
        "metrics": results,
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "mean_predicted_demand": round(float(np.mean(best_predictions)), 2),
    }

    with open(REG_META_PATH, "w", encoding="utf-8") as f:
        json.dump(meta, f)

    return {
        **meta,
        "actual_vs_predicted": actual_vs_predicted,
    }


def predict_regression(inputs: Dict[str, Any]) -> Dict[str, Any]:
    if not os.path.exists(REG_MODEL_PATH) or not os.path.exists(REG_META_PATH):
        raise FileNotFoundError("No trained regression model found. Please train the model first.")

    with open(REG_META_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)

    pipe = joblib.load(REG_MODEL_PATH)
    row = {col: inputs.get(col, None) for col in meta["feature_cols"]}
    input_df = pd.DataFrame([row])

    # Coerce numeric columns
    for item in meta["feature_schema"]:
        if item["type"] == "numeric":
            input_df[item["name"]] = pd.to_numeric(input_df[item["name"]], errors="coerce")

    pred = float(pipe.predict(input_df)[0])
    return {
        "predicted_value": round(pred, 3),
        "target_col": meta["target_col"],
        "model_used": meta["best_model"],
    }


def get_regression_status() -> Dict[str, Any]:
    if not os.path.exists(REG_META_PATH):
        return {"trained": False}
    with open(REG_META_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)
    return {"trained": True, **meta}
