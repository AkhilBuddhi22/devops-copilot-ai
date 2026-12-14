from datetime import datetime
from uuid import uuid4
from threading import Lock
from copy import deepcopy
import json

from monitor import collect_metrics
from application_monitor import check_application
from logger import logger


# In-memory incident storage
incidents = {}

# Prevent concurrent updates
incident_lock = Lock()


# System resource thresholds
THRESHOLDS = {
    "cpu": {
        "warning": 70,
        "critical": 90
    },
    "memory": {
        "warning": 75,
        "critical": 90
    },
    "disk": {
        "warning": 80,
        "critical": 95
    }
}


def get_timestamp():
    """Return the current timestamp."""

    return datetime.now().astimezone().isoformat(
        timespec="seconds"
    )


def generate_incident_id():
    """Generate a unique incident ID."""

    return f"INC-{uuid4().hex.upper()}"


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
    """Create a new incident or update an existing incident."""

    timestamp = get_timestamp()

    with incident_lock:

        # Find an existing open incident
        existing = next(
            (
                incident
                for incident in incidents.values()
                if incident["incident_key"] == incident_key
                and incident["status"] == "OPEN"
            ),
            None
        )

        # Prevent duplicate incidents
        if existing:

            previous_severity = existing["severity"]

            existing.update({
                "title": title,
                "severity": severity,
                "current_value": current_value,
                "threshold": threshold,
                "message": message,
                "updated_at": timestamp,
                "occurrences": existing["occurrences"] + 1
            })

            if previous_severity != severity:

                log_message = (
                    f"Incident severity changed: "
                    f"{existing['incident_id']} | {severity}"
                )

                if severity == "CRITICAL":
                    logger.critical(log_message)
                else:
                    logger.warning(log_message)

            return deepcopy(existing)

        # Create a new incident
        incident = {
            "incident_id": generate_incident_id(),
            "incident_key": incident_key,
            "title": title,
            "severity": severity,
            "category": category,
            "status": "OPEN",
            "affected_resource": affected_resource,
            "current_value": current_value,
            "threshold": threshold,
            "message": message,
            "created_at": timestamp,
            "updated_at": timestamp,
            "resolved_at": None,
            "occurrences": 1
        }

        # Store incident using its unique ID
        incidents[incident["incident_id"]] = incident

        log_message = (
            f"Incident created: "
            f"{incident['incident_id']} | "
            f"{severity} | {title}"
        )

        if severity == "CRITICAL":
            logger.critical(log_message)
        else:
            logger.warning(log_message)

        return deepcopy(incident)


def resolve_incident(incident_key):
    """Resolve an incident when the resource becomes healthy."""

    with incident_lock:

        for incident in incidents.values():

            if (
                incident["incident_key"] == incident_key
                and incident["status"] == "OPEN"
            ):

                timestamp = get_timestamp()

                incident["status"] = "RESOLVED"
                incident["resolved_at"] = timestamp
                incident["updated_at"] = timestamp

                logger.info(
                    f"Incident resolved: "
                    f"{incident['incident_id']}"
                )

                return deepcopy(incident)

    return None


def detect_system_incidents(snapshot=None):
    """Detect CPU, memory and disk incidents."""

    if snapshot is None:
        snapshot = collect_metrics()

    metrics = snapshot["metrics"]

    for resource, thresholds in THRESHOLDS.items():

        value = metrics[resource]["usage_percent"]

        resource_name = (
            "CPU" if resource == "cpu"
            else resource.capitalize()
        )

        # Critical resource utilization
        if value >= thresholds["critical"]:

            severity = "CRITICAL"
            threshold = thresholds["critical"]

        # Warning resource utilization
        elif value >= thresholds["warning"]:

            severity = "WARNING"
            threshold = thresholds["warning"]

        # Resource is healthy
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
                f"{resource_name} utilization is {value}%, "
                f"reaching or exceeding the {threshold}% threshold"
            )
        )


def detect_application_incidents(snapshot=None):
    """Detect application outages and slow responses."""

    if snapshot is None:
        snapshot = check_application()

    status = snapshot["status"]

    # Application is unavailable
    if status == "DOWN":

        resolve_incident("application_latency")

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

    # Application response is slow
    elif status == "WARNING":

        resolve_incident("application_outage")

        create_or_update_incident(
            incident_key="application_latency",
            title="Slow Application Response",
            severity="WARNING",
            category="APPLICATION",
            affected_resource=snapshot["application"],
            current_value=snapshot["response_time_ms"],
            threshold=500,
            message=snapshot["message"]
        )

    # Application is healthy
    elif status == "HEALTHY":

        resolve_incident("application_outage")
        resolve_incident("application_latency")


def get_incidents():
    """Return all stored incidents."""

    with incident_lock:

        return deepcopy(list(incidents.values()))


def get_incident_summary():
    """Generate incident statistics."""

    all_incidents = get_incidents()

    open_incidents = [
        incident
        for incident in all_incidents
        if incident["status"] == "OPEN"
    ]

    return {
        "total_incidents": len(all_incidents),

        "open_incidents": len(open_incidents),

        "resolved_incidents": sum(
            incident["status"] == "RESOLVED"
            for incident in all_incidents
        ),

        "critical_incidents": sum(
            incident["severity"] == "CRITICAL"
            for incident in open_incidents
        ),

        "warning_incidents": sum(
            incident["severity"] == "WARNING"
            for incident in open_incidents
        )
    }


def run_incident_detection():
    """Run complete system and application incident detection."""

    detect_system_incidents()

    detect_application_incidents()

    return {
        "timestamp": get_timestamp(),
        "summary": get_incident_summary(),
        "incidents": get_incidents()
    }


# Standalone incident detection test
if __name__ == "__main__":

    result = run_incident_detection()

    print("\nDEVOPS COPILOT AI - INCIDENT REPORT")

    print("=" * 60)

    print(json.dumps(result, indent=4))

    print("=" * 60)