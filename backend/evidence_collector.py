import json

from datetime import datetime, timedelta

import database

from process_monitor import collect_process_snapshot

from trend_analyzer import analyze_resource

from log_analyzer import (
    get_incident_logs,
    summarize_logs
)


# ==========================================
# CONFIGURATION
# ==========================================

DEFAULT_PROCESS_LIMIT = 5

DEFAULT_HISTORY_LIMIT = 100

DEFAULT_LOG_LIMIT = 20

HISTORY_WINDOW_MINUTES = 30


# ==========================================
# TIMESTAMP
# ==========================================

def get_timestamp():

    return datetime.now().astimezone().isoformat(
        timespec="seconds"
    )


# ==========================================
# INCIDENT CONTEXT
# ==========================================

def build_incident_context(incident):

    return {
        "incident_id": incident.get("incident_id"),

        "title": incident.get("title"),

        "severity": incident.get("severity"),

        "category": incident.get("category"),

        "status": incident.get("status"),

        "affected_resource": incident.get(
            "affected_resource"
        ),

        "recorded_value": incident.get(
            "current_value"
        ),

        "threshold": incident.get("threshold"),

        "occurrences": incident.get("occurrences"),

        "created_at": incident.get("created_at"),

        "updated_at": incident.get("updated_at"),

        "resolved_at": incident.get("resolved_at")
    }


# ==========================================
# INCIDENT REFERENCE TIME
# ==========================================

def get_incident_reference_time(incident):

    timestamp = (
        incident.get("updated_at")
        or incident.get("created_at")
    )

    if not timestamp:

        raise ValueError(
            "Incident timestamp is required."
        )

    return datetime.fromisoformat(
        timestamp
    ).astimezone()


# ==========================================
# HISTORICAL INCIDENT EVIDENCE
# ==========================================

def collect_historical_evidence(
    incident,
    limit=DEFAULT_HISTORY_LIMIT
):

    reference_time = get_incident_reference_time(
        incident
    )

    start_time = reference_time - timedelta(
        minutes=HISTORY_WINDOW_MINUTES
    )

    history = database.get_metrics_history(
        limit=limit
    )

    relevant_history = []

    for record in history:

        record_time = datetime.fromisoformat(
            record["timestamp"]
        ).astimezone()

        if start_time <= record_time <= reference_time:

            relevant_history.append(record)

    relevant_history.sort(
        key=lambda record: (
            datetime.fromisoformat(
                record["timestamp"]
            ),
            record["id"]
        )
    )

    if not relevant_history:

        return {
            "status": "INSUFFICIENT_DATA",

            "total_samples": 0,

            "reference_time": reference_time.isoformat(),

            "resources": {}
        }

    return {
        "status": (
            "AVAILABLE"
            if len(relevant_history) >= 2
            else "INSUFFICIENT_DATA"
        ),

        "total_samples": len(relevant_history),

        "reference_time": reference_time.isoformat(),

        "observation_window": {
            "start": relevant_history[0]["timestamp"],

            "end": relevant_history[-1]["timestamp"]
        },

        "resources": {
            "cpu": analyze_resource(
                relevant_history,
                "cpu"
            ),

            "memory": analyze_resource(
                relevant_history,
                "memory"
            ),

            "disk": analyze_resource(
                relevant_history,
                "disk"
            )
        }
    }


# ==========================================
# LIVE PROCESS EVIDENCE
# ==========================================

def collect_live_evidence(
    limit=DEFAULT_PROCESS_LIMIT
):

    snapshot = collect_process_snapshot(
        limit=limit
    )

    return {
        "status": "AVAILABLE",

        "evidence_type": "LIVE_PROCESS_SNAPSHOT",

        "timestamp": snapshot["timestamp"],

        "total_system_processes": snapshot[
            "total_system_processes"
        ],

        "accessible_processes": snapshot[
            "accessible_processes"
        ],

        "logical_cpu_count": snapshot[
            "logical_cpu_count"
        ],

        "memory_information": snapshot[
            "memory_information"
        ],

        "top_cpu_processes": snapshot[
            "top_cpu_processes"
        ],

        "top_memory_processes": snapshot[
            "top_memory_processes"
        ],

        "interpretation_note": (
            "These measurements describe the system "
            "at collection time, not necessarily "
            "when the incident occurred."
        )
    }


