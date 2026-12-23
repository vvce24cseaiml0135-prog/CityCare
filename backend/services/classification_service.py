"""Member 2: Complaint Classification Service."""
import json
import os
from typing import Any, Dict, List
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder
from sklearn.tree import DecisionTreeClassifier

from services.data_service import load_active_dataset
from utils.preprocessing import build_preprocessor, split_feature_types

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
os.makedirs(MODELS_DIR, exist_ok=True)

CLF_MODEL_PATH = os.path.join(MODELS_DIR, "classification_best_model.joblib")
CLF_ENCODER_PATH = os.path.join(MODELS_DIR, "classification_label_encoder.joblib")
CLF_META_PATH = os.path.join(MODELS_DIR, "classification_meta.json")


def train_classification_models(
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

    # Drop rows with missing target labels
    df_clean = df.dropna(subset=[target_col]).copy()
    df_clean[target_col] = df_clean[target_col].astype(str).str.strip()

    if df_clean[target_col].nunique() < 2:
        raise ValueError("Target column must have at least 2 distinct classes.")
    if len(df_clean) < 15:
        raise ValueError("Not enough valid rows (minimum 15) to train classification models.")

    X = df_clean[feature_cols]
    le = LabelEncoder()
    y = le.fit_transform(df_clean[target_col])
    class_names = [str(c) for c in le.classes_]

    # Stratify if all classes have >= 2 samples
    vc = pd.Series(y).value_counts()
    stratify_y = y if vc.min() >= 2 else None

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=stratify_y
    )

    num_cols, cat_cols = split_feature_types(df_clean, feature_cols)

    # Handle class imbalance with class_weight="balanced"
    candidates = {
        "Logistic Regression": LogisticRegression(max_iter=1000, class_weight="balanced", random_state=random_state),
        "Decision Tree Classifier": DecisionTreeClassifier(max_depth=10, class_weight="balanced", random_state=random_state),
        "Random Forest Classifier": RandomForestClassifier(n_estimators=100, max_depth=12, class_weight="balanced", random_state=random_state),
    }

    results = []
    best_name = None
    best_f1 = -1.0
    best_pipeline = None
    best_cm = None

    for name, estimator in candidates.items():
        preprocessor = build_preprocessor(num_cols, cat_cols, scale_numeric=(name == "Logistic Regression"))
        pipe = Pipeline(steps=[("preprocessor", preprocessor), ("model", estimator)])
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)

        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred, average="weighted", zero_division=0))
        rec = float(recall_score(y_test, y_pred, average="weighted", zero_division=0))
        f1 = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))

        results.append({
            "model": name,
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1_score": round(f1, 4),
        })

        if f1 > best_f1:
            best_f1 = f1
            best_name = name
            best_pipeline = pipe
            best_cm = confusion_matrix(y_test, y_pred, labels=list(range(len(class_names)))).tolist()

    joblib.dump(best_pipeline, CLF_MODEL_PATH)
    joblib.dump(le, CLF_ENCODER_PATH)

    # Class distribution
    class_dist_vc = df_clean[target_col].value_counts()
    class_distribution = [
        {"category": str(k), "count": int(v)} for k, v in class_dist_vc.items()
    ]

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

    meta = {
        "best_model": best_name,
        "target_col": target_col,
        "feature_cols": feature_cols,
        "feature_schema": feature_schema,
        "class_names": class_names,
        "metrics": results,
        "confusion_matrix": best_cm,
        "class_distribution": class_distribution,
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
    }

    with open(CLF_META_PATH, "w", encoding="utf-8") as f:
        json.dump(meta, f)

    return meta


def predict_classification(inputs: Dict[str, Any]) -> Dict[str, Any]:
    if not os.path.exists(CLF_MODEL_PATH) or not os.path.exists(CLF_META_PATH):
        raise FileNotFoundError("No trained classification model found. Please train the model first.")

    with open(CLF_META_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)

    pipe = joblib.load(CLF_MODEL_PATH)
    le = joblib.load(CLF_ENCODER_PATH)

    row = {col: inputs.get(col, None) for col in meta["feature_cols"]}
    input_df = pd.DataFrame([row])

    for item in meta["feature_schema"]:
        if item["type"] == "numeric":
            input_df[item["name"]] = pd.to_numeric(input_df[item["name"]], errors="coerce")

    pred_idx = int(pipe.predict(input_df)[0])
    pred_label = str(le.inverse_transform([pred_idx])[0])

    probabilities = {}
    if hasattr(pipe.named_steps["model"], "predict_proba"):
        probs = pipe.predict_proba(input_df)[0]
        probabilities = {
            str(cls): round(float(p), 4) for cls, p in zip(le.classes_, probs)
        }

    return {
        "predicted_category": pred_label,
        "probabilities": probabilities,
        "target_col": meta["target_col"],
        "model_used": meta["best_model"],
    }


def get_classification_status() -> Dict[str, Any]:
    if not os.path.exists(CLF_META_PATH):
        return {"trained": False}
    with open(CLF_META_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)
    return {"trained": True, **meta}
