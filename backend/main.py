"""CityCare FastAPI Application Entrypoint."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.classification_routes import router as classification_router
from api.clustering_routes import router as clustering_router
from api.dataset_routes import router as dataset_router
from api.prediction_routes import router as prediction_router

app = FastAPI(
    title="CityCare API",
    description="Urban Infrastructure and Maintenance Prediction System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://citycare-frontend-nerm.onrender.com",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dataset_router)
app.include_router(prediction_router)
app.include_router(classification_router)
app.include_router(clustering_router)


@app.get("/")
def home():
    return {
        "message": "CityCare Backend is running successfully!",
        "status": "Online",
        "docs": "/docs"
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": "CityCare", "tagline": "Smarter Cities, Better Maintenance."}
