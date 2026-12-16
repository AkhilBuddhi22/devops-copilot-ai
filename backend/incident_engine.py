import json

from datetime import datetime

import database

from monitor import collect_metrics
from application_monitor import check_application
from logger import logger


# System monitoring thresholds
from config import (
    CPU_WARNING_THRESHOLD,
    CPU_CRITICAL_THRESHOLD,
    MEMORY_WARNING_THRESHOLD,
    MEMORY_CRITICAL_THRESHOLD,
    DISK_WARNING_THRESHOLD,
    DISK_CRITICAL_THRESHOLD,
)

from application_monitor import WARNING_RESPONSE_TIME


THRESHOLDS = {
    "cpu": {
        "warning": CPU_WARNING_THRESHOLD,
        "critical": CPU_CRITICAL_THRESHOLD,
    },
    "memory": {
        "warning": MEMORY_WARNING_THRESHOLD,
        "critical": MEMORY_CRITICAL_THRESHOLD,
    },
    "disk": {
        "warning": DISK_WARNING_THRESHOLD,
        "critical": DISK_CRITICAL_THRESHOLD,
    },
}


def get_timestamp():
    """Return the current timestamp."""

    return datetime.now().astimezone().isoformat(
        timespec="seconds"
    )


def create_or_update_incident(
    incident_key,
    title,
    severity,
    category,
    affected_resource,
    current_value,
    threshold,
    message
):
    """Create or update a persistent incident."""

    incident = database.create_or_update_incident(
        incident_key=incident_key,
        title=title,
        severity=severity,
        category=category,
        affected_resource=affected_resource,
        current_value=current_value,
        threshold=threshold,
        message=message
    )

    incident_id = incident["incident_id"]

    if incident["occurrences"] == 1:

        log_message = (
            f"Incident created: {incident_id} "
            f"| {severity} | {title}"
        )

        if severity == "CRITICAL":
            logger.critical(log_message)
        else:
            logger.warning(log_message)

    else:

        logger.info(
            f"Incident updated: {incident_id} "
            f"| {severity} "
            f"| Occurrences: {incident['occurrences']}"
        )

    return incident


def resolve_incident(incident_key):
    """Resolve an existing persistent incident."""

    incident = database.resolve_incident(
        incident_key
    )

    if incident:

        logger.info(
            f"Incident resolved: "
            f"{incident['incident_id']}"
        )

    return incident


def detect_system_incidents(snapshot=None):
    """Detect CPU, memory and disk incidents."""

    if snapshot is None:

        snapshot = collect_metrics()

    metrics = snapshot["metrics"]

    for resource, thresholds in THRESHOLDS.items():

        value = metrics[resource]["usage_percent"]

        resource_name = (
            "CPU"
            if resource == "cpu"
            else resource.capitalize()
        )

        if value >= thresholds["critical"]:

            severity = "CRITICAL"

            threshold = thresholds["critical"]

        elif value >= thresholds["warning"]:

            severity = "WARNING"

            threshold = thresholds["warning"]

        else:

            resolve_incident(resource)

            continue

        create_or_update_incident(
            incident_key=resource,
            title=f"{severity} {resource_name} Utilization",
            severity=severity,
            category="SYSTEM",
            affected_resource=resource_name,
            current_value=value,
            threshold=threshold,
            message=(
                f"{resource_name} utilization is "
                f"{value}%, reaching or exceeding "
                f"the {threshold}% threshold"
            )
        )


def detect_application_incidents(snapshot=None):
    """Detect application outages and latency issues."""

    if snapshot is None:

        snapshot = check_application()

    status = snapshot["status"]

    if status == "DOWN":

        resolve_incident(
            "application_latency"
        )

        create_or_update_incident(
            incident_key="application_outage",
            title="Application Unavailable",
            severity="CRITICAL",
            category="APPLICATION",
            affected_resource=snapshot["application"],
            current_value=snapshot["status_code"],
            threshold=None,
            message=snapshot["message"]
        )

    elif status == "WARNING":

        resolve_incident(
            "application_outage"
        )

        create_or_update_incident(
            incident_key="application_latency",
            title="Slow Application Response",
            severity="WARNING",
            category="APPLICATION",
            affected_resource=snapshot["application"],
            current_value=snapshot["response_time_ms"],
            threshold=WARNING_RESPONSE_TIME,
            message=snapshot["message"]
        )

    elif status == "HEALTHY":

        resolve_incident(
            "application_outage"
        )

        resolve_incident(
            "application_latency"
        )


def get_incidents():
    """Retrieve persistent incident history."""

    return database.get_incidents()


def get_incident_summary():
    """Retrieve incident statistics from SQLite."""

    return database.get_incident_summary()


def run_incident_detection():
    """Collect metrics and detect persistent incidents."""

    # Collect system metrics once
    system_snapshot = collect_metrics()

    # Store historical metrics
    metrics_record_id = database.save_metrics(
        system_snapshot
    )

    # Detect system incidents
    detect_system_incidents(
        system_snapshot
    )

    # Detect application incidents
    application_snapshot = check_application()

    detect_application_incidents(
        application_snapshot
    )

    return {
        "timestamp": get_timestamp(),
        "metrics_record_id": metrics_record_id,
        "summary": get_incident_summary(),
        "incidents": get_incidents()
    }


if __name__ == "__main__":

    database.initialize_database()

    result = run_incident_detection()

    print(
        "\nDEVOPS COPILOT AI - INCIDENT REPORT"
    )

    print("=" * 60)

    print(
        json.dumps(
            result,
            indent=4
        )
    )

    print("=" * 60)