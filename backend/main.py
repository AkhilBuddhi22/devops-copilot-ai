from datetime import datetime
from collections import deque
from threading import Lock

from fastapi import FastAPI, Query

from monitor import collect_metrics
from application_monitor import check_application
from logger import LOG_FILE

from incident_engine import (
    run_incident_detection,
    get_incidents,
    get_incident_summary
)


app = FastAPI(
    title="DevOps Copilot AI API",
    description=(
        "Intelligent System Monitoring and "
        "Incident Management API"
    ),
    version="0.3.0"
)


# Prevent overlapping incident detection requests
detection_lock = Lock()


# Welcome endpoint
@app.get("/", tags=["General"])
def home() -> dict:

    return {
        "project": "DevOps Copilot AI",
        "message": "Welcome to DevOps Copilot AI",
        "version": app.version,
        "status": "running",
        "endpoints": {
            "health": "/health",
            "metrics": "/metrics",
            "application_health": "/applications/health",
            "logs": "/logs",
            "incident_detection": "/incidents/detect",
            "incidents": "/incidents",
            "incident_summary": "/incidents/summary",
            "documentation": "/docs"
        }
    }


# Backend health endpoint
@app.get("/health", tags=["Health"])
def health() -> dict:

    return {
        "status": "ok",
        "service": "devops-copilot-ai",
        "timestamp": datetime.now().astimezone().isoformat(
            timespec="seconds"
        )
    }


# System metrics endpoint
@app.get("/metrics", tags=["Monitoring"])
def metrics() -> dict:

    return collect_metrics()


# Application monitoring endpoint
@app.get("/applications/health", tags=["Applications"])
def application_health() -> dict:

    return check_application()


# Application logs endpoint
@app.get("/logs", tags=["Logs"])
def get_logs(
    limit: int = Query(default=50, ge=1, le=200)
) -> dict:

    if not LOG_FILE.exists():

        return {
            "total_logs": 0,
            "logs": []
        }

    with LOG_FILE.open("r", encoding="utf-8") as file:

        recent_logs = deque(file, maxlen=limit)

    logs = []

    for line in recent_logs:

        parts = line.strip().split(" | ", 2)

        if len(parts) == 3:

            logs.append({
                "timestamp": parts[0],
                "level": parts[1],
                "message": parts[2]
            })

    return {
        "total_logs": len(logs),
        "logs": logs
    }


# Trigger incident detection
@app.post("/incidents/detect", tags=["Incidents"])
def detect_incidents() -> dict:

    with detection_lock:

        return run_incident_detection()


# Retrieve all incidents
@app.get("/incidents", tags=["Incidents"])
def list_incidents() -> dict:

    with detection_lock:

        incidents = get_incidents()

        return {
            "total_incidents": len(incidents),
            "incidents": incidents
        }


# Retrieve incident summary
@app.get("/incidents/summary", tags=["Incidents"])
def incident_summary() -> dict:

    with detection_lock:

        return get_incident_summary()