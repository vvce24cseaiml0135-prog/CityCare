"""Member 2: Classification API routes."""
from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.classification_service import (
    get_classification_status,
    predict_classification,
    train_classification_models,
)

router = APIRouter(prefix="/api/classification", tags=["Complaint Classification"])


class TrainClassificationRequest(BaseModel):
    feature_cols: List[str]
    target_col: str
    test_size: float = 0.2


class PredictClassificationRequest(BaseModel):
    inputs: Dict[str, Any]


@router.post("/train")
def train_classification(req: TrainClassificationRequest):
    try:
        return train_classification_models(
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
def predict(req: PredictClassificationRequest):
    try:
        return predict_classification(req.inputs)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/status")
def status():
    return get_classification_status()
