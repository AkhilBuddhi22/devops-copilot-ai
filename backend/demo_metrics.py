"""Safe synthetic infrastructure metrics for the public demo."""

import math

from datetime import datetime, timedelta, timezone

from config import PUBLIC_DEMO_MODE


def get_demo_status(value, warning, critical):

    if value >= critical:
        return "CRITICAL"

    if value >= warning:
        return "WARNING"

    return "NORMAL"


def collect_demo_metrics(timestamp=None):
    """Generate simulated metrics without inspecting the host."""

    if not PUBLIC_DEMO_MODE:
        raise RuntimeError(
            "Synthetic metrics require public demo mode."
        )

    timestamp = timestamp or datetime.now(timezone.utc)

    phase = timestamp.timestamp() / 60

    cpu = round(
        65.5 + 30.5 * math.sin(phase / 3),
        1
    )

    memory = round(
        77 + 12 * math.sin(phase / 8),
        1
    )

    disk = round(
        85 + 3 * math.sin(phase / 15),
        1
    )

    cpu_status = get_demo_status(cpu, 70, 90)
    memory_status = get_demo_status(memory, 75, 90)
    disk_status = get_demo_status(disk, 80, 95)

    statuses = [
        cpu_status,
        memory_status,
        disk_status,
    ]

    if "CRITICAL" in statuses:
        overall = "CRITICAL"
    elif "WARNING" in statuses:
        overall = "WARNING"
    else:
        overall = "HEALTHY"

    return {
        "timestamp": timestamp.isoformat(
            timespec="seconds"
        ),
        "status": overall,
        "environment": {
            "app_env": "public-demo",
            "monitoring_scope": "synthetic-demo",
            "operating_system": "Simulated Linux",
        },
        "metrics": {
            "cpu": {
                "usage_percent": cpu,
                "status": cpu_status,
            },
            "memory": {
                "usage_percent": memory,
                "status": memory_status,
            },
            "disk": {
                "usage_percent": disk,
                "status": disk_status,
            },
        },
    }


def generate_demo_history():
    """Generate 60 minutes of synthetic historical metrics."""

    now = datetime.now(timezone.utc)

    return [
        collect_demo_metrics(
            now - timedelta(minutes=minute)
        )
        for minute in range(60, -1, -1)
    ]
