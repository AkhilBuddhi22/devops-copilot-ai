
import psutil
import time
from datetime import datetime
from pathlib import Path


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
    cpu_status = get_status(cpu, 70, 90)
    ram_status = get_status(ram, 75, 90)
    disk_status = get_status(disk, 80, 95)

    timestamp = datetime.now().astimezone().isoformat(timespec="seconds")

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
        "metrics": {
            "cpu": {"usage_percent": cpu, "status": cpu_status},
            "memory": {"usage_percent": ram, "status": ram_status},
            "disk": {"usage_percent": disk, "status": disk_status},
        },
    }


def monitor_system():
    """Print a metrics snapshot for the original command-line monitor."""
    snapshot = collect_metrics()
    metrics = snapshot["metrics"]

    print("=" * 50)
    print("DEVOPS COPILOT AI - SYSTEM MONITOR")
    print("=" * 50)

    print(f"Timestamp   : {snapshot['timestamp']}")
    print(f"CPU Usage   : {metrics['cpu']['usage_percent']}% | {metrics['cpu']['status']}")
    print(f"RAM Usage   : {metrics['memory']['usage_percent']}% | {metrics['memory']['status']}")
    print(f"Disk Usage  : {metrics['disk']['usage_percent']}% | {metrics['disk']['status']}")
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
