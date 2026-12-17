from datetime import datetime
from collections import deque
from threading import Lock
from contextlib import asynccontextmanager

from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from prometheus_middleware import PrometheusMiddleware

from prometheus_metrics import get_prometheus_metrics
import database
import ai_repository

from config import (
    CORS_ORIGINS,
    APP_ENV,
    MONITORING_SCOPE,
    PUBLIC_DEMO_MODE,
)

from demo_security import PublicDemoSecurityMiddleware
from demo_data import seed_demo_data
from demo_services import (
    get_demo_application_health,
    get_demo_logs,
    get_demo_settings,
)
from demo_metrics import (
    collect_demo_metrics,
    generate_demo_history,
)

from monitor import collect_metrics
from metrics_collector import MetricsCollector
from settings_service import get_application_settings
from application_monitor import check_application
from logger import logger, LOG_FILE

from incident_engine import (
    run_incident_detection,
    get_incidents,
    get_incident_summary
)

from ai_engine import (
    analyze_incident,
    AIEngineError,
    AIConfigurationError,
    AIServiceError,
    AIResponseError,
    AIEvidenceError
)


# ==========================================
# APPLICATION LIFECYCLE
# ==========================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    # Require an isolated database for public demonstrations
    if PUBLIC_DEMO_MODE:
        if database.DB_PATH.name != "public-demo.db":
            raise RuntimeError(
                "Public demo requires a separate public-demo.db database."
            )

    if PUBLIC_DEMO_MODE:
        if database.DB_PATH.exists():
            raise RuntimeError(
                "Public demo requires a fresh database at startup."
            )

    # Initialize SQLite database
    database.initialize_database()

    # Initialize AI analysis repository
    ai_repository.initialize_ai_table()

    # Initialize synthetic portfolio demonstration data
    if PUBLIC_DEMO_MODE:
        if any(
            not item["incident_key"].startswith("demo_")
            for item in database.get_incidents()
        ):
            raise RuntimeError(
                "Non-demo incidents found in public database."
            )

        if any(
            item["analysis_type"] != "DEMO_SAMPLE"
            for item in ai_repository.get_all_analyses(limit=100)
        ):
            raise RuntimeError(
                "Non-demo reports found in public database."
            )

        seed_demo_data()

        logger.info(
            "Synthetic public demonstration data initialized"
        )

    logger.info(
        "SQLite database initialized successfully"
    )

    logger.info(
        "AI analysis repository initialized successfully"
    )

    # Public demo uses synthetic history only.
    if PUBLIC_DEMO_MODE:
        for snapshot in generate_demo_history():
            database.save_metrics(snapshot)

        logger.info("Synthetic monitoring history initialized")

        try:
            yield
        finally:
            logger.info("Public demo API stopped")

        return

    # Initialize automatic metrics collector
    collector = MetricsCollector(interval=10)

    app.state.metrics_collector = collector

    # Start background monitoring
    await collector.start()

    logger.info(
        "DevOps Copilot AI API started"
    )

    logger.info(
        f"Application environment: {APP_ENV}"
    )

    logger.info(
        f"Monitoring scope: {MONITORING_SCOPE}"
    )

    try:

        yield

    finally:

        # Gracefully stop background monitoring
        await collector.stop()

        logger.info(
            "DevOps Copilot AI API stopped"
        )
# ==========================================
# FASTAPI APPLICATION CONFIGURATION
# ==========================================

app = FastAPI(
    title="DevOps Copilot AI API",
    description=(
        "Intelligent System Monitoring, "
        "Persistent Incident Management, "
        "Historical Metrics, "
        "Evidence-Based AI Incident Analysis "
        "and AI Analysis History API"
    ),
    version="1.0.0",
    lifespan=lifespan
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

# Activate endpoint restrictions only in public demo mode
if PUBLIC_DEMO_MODE:
    app.add_middleware(PublicDemoSecurityMiddleware)


app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ==========================================
# PROMETHEUS MONITORING MIDDLEWARE
# ==========================================

app.add_middleware(PrometheusMiddleware)

# Prevent overlapping incident detection runs
detection_lock = Lock()


# ==========================================
# GENERAL ENDPOINTS
# ==========================================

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

            "prometheus_metrics": "/metrics/prometheus",

            "metrics_history": "/metrics/history",

            "metrics_collect": "/metrics/collect",

            "application_health": "/applications/health",

            "logs": "/logs",

            "incident_detection": "/incidents/detect",

            "incidents": "/incidents",

            "incident_summary": "/incidents/summary",

            "incident_details": "/incidents/{incident_id}",

            "incident_analysis": (
                "/incidents/{incident_id}/analyze"
            ),

            "incident_analysis_history": (
                "/incidents/{incident_id}/analyses"
            ),

            "latest_incident_analysis": (
                "/incidents/{incident_id}/analyses/latest"
            ),

            "all_ai_analyses": "/analyses",

            "ai_analysis_statistics": "/analyses/stats",

            "ai_analysis_details": (
                "/analyses/{analysis_id}"
            ),

            "database_statistics": "/database/stats",
            "settings": "/settings",

            "documentation": "/docs"
        }
    }


