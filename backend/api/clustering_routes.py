"""Member 3: Clustering API routes."""
from typing import List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.clustering_service import get_clustering_status, train_clustering_model

router = APIRouter(prefix="/api/clustering", tags=["Maintenance Pattern Clustering"])


class TrainClusteringRequest(BaseModel):
    feature_cols: List[str]
    n_clusters: int = 3


@router.post("/train")
def train_clustering(req: TrainClusteringRequest):
    try:
        return train_clustering_model(
            feature_cols=req.feature_cols,
            n_clusters=req.n_clusters,
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status")
def status():
    return get_clustering_status()
