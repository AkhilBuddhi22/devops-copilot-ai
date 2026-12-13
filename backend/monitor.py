
import psutil
import time
from datetime import datetime


def get_status(value, warning, critical):
    if value >= critical:
        return "CRITICAL"
    elif value >= warning:
        return "WARNING"
    else:
        return "NORMAL"


def monitor_system():

    # Collect system metrics
    cpu = psutil.cpu_percent(interval=1)
    ram = psutil.virtual_memory().percent
    disk = psutil.disk_usage("C:\\").percent

    # Detect potential incidents
    cpu_status = get_status(cpu, 70, 90)
    ram_status = get_status(ram, 75, 90)
    disk_status = get_status(disk, 80, 95)

    # Collect current date and time
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    # Determine overall system health
    statuses = [cpu_status, ram_status, disk_status]

    if "CRITICAL" in statuses:
        overall_status = "CRITICAL"
    elif "WARNING" in statuses:
        overall_status = "WARNING"
    else:
        overall_status = "HEALTHY"

    # Display monitoring report
    print("=" * 50)
    print("DEVOPS COPILOT AI - SYSTEM MONITOR")
    print("=" * 50)

    print(f"Timestamp   : {timestamp}")
    print(f"CPU Usage   : {cpu}% | {cpu_status}")
    print(f"RAM Usage   : {ram}% | {ram_status}")
    print(f"Disk Usage  : {disk}% | {disk_status}")
    print(f"System Health: {overall_status}")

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
