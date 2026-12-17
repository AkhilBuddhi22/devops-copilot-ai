import os
from pathlib import Path


# ==========================================
# BASE DIRECTORY
# ==========================================

BASE_DIR = Path(__file__).resolve().parent


# ==========================================
# APPLICATION CONFIGURATION
# ==========================================

APP_NAME = "DevOps Copilot AI"

APP_ENV = os.getenv(
    "APP_ENV",
    "development"
)

MONITORING_SCOPE = os.getenv(
    "MONITORING_SCOPE",
    "local-host"
)


# ==========================================
# DATABASE CONFIGURATION
# ==========================================

DB_PATH = Path(
    os.getenv(
        "DB_PATH",
        str(BASE_DIR / "devops_copilot.db")
    )
).resolve()


# ==========================================
# LOGGING CONFIGURATION
# ==========================================

LOG_DIR = Path(
    os.getenv(
        "LOG_DIR",
        str(BASE_DIR / "logs")
    )
).resolve()

LOG_FILE = LOG_DIR / "app.log"


# ==========================================
# APPLICATION HEALTH MONITORING
# ==========================================

APP_HEALTH_URL = os.getenv(
    "APP_HEALTH_URL",
    "http://127.0.0.1:8000/health"
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

# ==========================================
# INFRASTRUCTURE MONITORING THRESHOLDS
# ==========================================

CPU_WARNING_THRESHOLD = 70
CPU_CRITICAL_THRESHOLD = 90

MEMORY_WARNING_THRESHOLD = 75
MEMORY_CRITICAL_THRESHOLD = 90

DISK_WARNING_THRESHOLD = 80
DISK_CRITICAL_THRESHOLD = 95


# ==========================================
# PUBLIC DEMO CONFIGURATION
# ==========================================

PUBLIC_DEMO_MODE = os.getenv(
    "PUBLIC_DEMO_MODE",
    "false"
).strip().lower() in ("true", "1", "yes", "on")


# ==========================================
# PUBLIC DEMO STORAGE ISOLATION
# ==========================================

if PUBLIC_DEMO_MODE:

    import tempfile
    import atexit
    import logging

    _PUBLIC_DEMO_DIRECTORY = tempfile.TemporaryDirectory(
        prefix="devops-copilot-demo-"
    )

    _PUBLIC_DEMO_ROOT = Path(
        _PUBLIC_DEMO_DIRECTORY.name
    ).resolve()

    DB_PATH = _PUBLIC_DEMO_ROOT / "public-demo.db"

    LOG_DIR = _PUBLIC_DEMO_ROOT / "logs"

    LOG_FILE = LOG_DIR / "app.log"

    APP_ENV = "public-demo"

    MONITORING_SCOPE = "synthetic-demo"

    def _cleanup_public_demo_storage():

        logging.shutdown()

        _PUBLIC_DEMO_DIRECTORY.cleanup()

    atexit.register(_cleanup_public_demo_storage)