# ==========================================
# INCIDENT LOG EVIDENCE
# ==========================================

def collect_log_evidence(
    incident,
    limit=DEFAULT_LOG_LIMIT
):

    logs = get_incident_logs(
        incident,
        limit=limit
    )

    reference_time = get_incident_reference_time(
        incident
    )

    # Exclude later events from historical evidence.
    historical_logs = [
        log for log in logs
        if datetime.fromisoformat(
            log["timestamp"]
        ) <= reference_time
    ]

    # Do not transmit raw log messages to Gemini.
    safe_events = [
        {
            "timestamp": log["timestamp"],

            "level": log["level"],

            "match_reason": log["match_reason"]
        }

        for log in historical_logs
    ]

    return {
        "status": (
            "AVAILABLE"
            if safe_events
            else "INSUFFICIENT_DATA"
        ),

        "total_relevant_logs": len(safe_events),

        "summary": summarize_logs(historical_logs),

        "events": safe_events,

        "interpretation_note": (
            "Log associations are diagnostic clues "
            "and do not establish causation. "
            "Raw log messages are excluded."
        )
    }


# ==========================================
# EVIDENCE QUALITY ASSESSMENT
# ==========================================

def assess_evidence_quality(
    historical_evidence,
    live_evidence,
    log_evidence
):

    available_sources = []

    missing_evidence = []

    if historical_evidence["total_samples"] >= 2:

        available_sources.append(
            "HISTORICAL_METRICS"
        )

    else:

        missing_evidence.append(
            "Insufficient historical metrics."
        )

    if live_evidence["status"] == "AVAILABLE":

        available_sources.append(
            "LIVE_PROCESS_SNAPSHOT"
        )

    else:

        missing_evidence.append(
            "Live process information unavailable."
        )

    if log_evidence["total_relevant_logs"] > 0:

        available_sources.append(
            "INCIDENT_LOGS"
        )

    else:

        missing_evidence.append(
            "No relevant historical log events found."
        )

    if len(available_sources) == 3:

        coverage = "HIGH"

    elif len(available_sources) == 2:

        coverage = "MEDIUM"

    else:

        coverage = "LOW"

    return {
        "evidence_coverage": coverage,

        "available_sources": available_sources,

        "missing_evidence": missing_evidence,

        "limitations": [
            "Evidence coverage is not root cause confidence.",

            "Live processes may differ from processes "
            "running during the incident.",

            "Historical samples may be sparse.",

            "Process-level CPU usage can exceed 100% "
            "on multicore systems.",

            "Correlated events do not prove causation."
        ]
    }


# ==========================================
# COMPLETE EVIDENCE COLLECTION
# ==========================================

def collect_incident_evidence(incident):

    if not incident.get("incident_id"):

        raise ValueError(
            "Incident ID is required."
        )

    incident_context = build_incident_context(
        incident
    )

    historical_evidence = collect_historical_evidence(
        incident
    )

    live_evidence = collect_live_evidence()

    log_evidence = collect_log_evidence(
        incident
    )

    evidence_quality = assess_evidence_quality(
        historical_evidence,
        live_evidence,
        log_evidence
    )

    return {
        "incident_id": incident["incident_id"],

        "collected_at": get_timestamp(),

        "incident_context": incident_context,

        "historical_evidence": historical_evidence,

        "live_process_evidence": live_evidence,

        "log_evidence": log_evidence,

        "evidence_quality": evidence_quality
    }


# ==========================================
# STANDALONE EXECUTION
# ==========================================

if __name__ == "__main__":

    print("=" * 60)

    print("DEVOPS COPILOT AI - EVIDENCE COLLECTOR")

    print("=" * 60)

    database.initialize_database()

    incidents = database.get_incidents()

    if not incidents:

        print("\nNo incidents found in database.")

    else:

        incident = max(
            incidents,
            key=lambda item: datetime.fromisoformat(
                item["updated_at"]
            )
        )

        print("\nCollecting incident evidence...\n")

        evidence = collect_incident_evidence(
            incident
        )

        print(
            json.dumps(
                evidence,
                indent=4
            )
        )

        print("\nEvidence collection completed.")

    print("=" * 60)