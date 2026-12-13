from datetime import datetime

from fastapi import FastAPI

from monitor import collect_metrics


# Initialize FastAPI application
app = FastAPI(
    title="DevOps Copilot AI API",
    description="Intelligent System Monitoring and Incident Management API",
    version="0.1.0",
)


# Welcome endpoint
@app.get("/", tags=["General"])
def home():
    return {
        "project": "DevOps Copilot AI",
        "message": "Welcome to DevOps Copilot AI",
        "version": app.version,
        "status": "running",
        "endpoints": {
            "health": "/health",
            "metrics": "/metrics",
            "documentation": "/docs"
        }
    }


# Health check endpoint
@app.get("/health", tags=["Health"])
def health():
    """Check whether the backend API is running."""

    return {
        "status": "ok",
        "service": "devops-copilot-ai",
        "timestamp": datetime.now().astimezone().isoformat(
            timespec="seconds"
        ),
    }


# System monitoring endpoint
@app.get("/metrics", tags=["Monitoring"])
def metrics():
    """Collect real-time CPU, RAM and disk utilization."""

    return collect_metrics()