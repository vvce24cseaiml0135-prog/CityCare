"""Dataset management and dashboard overview API routes."""
from fastapi import APIRouter, File, HTTPException, UploadFile
from services.data_service import (
    generate_synthetic_dataset,
    get_dashboard_overview,
    get_dataset_preview,
    get_dataset_summary,
    save_uploaded_file,
)
from services.prediction_service import get_regression_status
from services.classification_service import get_classification_status
from services.clustering_service import get_clustering_status

router = APIRouter(prefix="/api/dataset", tags=["Dataset Management"])


@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    try:
        content = await file.read()
        summary = save_uploaded_file(content, file.filename or "dataset.csv")
        return {"status": "success", "summary": summary}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process file: {str(e)}")


@router.post("/synthetic")
def load_synthetic_dataset():
    try:
        summary = generate_synthetic_dataset()
        return {"status": "success", "summary": summary}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/preview")
def preview_dataset(limit: int = 50):
    try:
        return get_dataset_preview(limit=limit)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/summary")
def dataset_summary():
    try:
        return get_dataset_summary()
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/dashboard")
def dashboard_overview():
    overview = get_dashboard_overview()
    reg_status = get_regression_status()
    clf_status = get_classification_status()
    clu_status = get_clustering_status()

    overview["ml_summary"] = {
        "regression": reg_status,
        "classification": clf_status,
        "clustering": clu_status,
    }
    return overview
