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