# ==========================================
# HEALTH ENDPOINTS
# ==========================================

@app.get("/health", tags=["Health"])
def health() -> dict:

    return {
        "status": "ok",

        "service": "devops-copilot-ai",

        "timestamp": datetime.now().astimezone().isoformat(
            timespec="seconds"
        )
    }


# ==========================================
# SYSTEM MONITORING ENDPOINTS
# ==========================================

@app.get("/metrics", tags=["Monitoring"])
def metrics() -> dict:

    if PUBLIC_DEMO_MODE:
        return collect_demo_metrics()

    return collect_metrics()
# ==========================================
# PROMETHEUS METRICS EXPORTER
# ==========================================

@app.get("/metrics/prometheus", tags=["Prometheus"])
def prometheus_metrics():

    data, content_type = get_prometheus_metrics()

    return Response(
        content=data,
        headers={
            "Content-Type": content_type
        }
    )

@app.post("/metrics/collect", tags=["Monitoring"])
def collect_and_store_metrics() -> dict:

    snapshot = collect_metrics()

    record_id = database.save_metrics(
        snapshot
    )

    return {
        "message": "Metrics collected successfully",

        "record_id": record_id,

        "snapshot": snapshot
    }


@app.get("/metrics/history", tags=["Monitoring"])
def metrics_history(
    limit: int = Query(
        default=100,
        ge=1,
        le=1000
    )
) -> dict:

    if PUBLIC_DEMO_MODE:
        snapshots = generate_demo_history()
        history = []

        for index, snapshot in enumerate(snapshots, start=1):
            values = snapshot["metrics"]

            history.append({
                "id": index,
                "timestamp": snapshot["timestamp"],
                "cpu_usage": values["cpu"]["usage_percent"],
                "memory_usage": values["memory"]["usage_percent"],
                "disk_usage": values["disk"]["usage_percent"],
                "cpu_status": values["cpu"]["status"],
                "memory_status": values["memory"]["status"],
                "disk_status": values["disk"]["status"],
                "overall_status": snapshot["status"],
            })

        history = list(reversed(history))[:limit]

    else:
        history = database.get_metrics_history(
            limit=limit
        )

    return {
        "total_records": len(history),

        "limit": limit,

        "metrics_history": history
    }


# ==========================================
# APPLICATION MONITORING ENDPOINTS
# ==========================================

@app.get(
    "/applications/health",
    tags=["Applications"]
)
def application_health() -> dict:

    if PUBLIC_DEMO_MODE:
        return get_demo_application_health()

    return check_application()


# ==========================================
# LOG MANAGEMENT ENDPOINTS
# ==========================================

@app.get("/logs", tags=["Logs"])
def get_logs(
    limit: int = Query(
        default=50,
        ge=1,
        le=200
    )
) -> dict:

    if PUBLIC_DEMO_MODE:
        return get_demo_logs(limit)

    if not LOG_FILE.exists():

        return {
            "total_logs": 0,
            "logs": []
        }

    with LOG_FILE.open(
        "r",
        encoding="utf-8"
    ) as file:

        recent_logs = deque(
            file,
            maxlen=limit
        )

    logs = []

    for line in recent_logs:

        parts = line.strip().split(
            " | ",
            2
        )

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


# ==========================================
# INCIDENT MANAGEMENT ENDPOINTS
# ==========================================

@app.post(
    "/incidents/detect",
    tags=["Incidents"]
)
def detect_incidents() -> dict:

    with detection_lock:

        return run_incident_detection()


@app.get(
    "/incidents",
    tags=["Incidents"]
)
def list_incidents() -> dict:

    with detection_lock:

        incidents = get_incidents()

        return {
            "total_incidents": len(incidents),

            "incidents": incidents
        }


@app.get(
    "/incidents/summary",
    tags=["Incidents"]
)
def incident_summary() -> dict:

    with detection_lock:

        return get_incident_summary()


@app.get(
    "/incidents/{incident_id}",
    tags=["Incidents"]
)
def incident_details(
    incident_id: str
) -> dict:

    incident = database.get_incident_by_id(
        incident_id
    )

    if incident is None:

        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    return incident


