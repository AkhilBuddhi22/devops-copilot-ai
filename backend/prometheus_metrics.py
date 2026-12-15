from datetime import datetime

from prometheus_client import (
    Counter,
    Gauge,
    Histogram,
    generate_latest,
    CONTENT_TYPE_LATEST,
)


# ==========================================
# INFRASTRUCTURE METRICS
# ==========================================

CPU_USAGE = Gauge(
    "devops_cpu_usage_percent",
    "CPU utilization percentage"
)

MEMORY_USAGE = Gauge(
    "devops_memory_usage_percent",
    "Memory utilization percentage"
)

DISK_USAGE = Gauge(
    "devops_disk_usage_percent",
    "Disk utilization percentage"
)


# ==========================================
# HTTP API METRICS
# ==========================================

HTTP_REQUESTS = Counter(
    "devops_http_requests_total",
    "Total HTTP requests",
    ["method", "endpoint", "status_code"]
)

HTTP_REQUEST_DURATION = Histogram(
    "devops_http_request_duration_seconds",
    "HTTP request duration in seconds",
    ["method", "endpoint"],
    buckets=(
        0.005,
        0.01,
        0.025,
        0.05,
        0.1,
        0.25,
        0.5,
        1.0,
        2.5,
        5.0,
        10.0,
        30.0,
        60.0,
        120.0,
    )
)

HTTP_ERRORS = Counter(
    "devops_http_errors_total",
    "Total HTTP error responses",
    ["method", "endpoint", "status_code"]
)


# ==========================================
# INCIDENT MANAGEMENT METRICS
# ==========================================

OPEN_INCIDENTS = Gauge(
    "devops_open_incidents",
    "Number of currently open incidents"
)

CRITICAL_INCIDENTS = Gauge(
    "devops_critical_incidents",
    "Number of currently open critical incidents"
)
# Unknown until incident statistics are loaded
OPEN_INCIDENTS.set(float("nan"))
CRITICAL_INCIDENTS.set(float("nan"))


# ==========================================
# APPLICATION HEALTH METRICS
# ==========================================

APPLICATION_UP = Gauge(
    "devops_application_up",
    "Application availability: 1 for up, 0 for down"
)

APPLICATION_RESPONSE_TIME = Gauge(
    "devops_application_response_time_seconds",
    "Last application health check response time"
)

APPLICATION_LAST_CHECK = Gauge(
    "devops_application_last_check_timestamp_seconds",
    "Unix timestamp of the last application health check"
)

# Unknown until the first health check
APPLICATION_UP.set(float("nan"))
APPLICATION_RESPONSE_TIME.set(float("nan"))


# ==========================================
# METRICS COLLECTOR HEALTH
# ==========================================

COLLECTION_FAILURES = Counter(
    "devops_metrics_collection_failures_total",
    "Total failed background metrics collections"
)

LAST_COLLECTION_TIMESTAMP = Gauge(
    "devops_metrics_last_collection_timestamp_seconds",
    "Unix timestamp of the last successful metrics collection"
)

# Unknown until the first successful collection
CPU_USAGE.set(float("nan"))
MEMORY_USAGE.set(float("nan"))
DISK_USAGE.set(float("nan"))


# ==========================================
# UPDATE SYSTEM METRICS
# ==========================================

def update_system_metrics(snapshot: dict):

    metrics = snapshot["metrics"]

    cpu = float(metrics["cpu"]["usage_percent"])
    memory = float(metrics["memory"]["usage_percent"])
    disk = float(metrics["disk"]["usage_percent"])

    timestamp = datetime.fromisoformat(
        snapshot["timestamp"]
    ).timestamp()

    CPU_USAGE.set(cpu)
    MEMORY_USAGE.set(memory)
    DISK_USAGE.set(disk)

    LAST_COLLECTION_TIMESTAMP.set(timestamp)


# ==========================================
# UPDATE INCIDENT METRICS
# ==========================================

def update_incident_metrics(summary: dict):

    OPEN_INCIDENTS.set(
        summary["open_incidents"]
    )

    CRITICAL_INCIDENTS.set(
        summary["critical_incidents"]
    )


# ==========================================
# UPDATE APPLICATION HEALTH METRICS
# ==========================================

def update_application_metrics(result: dict):

    status = result["status"]

    APPLICATION_UP.set(
        1 if status in ("HEALTHY", "WARNING") else 0
    )

    response_time = result.get("response_time_ms")

    if response_time is not None:

        APPLICATION_RESPONSE_TIME.set(
            response_time / 1000
        )

    else:

        APPLICATION_RESPONSE_TIME.set(float("nan"))

    APPLICATION_LAST_CHECK.set(
        datetime.fromisoformat(
            result["timestamp"]
        ).timestamp()
    )


# ==========================================
# RECORD COLLECTION FAILURE
# ==========================================

def record_collection_failure():

    COLLECTION_FAILURES.inc()


# ==========================================
# RECORD HTTP REQUEST METRICS
# ==========================================

def record_http_request(
    method: str,
    endpoint: str,
    status_code: int,
    duration: float
):

    status = str(status_code)

    HTTP_REQUESTS.labels(
        method=method,
        endpoint=endpoint,
        status_code=status
    ).inc()

    HTTP_REQUEST_DURATION.labels(
        method=method,
        endpoint=endpoint
    ).observe(duration)

    if status_code >= 400:

        HTTP_ERRORS.labels(
            method=method,
            endpoint=endpoint,
            status_code=status
        ).inc()


# ==========================================
# GENERATE PROMETHEUS METRICS
# ==========================================

def get_prometheus_metrics():

    return generate_latest(), CONTENT_TYPE_LATEST