"""Synthetic services for the public portfolio demonstration."""

import math

from datetime import datetime, timedelta, timezone

from config import PUBLIC_DEMO_MODE


def require_demo_mode():

    if not PUBLIC_DEMO_MODE:
        raise RuntimeError(
            "Synthetic services require public demo mode."
        )


def get_demo_timestamp():

    return datetime.now(timezone.utc).isoformat(
        timespec="seconds"
    )


def get_demo_application_health():

    require_demo_mode()

    now = datetime.now(timezone.utc)

    phase = now.timestamp() / 60

    latency = round(
        320 + 280 * math.sin(phase / 3),
        2
    )

    status = (
        "WARNING"
        if latency >= 500
        else "HEALTHY"
    )

    return {
        "timestamp": now.isoformat(
            timespec="seconds"
        ),
        "application": "Demo Application",
        "url": "https://demo.example.invalid/health",
        "status": status,
        "status_code": 200,
        "response_time_ms": latency,
        "message": (
            "Simulated slow application response"
            if status == "WARNING"
            else "Simulated application is running normally"
        ),
    }


def get_demo_logs(limit=50):

    require_demo_mode()

    now = datetime.now(timezone.utc)

    events = [
        ("INFO", "Synthetic monitoring snapshot collected"),
        ("INFO", "Demo application health check successful"),
        ("WARNING", "Simulated memory utilization threshold exceeded"),
        ("INFO", "Synthetic metrics history updated"),
        ("ERROR", "Simulated application connection failure"),
        ("INFO", "Demo application connection recovered"),
        ("CRITICAL", "Simulated CPU utilization threshold exceeded"),
        ("INFO", "Sample incident investigation report available"),
        ("WARNING", "Simulated disk utilization threshold exceeded"),
        ("INFO", "Public demo service is available"),
    ]

    logs = []

    for index in range(min(max(limit, 1), 200)):

        level, message = events[index % len(events)]

        timestamp = now - timedelta(
            seconds=index * 18
        )

        logs.append({
            "timestamp": timestamp.isoformat(
                timespec="seconds"
            ),
            "level": level,
            "message": message,
        })

    return {
        "total_logs": len(logs),
        "logs": logs,
    }


def get_demo_settings(application_version):

    require_demo_mode()

    return {
        "timestamp": get_demo_timestamp(),

        "application": {
            "name": "DevOps Copilot AI",
            "version": application_version,
            "environment": "public-demo",
            "operating_system": "Simulated Linux",
            "python_version": "3.12 (Demo)",
        },

        "monitoring": {
            "scope": "synthetic-demo",
            "metrics_collection_interval_seconds": 60,
            "thresholds": {
                "cpu": {
                    "warning": 70,
                    "critical": 90,
                    "unit": "percent",
                },
                "memory": {
                    "warning": 75,
                    "critical": 90,
                    "unit": "percent",
                },
                "disk": {
                    "warning": 80,
                    "critical": 95,
                    "unit": "percent",
                },
            },
        },

        "application_health": {
            "request_timeout_seconds": 5,
            "warning_response_time_ms": 500,
        },

        "ai": {
            "provider": "Google Gemini (Sample reports)",
            "model": "Synthetic demonstration",
            "configured": False,
            "configuration_status": "NOT_CONFIGURED",
            "connectivity_verified": False,
            "automatic_remediation": False,
        },

        "logging": {
            "level": "INFO",
            "rotation_enabled": False,
            "max_file_size_bytes": None,
            "max_file_size_mb": None,
            "backup_count": None,
            "encoding": "utf-8",
        },

        "storage": {
            "database_engine": "SQLite",
            "persistent_storage": False,
        },

        "security": {
            "settings_read_only": True,
            "automatic_remediation": False,
            "credentials_exposed": False,
        },
    }
