"""Member 3: Maintenance Pattern Clustering (K-Means) Service."""
import json
import os
from typing import Any, Dict, List
import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score

from services.data_service import load_active_dataset
from utils.preprocessing import build_preprocessor, split_feature_types

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
os.makedirs(MODELS_DIR, exist_ok=True)

CLU_MODEL_PATH = os.path.join(MODELS_DIR, "clustering_kmeans.joblib")
CLU_META_PATH = os.path.join(MODELS_DIR, "clustering_meta.json")


def _describe_cluster(row_means: Dict[str, float], global_means: Dict[str, float]) -> str:
    """
    Generate a data-driven cluster description by comparing cluster feature means
    against global dataset means (never hardcoded or randomly assigned).
    """
    if not global_means:
        return "Cluster profile based on categorical attributes"

    ratios = []
    for col, val in row_means.items():
        g_val = global_means.get(col, 0.0)
        if g_val > 0:
            ratios.append(val / g_val)

    if not ratios:
        return "Balanced maintenance pattern"

    avg_ratio = float(np.mean(ratios))
    if avg_ratio >= 1.25:
        return "High Maintenance Demand (above-average workload/frequency)"
    elif avg_ratio <= 0.80:
        return "Low Maintenance Demand (below-average workload/frequency)"
    else:
        return "Moderate Maintenance Demand (near-average workload)"


def train_clustering_model(
    feature_cols: List[str],
    n_clusters: int = 3,
    random_state: int = 42,
) -> Dict[str, Any]:
    df = load_active_dataset()

    if not feature_cols:
        raise ValueError("Please select at least one feature column for clustering.")
    if n_clusters < 2 or n_clusters > 10:
        raise ValueError("Number of clusters (k) must be between 2 and 10.")
    if len(df) < n_clusters + 2:
        raise ValueError("Dataset has too few rows for the requested number of clusters.")

    X = df[feature_cols].copy()
    num_cols, cat_cols = split_feature_types(df, feature_cols)

    preprocessor = build_preprocessor(num_cols, cat_cols, scale_numeric=True)
    X_processed = preprocessor.fit_transform(X)

    kmeans = KMeans(n_clusters=n_clusters, random_state=random_state, n_init="auto")
    labels = kmeans.fit_predict(X_processed)

    inertia = float(kmeans.inertia_)
    sil_score = float(silhouette_score(X_processed, labels)) if len(set(labels)) > 1 else 0.0

    # 2D PCA for visualization
    n_comp = min(2, X_processed.shape[1])
    pca = PCA(n_components=n_comp, random_state=random_state)
    coords = pca.fit_transform(X_processed)

    pca_points = []
    sample_limit = min(len(coords), 300)
    for i in range(sample_limit):
        pca_points.append({
            "x": round(float(coords[i, 0]), 4),
            "y": round(float(coords[i, 1]), 4) if n_comp > 1 else 0.0,
            "cluster": int(labels[i]),
        })

    # Cluster profiles based on actual data
    df_profile = df[feature_cols].copy()
    df_profile["cluster"] = labels

    global_means = {
        col: float(pd.to_numeric(df_profile[col], errors="coerce").mean())
        for col in num_cols
        if pd.to_numeric(df_profile[col], errors="coerce").notna().any()
    }

    cluster_profiles = []
    cluster_distribution = []
    for cid in range(n_clusters):
        sub = df_profile[df_profile["cluster"] == cid]
        count = int(len(sub))
        pct = round(count / len(df_profile) * 100, 1)

        num_summary = {}
        for col in num_cols:
            s = pd.to_numeric(sub[col], errors="coerce").dropna()
            num_summary[col] = round(float(s.mean()), 2) if len(s) > 0 else 0.0

        cat_summary = {}
        for col in cat_cols:
            s = sub[col].dropna().astype(str)
            cat_summary[col] = s.mode().iloc[0] if len(s) > 0 else "N/A"

        description = _describe_cluster(num_summary, global_means)

        cluster_profiles.append({
            "cluster_id": cid,
            "label": f"Cluster {cid}",
            "count": count,
            "percentage": pct,
            "description": description,
            "numeric_means": num_summary,
            "top_categories": cat_summary,
        })
        cluster_distribution.append({
            "cluster": f"Cluster {cid}",
            "count": count,
            "percentage": pct,
        })

    joblib.dump({"preprocessor": preprocessor, "kmeans": kmeans}, CLU_MODEL_PATH)

    meta = {
        "n_clusters": n_clusters,
        "feature_cols": feature_cols,
        "numerical_columns": num_cols,
        "categorical_columns": cat_cols,
        "silhouette_score": round(sil_score, 4),
        "inertia": round(inertia, 2),
        "cluster_distribution": cluster_distribution,
        "cluster_profiles": cluster_profiles,
        "pca_points": pca_points,
    }

    with open(CLU_META_PATH, "w", encoding="utf-8") as f:
        json.dump(meta, f)

    return meta


def get_clustering_status() -> Dict[str, Any]:
    if not os.path.exists(CLU_META_PATH):
        return {"trained": False}
    with open(CLU_META_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)
    return {"trained": True, **meta}
