"""Member 1: Regression API routes."""
from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.prediction_service import (
    get_regression_status,
    predict_regression,
    train_regression_models,
)

router = APIRouter(prefix="/api/prediction", tags=["Maintenance Demand Prediction"])


class TrainRegressionRequest(BaseModel):
    feature_cols: List[str]
    target_col: str
    test_size: float = 0.2


class PredictRegressionRequest(BaseModel):
    inputs: Dict[str, Any]


@router.post("/train")
def train_regression(req: TrainRegressionRequest):
    try:
        return train_regression_models(
            feature_cols=req.feature_cols,
            target_col=req.target_col,
            test_size=req.test_size,
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/predict")
def predict(req: PredictRegressionRequest):
    try:
        return predict_regression(req.inputs)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/status")
def status():
    return get_regression_status()