# ==========================================
# GENERATE AND SAVE AI INCIDENT ANALYSIS
# ==========================================

@app.post(
    "/incidents/{incident_id}/analyze",
    tags=["AI Analysis"]
)
def generate_incident_analysis(
    incident_id: str
) -> dict:

    # Retrieve incident from SQLite
    incident = database.get_incident_by_id(
        incident_id
    )

    # Verify incident exists
    if incident is None:

        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    try:

        # Generate evidence-based AI analysis
        result = analyze_incident(
            incident
        )

        # Save generated report in SQLite
        saved_analysis = ai_repository.save_analysis(
            result
        )

        return {
            "message": (
                "AI incident analysis generated "
                "and saved successfully"
            ),

            **saved_analysis
        }

    except AIConfigurationError:

        raise HTTPException(
            status_code=503,
            detail="AI service is not configured"
        )

    except AIServiceError:

        raise HTTPException(
            status_code=503,
            detail="AI service is temporarily unavailable"
        )

    except AIResponseError:

        raise HTTPException(
            status_code=502,
            detail="AI service returned an invalid response"
        )

    except AIEvidenceError:

        raise HTTPException(
            status_code=500,
            detail="Unable to collect incident evidence"
        )

    except AIEngineError:

        raise HTTPException(
            status_code=500,
            detail="Incident analysis failed"
        )


# ==========================================
# INCIDENT AI ANALYSIS HISTORY
# ==========================================

@app.get(
    "/incidents/{incident_id}/analyses",
    tags=["AI Analysis"]
)
def incident_analysis_history(
    incident_id: str,

    limit: int = Query(
        default=20,
        ge=1,
        le=100
    )
) -> dict:

    incident = database.get_incident_by_id(
        incident_id
    )

    if incident is None:

        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    analyses = ai_repository.get_incident_analyses(
        incident_id,
        limit=limit
    )

    return {
        "incident_id": incident_id,

        "total_analyses": len(analyses),

        "limit": limit,

        "analyses": analyses
    }


# ==========================================
# LATEST INCIDENT AI ANALYSIS
# ==========================================

@app.get(
    "/incidents/{incident_id}/analyses/latest",
    tags=["AI Analysis"]
)
def latest_incident_analysis(
    incident_id: str
) -> dict:

    incident = database.get_incident_by_id(
        incident_id
    )

    if incident is None:

        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    analysis = ai_repository.get_latest_analysis(
        incident_id
    )

    if analysis is None:

        raise HTTPException(
            status_code=404,
            detail="No AI analysis found for this incident"
        )

    return analysis


# ==========================================
# ALL AI ANALYSES
# ==========================================

@app.get(
    "/analyses",
    tags=["AI Analysis"]
)
def list_ai_analyses(
    limit: int = Query(
        default=20,
        ge=1,
        le=100
    )
) -> dict:

    analyses = ai_repository.get_all_analyses(
        limit=limit
    )

    return {
        "total_analyses": len(analyses),

        "limit": limit,

        "analyses": analyses
    }


# ==========================================
# AI ANALYSIS STATISTICS
# ==========================================

@app.get(
    "/analyses/stats",
    tags=["AI Analysis"]
)
def ai_analysis_statistics() -> dict:

    return ai_repository.get_analysis_statistics()


# ==========================================
# GET AI ANALYSIS BY ID
# ==========================================

@app.get(
    "/analyses/{analysis_id}",
    tags=["AI Analysis"]
)
def ai_analysis_details(
    analysis_id: str
) -> dict:

    analysis = ai_repository.get_analysis_by_id(
        analysis_id
    )

    if analysis is None:

        raise HTTPException(
            status_code=404,
            detail="AI analysis not found"
        )

    return analysis


# ==========================================
# DATABASE MANAGEMENT ENDPOINTS
# ==========================================

@app.get(
    "/database/stats",
    tags=["Database"]
)
def database_statistics() -> dict:

    return database.get_database_statistics()


# ==========================================
# SETTINGS ENDPOINT
# ==========================================

@app.get("/settings", tags=["Settings"])
def settings() -> dict:
    """Return read-only application configuration."""
    if PUBLIC_DEMO_MODE:
        return get_demo_settings(app.version)


    collector = getattr(
        app.state,
        "metrics_collector",
        None
    )

    if collector is None:
        raise HTTPException(
            status_code=503,
            detail="Metrics collector is not initialized"
        )

    return get_application_settings(
        application_version=app.version,
        collection_interval=collector.interval,
    )
