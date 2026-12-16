import os
import platform
import logging

from datetime import datetime
from logging.handlers import RotatingFileHandler

from config import (
    APP_NAME,
    APP_ENV,
    MONITORING_SCOPE,
    CPU_WARNING_THRESHOLD,
    CPU_CRITICAL_THRESHOLD,
    MEMORY_WARNING_THRESHOLD,
    MEMORY_CRITICAL_THRESHOLD,
    DISK_WARNING_THRESHOLD,
    DISK_CRITICAL_THRESHOLD,
)

from application_monitor import (
    TIMEOUT,
    WARNING_RESPONSE_TIME,
)

from metrics_collector import DEFAULT_COLLECTION_INTERVAL
from ai_engine import get_model_name
from logger import logger


# ==========================================
# AI CONFIGURATION
# ==========================================

def get_ai_configuration():
    """Return AI configuration without exposing credentials."""

    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    configured = bool(
        api_key and api_key != "your_api_key_here"
    )

    return {
        "provider": "Google Gemini",
        "model": get_model_name(),
        "configured": configured,
        "configuration_status": (
            "CONFIGURED" if configured
            else "NOT_CONFIGURED"
        ),
        "connectivity_verified": False,
        "automatic_remediation": False,
    }


# ==========================================
# LOGGING CONFIGURATION
# ==========================================

def get_logging_configuration():
    """Retrieve configuration from the active logging handler."""

    file_handler = next(
        (
            handler
            for handler in logger.handlers
            if isinstance(handler, RotatingFileHandler)
        ),
        None
    )

    return {
        "level": logging.getLevelName(
            logger.getEffectiveLevel()
        ),
        "rotation_enabled": bool(
            file_handler and file_handler.maxBytes > 0
        ),
        "max_file_size_bytes": (
            file_handler.maxBytes
            if file_handler else None
        ),
        "max_file_size_mb": (
            round(
                file_handler.maxBytes / (1024 * 1024),
                2
            )
            if file_handler else None
        ),
        "backup_count": (
            file_handler.backupCount
            if file_handler else None
        ),
        "encoding": (
            file_handler.encoding
            if file_handler else None
        ),
    }


# ==========================================
# MONITORING THRESHOLDS
# ==========================================

def get_monitoring_thresholds():
    """Return the infrastructure monitoring thresholds."""

    return {
        "cpu": {
            "warning": CPU_WARNING_THRESHOLD,
            "critical": CPU_CRITICAL_THRESHOLD,
            "unit": "percent",
        },
        "memory": {
            "warning": MEMORY_WARNING_THRESHOLD,
            "critical": MEMORY_CRITICAL_THRESHOLD,
            "unit": "percent",
        },
        "disk": {
            "warning": DISK_WARNING_THRESHOLD,
            "critical": DISK_CRITICAL_THRESHOLD,
            "unit": "percent",
        },
    }


# ==========================================
# APPLICATION SETTINGS
# ==========================================

def get_application_settings(
    application_version: str,
    collection_interval: float = DEFAULT_COLLECTION_INTERVAL,
):
    """Return a read-only snapshot of application configuration."""

    return {
        "timestamp": datetime.now().astimezone().isoformat(
            timespec="seconds"
        ),

        "application": {
            "name": APP_NAME,
            "version": application_version,
            "environment": APP_ENV,
            "operating_system": platform.system(),
            "python_version": platform.python_version(),
        },

        "monitoring": {
            "scope": MONITORING_SCOPE,
            "metrics_collection_interval_seconds": (
                collection_interval
            ),
            "thresholds": get_monitoring_thresholds(),
        },

        "application_health": {
            "request_timeout_seconds": TIMEOUT,
            "warning_response_time_ms": (
                WARNING_RESPONSE_TIME
            ),
        },

        "ai": get_ai_configuration(),

        "logging": get_logging_configuration(),

        "storage": {
            "database_engine": "SQLite",
            "persistent_storage": True,
        },

        "security": {
            "settings_read_only": True,
            "automatic_remediation": False,
            "credentials_exposed": False,
        },
    }