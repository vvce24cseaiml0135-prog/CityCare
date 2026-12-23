"""Dataset management, EDA, synthetic demo generation, and dashboard statistics."""
import os
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
os.makedirs(DATA_DIR, exist_ok=True)

ACTIVE_DATASET_PATH = os.path.join(DATA_DIR, "active_dataset.csv")
ACTIVE_META_PATH = os.path.join(DATA_DIR, "active_meta.json")


def _save_meta(filename: str, is_synthetic: bool) -> None:
    import json
    with open(ACTIVE_META_PATH, "w", encoding="utf-8") as f:
        json.dump(
            {
                "filename": filename,
                "is_synthetic": is_synthetic,
                "uploaded_at": datetime.now().isoformat(),
            },
            f,
        )


def get_meta() -> Dict[str, Any]:
    import json
    if not os.path.exists(ACTIVE_META_PATH):
        return {"filename": None, "is_synthetic": False, "uploaded_at": None}
    with open(ACTIVE_META_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def has_active_dataset() -> bool:
    return os.path.exists(ACTIVE_DATASET_PATH)


def load_active_dataset() -> pd.DataFrame:
    if not has_active_dataset():
        raise FileNotFoundError("No dataset has been uploaded yet.")
    return pd.read_csv(ACTIVE_DATASET_PATH)


def save_uploaded_file(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    ext = os.path.splitext(filename)[1].lower()
    temp_path = os.path.join(DATA_DIR, f"upload_temp{ext}")
    with open(temp_path, "wb") as f:
        f.write(file_bytes)

    try:
        if ext == ".csv":
            df = pd.read_csv(temp_path)
        elif ext in (".xlsx", ".xls"):
            df = pd.read_excel(temp_path)
        else:
            raise ValueError("Unsupported file format. Please upload a .csv or .xlsx file.")
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

    if df.empty or len(df.columns) == 0:
        raise ValueError("Uploaded file is empty or has no valid columns.")

    # Clean column names slightly (strip whitespace)
    df.columns = [str(c).strip() for c in df.columns]
    df.to_csv(ACTIVE_DATASET_PATH, index=False)
    _save_meta(filename=filename, is_synthetic=False)
    return get_dataset_summary()


def generate_synthetic_dataset(n_rows: int = 450) -> Dict[str, Any]:
    """
    Generate a clearly labelled synthetic urban maintenance dataset
    for demonstration when no real municipal dataset is uploaded.
    """
    rng = np.random.default_rng(42)

    categories = ["Roads", "Drainage", "Streetlights", "Waste Management"]
    cat_probs = [0.32, 0.24, 0.22, 0.22]

    zones = ["North Zone", "South Zone", "East Zone", "West Zone", "Central District", "Industrial Park"]
    priorities = ["Low", "Medium", "High", "Critical"]
    asset_types = {
        "Roads": ["Asphalt Road", "Bridge Deck", "Sidewalk", "Traffic Signal"],
        "Drainage": ["Storm Drain", "Culvert", "Sewer Line", "Pump Station"],
        "Streetlights": ["LED Pole", "Smart Lamp", "Substation Feed", "Park Light"],
        "Waste Management": ["Smart Bin", "Collection Route", "Transfer Station", "Compactor"],
    }

    start_date = datetime(2025, 1, 1)
    dates = [
        (start_date + timedelta(days=int(d))).strftime("%Y-%m-%d")
        for d in rng.integers(0, 365, size=n_rows)
    ]

    chosen_cats = rng.choice(categories, size=n_rows, p=cat_probs)
    chosen_zones = rng.choice(zones, size=n_rows)
    chosen_assets = [rng.choice(asset_types[c]) for c in chosen_cats]

    # Structured numerical features with realistic correlations
    service_history = rng.integers(0, 15, size=n_rows)
    request_frequency = np.clip(
        rng.poisson(lam=3.5, size=n_rows) + (service_history // 3), 1, 25
    )

    priority_idx = np.clip(
        (request_frequency // 5) + rng.integers(0, 2, size=n_rows), 0, 3
    )
    chosen_priorities = [priorities[i] for i in priority_idx]

    # Repair duration depends on category, priority, and service history
    cat_base_hours = {"Roads": 14.0, "Drainage": 10.5, "Streetlights": 4.5, "Waste Management": 6.0}
    repair_duration = np.array([
        max(
            1.0,
            cat_base_hours[c]
            + p_i * 3.5
            + sh * 0.6
            + rng.normal(0, 2.2),
        )
        for c, p_i, sh in zip(chosen_cats, priority_idx, service_history)
    ]).round(2)

    maintenance_demand = np.clip(
        (request_frequency * 4.2 + repair_duration * 2.1 + service_history * 1.8 + rng.normal(0, 4.0)),
        5.0,
        150.0,
    ).round(2)

    df = pd.DataFrame({
        "request_id": [f"REQ-{1000 + i}" for i in range(n_rows)],
        "request_date": dates,
        "location_zone": chosen_zones,
        "request_type": chosen_cats,
        "asset_category": chosen_assets,
        "priority": chosen_priorities,
        "service_history": service_history,
        "request_frequency": request_frequency,
        "repair_duration_hrs": repair_duration,
        "maintenance_demand": maintenance_demand,
    })

    df.to_csv(ACTIVE_DATASET_PATH, index=False)
    _save_meta(filename="synthetic_citycare_demo.csv", is_synthetic=True)
    return get_dataset_summary()


def get_dataset_preview(limit: int = 50) -> Dict[str, Any]:
    df = load_active_dataset()
    meta = get_meta()
    preview_df = df.head(limit).replace({np.nan: None})
    return {
        "meta": meta,
        "columns": list(df.columns),
        "rows": preview_df.to_dict(orient="records"),
        "total_rows": int(len(df)),
    }


def get_dataset_summary() -> Dict[str, Any]:
    df = load_active_dataset()
    meta = get_meta()

    num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]
    cat_cols = [c for c in df.columns if c not in num_cols]

    missing_by_col = {col: int(df[col].isna().sum()) for col in df.columns}
    total_missing = int(sum(missing_by_col.values()))
    duplicate_rows = int(df.duplicated().sum())

    # Statistical summaries for numerical columns
    numeric_stats = []
    for col in num_cols:
        series = df[col].dropna()
        if len(series) == 0:
            continue
        q1 = float(series.quantile(0.25))
        q3 = float(series.quantile(0.75))
        iqr = q3 - q1
        outliers = int(((series < (q1 - 1.5 * iqr)) | (series > (q3 + 1.5 * iqr))).sum())
        numeric_stats.append({
            "column": col,
            "count": int(series.count()),
            "mean": round(float(series.mean()), 3),
            "std": round(float(series.std()), 3) if len(series) > 1 else 0.0,
            "min": round(float(series.min()), 3),
            "median": round(float(series.median()), 3),
            "max": round(float(series.max()), 3),
            "outliers_iqr": outliers,
        })

    categorical_stats = []
    for col in cat_cols:
        series = df[col].dropna().astype(str)
        top_val = series.mode().iloc[0] if len(series) > 0 else None
        categorical_stats.append({
            "column": col,
            "unique_count": int(series.nunique()),
            "top_value": top_val,
            "missing": missing_by_col[col],
        })

    return {
        "meta": meta,
        "row_count": int(len(df)),
        "column_count": int(len(df.columns)),
        "columns": list(df.columns),
        "numerical_columns": num_cols,
        "categorical_columns": cat_cols,
        "missing_values": missing_by_col,
        "total_missing": total_missing,
        "duplicate_rows": duplicate_rows,
        "numeric_stats": numeric_stats,
        "categorical_stats": categorical_stats,
    }


def _find_matching_column(df: pd.DataFrame, candidates: List[str]) -> Optional[str]:
    lower_map = {c.lower(): c for c in df.columns}
    for cand in candidates:
        if cand in lower_map:
            return lower_map[cand]
    for col in df.columns:
        cl = col.lower()
        for cand in candidates:
            if cand in cl:
                return col
    return None


def get_dashboard_overview() -> Dict[str, Any]:
    """Compute real overview statistics from the active dataset and any trained models."""
    if not has_active_dataset():
        return {"has_data": False, "meta": get_meta()}

    df = load_active_dataset()
    meta = get_meta()

    cat_col = _find_matching_column(df, ["request_type", "complaint_type", "category", "asset_category", "type"])
    zone_col = _find_matching_column(df, ["location_zone", "zone", "area", "district", "borough", "ward"])
    date_col = _find_matching_column(df, ["request_date", "date", "created_date", "timestamp"])

    total_requests = int(len(df))

    # Category counts
    category_counts = []
    road_count = 0
    drainage_count = 0
    streetlight_count = 0
    waste_count = 0

    if cat_col:
        vc = df[cat_col].fillna("Unknown").astype(str).value_counts()
        for name, count in vc.items():
            category_counts.append({"name": name, "count": int(count)})
            nl = name.lower()
            if "road" in nl or "pothole" in nl or "street" in nl and "light" not in nl:
                road_count += int(count)
            elif "drain" in nl or "sewer" in nl or "water" in nl:
                drainage_count += int(count)
            elif "light" in nl or "lamp" in nl:
                streetlight_count += int(count)
            elif "waste" in nl or "garbage" in nl or "trash" in nl or "sanitation" in nl:
                waste_count += int(count)

    # Zone counts
    zone_counts = []
    if zone_col:
        zvc = df[zone_col].fillna("Unknown").astype(str).value_counts().head(10)
        zone_counts = [{"zone": str(k), "count": int(v)} for k, v in zvc.items()]

    # Time series
    time_series = []
    if date_col:
        parsed = pd.to_datetime(df[date_col], errors="coerce").dropna()
        if len(parsed) > 0:
            monthly = parsed.dt.to_period("M").value_counts().sort_index()
            time_series = [{"period": str(p), "requests": int(c)} for p, c in monthly.items()]

    # Recent requests
    recent_df = df.head(10).replace({np.nan: None})
    recent_requests = recent_df.to_dict(orient="records")

    return {
        "has_data": True,
        "meta": meta,
        "total_requests": total_requests,
        "road_complaints": road_count,
        "drainage_complaints": drainage_count,
        "streetlight_complaints": streetlight_count,
        "waste_complaints": waste_count,
        "category_counts": category_counts,
        "zone_counts": zone_counts,
        "time_series": time_series,
        "recent_requests": recent_requests,
        "columns": list(df.columns),
    }
