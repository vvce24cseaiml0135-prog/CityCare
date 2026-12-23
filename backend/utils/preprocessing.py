"""Shared preprocessing utilities for CityCare ML pipelines."""
from typing import List, Tuple
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


def split_feature_types(df: pd.DataFrame, feature_cols: List[str]) -> Tuple[List[str], List[str]]:
    """Separate selected feature columns into numerical and categorical lists."""
    num_cols = []
    cat_cols = []
    for col in feature_cols:
        if pd.api.types.is_numeric_dtype(df[col]):
            num_cols.append(col)
        else:
            cat_cols.append(col)
    return num_cols, cat_cols


def build_preprocessor(num_cols: List[str], cat_cols: List[str], scale_numeric: bool = True) -> ColumnTransformer:
    """
    Build a scikit-learn ColumnTransformer that handles missing values,
    scales numerical features (optional), and one-hot encodes categorical features.
    Fit this ONLY on training data to prevent data leakage.
    """
    transformers = []

    if num_cols:
        num_steps = [("imputer", SimpleImputer(strategy="median"))]
        if scale_numeric:
            num_steps.append(("scaler", StandardScaler()))
        transformers.append(("num", Pipeline(steps=num_steps), num_cols))

    if cat_cols:
        cat_pipeline = Pipeline(steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ])
        transformers.append(("cat", cat_pipeline, cat_cols))

    return ColumnTransformer(transformers=transformers, remainder="drop")
