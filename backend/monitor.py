import psutil
import time
import platform

from datetime import datetime
from pathlib import Path
from config import (
    APP_ENV,
    MONITORING_SCOPE,
    CPU_WARNING_THRESHOLD,
    CPU_CRITICAL_THRESHOLD,
    MEMORY_WARNING_THRESHOLD,
    MEMORY_CRITICAL_THRESHOLD,
    DISK_WARNING_THRESHOLD,
    DISK_CRITICAL_THRESHOLD,
)


def get_status(value, warning, critical):
    if value >= critical:
        return "CRITICAL"
    elif value >= warning:
        return "WARNING"
    else:
        return "NORMAL"


def collect_metrics():
    """Return one system metrics snapshot as a JSON-ready dictionary."""

    cpu = psutil.cpu_percent(interval=1)
    ram = psutil.virtual_memory().percent
    disk = psutil.disk_usage(Path.home().anchor).percent

    # Detect potential incidents
    cpu_status = get_status(cpu, CPU_WARNING_THRESHOLD, CPU_CRITICAL_THRESHOLD)
    ram_status = get_status(ram, MEMORY_WARNING_THRESHOLD, MEMORY_CRITICAL_THRESHOLD)
    disk_status = get_status(disk, DISK_WARNING_THRESHOLD, DISK_CRITICAL_THRESHOLD)

    timestamp = datetime.now().astimezone().isoformat(
        timespec="seconds"
    )

    # Determine overall system health
    statuses = [cpu_status, ram_status, disk_status]

    if "CRITICAL" in statuses:
        overall_status = "CRITICAL"
    elif "WARNING" in statuses:
        overall_status = "WARNING"
    else:
        overall_status = "HEALTHY"

    return {
        "timestamp": timestamp,
        "status": overall_status,
        "environment": {
            "app_env": APP_ENV,
            "monitoring_scope": MONITORING_SCOPE,
            "operating_system": platform.system(),
        },
        "metrics": {
            "cpu": {
                "usage_percent": cpu,
                "status": cpu_status,
            },
            "memory": {
                "usage_percent": ram,
                "status": ram_status,
            },
            "disk": {
                "usage_percent": disk,
                "status": disk_status,
            },
        },
    }


def monitor_system():
    """Print a metrics snapshot for the original command-line monitor."""

    snapshot = collect_metrics()
    metrics = snapshot["metrics"]
    environment = snapshot["environment"]

    print("=" * 50)
    print("DEVOPS COPILOT AI - SYSTEM MONITOR")
    print("=" * 50)

    print(f"Timestamp    : {snapshot['timestamp']}")
    print(f"Environment  : {environment['app_env']}")
    print(f"Scope        : {environment['monitoring_scope']}")
    print(f"OS           : {environment['operating_system']}")

    print(
        f"CPU Usage    : {metrics['cpu']['usage_percent']}% "
        f"| {metrics['cpu']['status']}"
    )

    print(
        f"RAM Usage    : {metrics['memory']['usage_percent']}% "
        f"| {metrics['memory']['status']}"
    )

    print(
        f"Disk Usage   : {metrics['disk']['usage_percent']}% "
        f"| {metrics['disk']['status']}"
    )

    print(f"System Health: {snapshot['status']}")
    print("=" * 50)


if __name__ == "__main__":

    print("Starting DevOps Copilot AI...")
    print("Press Ctrl+C to stop monitoring.\n")

    try:
        while True:
            monitor_system()
            time.sleep(5)

    except KeyboardInterrupt:
        print("\nMonitoring stopped successfully.")