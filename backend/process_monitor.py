import json
import time

from datetime import datetime

import psutil


# ==========================================
# CONFIGURATION
# ==========================================

DEFAULT_PROCESS_LIMIT = 10
MAX_PROCESS_LIMIT = 50

BYTES_PER_MB = 1024 * 1024
BYTES_PER_GB = 1024 * 1024 * 1024


# ==========================================
# TIMESTAMP
# ==========================================

def get_timestamp():

    return datetime.now().astimezone().isoformat(
        timespec="seconds"
    )


# ==========================================
# MEMORY INFORMATION
# ==========================================

def get_memory_information():

    memory = psutil.virtual_memory()
    swap = psutil.swap_memory()

    return {
        "total_memory_gb": round(
            memory.total / BYTES_PER_GB, 2
        ),

        "available_memory_gb": round(
            memory.available / BYTES_PER_GB, 2
        ),

        "used_memory_gb": round(
            memory.used / BYTES_PER_GB, 2
        ),

        "memory_usage_percent": memory.percent,

        "swap_total_gb": round(
            swap.total / BYTES_PER_GB, 2
        ),

        "swap_used_gb": round(
            swap.used / BYTES_PER_GB, 2
        ),

        "swap_usage_percent": swap.percent
    }


# ==========================================
# PROCESS COLLECTION
# ==========================================

def collect_processes(sample_interval=1.0):

    if sample_interval <= 0:
        raise ValueError(
            "Sample interval must be positive."
        )

    sampled_processes = {}

    collected_processes = {}

    # Establish CPU measurement baselines
    for process in psutil.process_iter():

        # Exclude Windows System Idle Process
        if process.pid == 0:
            continue

        # Prevent duplicate process sampling
        if process.pid in sampled_processes:
            continue

        try:

            process.cpu_percent(interval=None)

            sampled_processes[process.pid] = process

        except (
            psutil.NoSuchProcess,
            psutil.AccessDenied,
            psutil.ZombieProcess
        ):

            continue

    # Wait for CPU sampling
    time.sleep(sample_interval)

    # Collect process measurements
    for pid, process in sampled_processes.items():

        try:

            with process.oneshot():

                cpu_usage = process.cpu_percent(
                    interval=None
                )

                memory_usage = process.memory_percent()

                memory_info = process.memory_info()

                process_data = {
                    "pid": pid,

                    "name": process.name(),

                    "cpu_percent": round(
                        cpu_usage, 2
                    ),

                    "memory_percent": round(
                        memory_usage, 2
                    ),

                    "memory_mb": round(
                        memory_info.rss / BYTES_PER_MB,
                        2
                    )
                }

                # Store only one record per PID
                collected_processes[pid] = process_data

        except (
            psutil.NoSuchProcess,
            psutil.AccessDenied,
            psutil.ZombieProcess
        ):

            continue

    return list(collected_processes.values())


# ==========================================
# TOP RESOURCE-CONSUMING PROCESSES
# ==========================================

def get_top_processes(
    processes,
    resource,
    limit=DEFAULT_PROCESS_LIMIT
):

    if not 1 <= limit <= MAX_PROCESS_LIMIT:

        raise ValueError(
            "Process limit must be between 1 and 50."
        )

    resource_fields = {
        "cpu": "cpu_percent",
        "memory": "memory_mb"
    }

    if resource not in resource_fields:

        raise ValueError(
            "Resource must be cpu or memory."
        )

    field = resource_fields[resource]

    # Defensive duplicate prevention
    unique_processes = {
        process["pid"]: process
        for process in processes
        if process["pid"] != 0
    }

    sorted_processes = sorted(
        unique_processes.values(),
        key=lambda process: process[field],
        reverse=True
    )

    return sorted_processes[:limit]


# ==========================================
# COMPLETE PROCESS MONITORING SNAPSHOT
# ==========================================

def collect_process_snapshot(
    limit=DEFAULT_PROCESS_LIMIT
):

    if not 1 <= limit <= MAX_PROCESS_LIMIT:

        raise ValueError(
            "Process limit must be between 1 and 50."
        )

    processes = collect_processes()

    return {
        "timestamp": get_timestamp(),

        "total_system_processes": len(
            psutil.pids()
        ),

        "accessible_processes": len(
            processes
        ),

        "logical_cpu_count": psutil.cpu_count(
            logical=True
        ),

        "physical_cpu_count": psutil.cpu_count(
            logical=False
        ),

        "memory_information": get_memory_information(),

        "top_cpu_processes": get_top_processes(
            processes,
            resource="cpu",
            limit=limit
        ),

        "top_memory_processes": get_top_processes(
            processes,
            resource="memory",
            limit=limit
        )
    }


# ==========================================
# STANDALONE EXECUTION
# ==========================================

if __name__ == "__main__":

    print("=" * 60)

    print("DEVOPS COPILOT AI - PROCESS MONITOR")

    print("=" * 60)

    print("\nCollecting process information...\n")

    snapshot = collect_process_snapshot()

    print(
        json.dumps(
            snapshot,
            indent=4
        )
    )

    print("\nProcess monitoring successful.")

    print("=" * 60)