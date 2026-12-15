import json
import re

from collections import Counter, deque
from datetime import datetime, timedelta

from logger import LOG_FILE


# ==========================================
# CONFIGURATION
# ==========================================

DEFAULT_LOG_LIMIT = 50

MAX_LOG_LIMIT = 200

MAX_SCAN_LINES = 2000

DEFAULT_WINDOW_MINUTES = 15

IMPORTANT_LEVELS = {
    "WARNING",
    "ERROR",
    "CRITICAL"
}

VALID_LEVELS = {
    "DEBUG",
    "INFO",
    "WARNING",
    "ERROR",
    "CRITICAL"
}


# ==========================================
# TIMESTAMP
# ==========================================

def get_timestamp():

    return datetime.now().astimezone().isoformat(
        timespec="seconds"
    )


# ==========================================
# SENSITIVE INFORMATION REDACTION
# ==========================================

def redact_sensitive_information(message):

    patterns = [
        (
            r"(?i)\b(api[_-]?key|password|token|secret)"
            r"\s*[:=]\s*[^\s,;|]+",
            r"\1=[REDACTED]"
        ),
        (
            r"(?i)\bBearer\s+[^\s,;|]+",
            "Bearer [REDACTED]"
        ),
        (
            r"AIza[0-9A-Za-z_-]{35}",
            "[REDACTED_API_KEY]"
        )
    ]

    for pattern, replacement in patterns:

        message = re.sub(
            pattern,
            replacement,
            message
        )

    return message[:500]


# ==========================================
# LOG PARSING
# ==========================================

def parse_log_line(line):

    parts = line.strip().split(" | ", 2)

    if len(parts) != 3:
        return None

    timestamp, level, message = parts

    if level not in VALID_LEVELS:
        return None

    try:

        parsed_timestamp = datetime.fromisoformat(
            timestamp.replace(",", ".")
        )

        parsed_timestamp = parsed_timestamp.astimezone()

    except ValueError:

        return None

    return {
        "timestamp": parsed_timestamp.isoformat(
            timespec="seconds"
        ),

        "level": level,

        "message": redact_sensitive_information(
            message
        )
    }


# ==========================================
# READ RECENT LOGS
# ==========================================

def read_recent_logs(limit=DEFAULT_LOG_LIMIT):

    if not 1 <= limit <= MAX_SCAN_LINES:

        raise ValueError(
            "Invalid log limit."
        )

    if not LOG_FILE.exists():

        return []

    with LOG_FILE.open(
        "r",
        encoding="utf-8",
        errors="replace"
    ) as file:

        recent_lines = deque(
            file,
            maxlen=limit
        )

    logs = []

    for line in recent_lines:

        parsed_log = parse_log_line(line)

        if parsed_log is not None:

            logs.append(parsed_log)

    return logs


# ==========================================
# LOG SEVERITY SUMMARY
# ==========================================

def summarize_logs(logs):

    counts = Counter(
        log["level"]
        for log in logs
    )

    return {
        "total_logs": len(logs),

        "debug_count": counts.get(
            "DEBUG", 0
        ),

        "info_count": counts.get(
            "INFO", 0
        ),

        "warning_count": counts.get(
            "WARNING", 0
        ),

        "error_count": counts.get(
            "ERROR", 0
        ),

        "critical_count": counts.get(
            "CRITICAL", 0
        )
    }


# ==========================================
# IMPORTANT LOGS
# ==========================================

def get_important_logs(logs, limit=20):

    if not 1 <= limit <= MAX_LOG_LIMIT:

        raise ValueError(
            "Invalid important log limit."
        )

    important_logs = [
        log
        for log in logs
        if log["level"] in IMPORTANT_LEVELS
    ]

    return important_logs[-limit:][::-1]


# ==========================================
# INCIDENT-SPECIFIC LOG EXTRACTION
# ==========================================

def get_incident_logs(
    incident,
    limit=20,
    window_minutes=DEFAULT_WINDOW_MINUTES
):

    if not 1 <= limit <= MAX_LOG_LIMIT:

        raise ValueError(
            "Invalid incident log limit."
        )

    if not 1 <= window_minutes <= 1440:

        raise ValueError(
            "Invalid observation window."
        )

    incident_id = incident.get(
        "incident_id", ""
    )

    resource = incident.get(
        "affected_resource", ""
    ).lower()

    title = incident.get(
        "title", ""
    ).lower()

    reference_timestamp = (
        incident.get("updated_at")
        or incident.get("created_at")
    )

    if not reference_timestamp:

        return []

    reference_time = datetime.fromisoformat(
        reference_timestamp
    ).astimezone()

    start_time = reference_time - timedelta(
        minutes=window_minutes
    )

    end_time = reference_time + timedelta(
        minutes=window_minutes
    )

    logs = read_recent_logs(
        limit=MAX_SCAN_LINES
    )

    relevant_logs = []

    for log in logs:

        message = log["message"].lower()

        log_time = datetime.fromisoformat(
            log["timestamp"]
        )

        # Direct incident ID matches
        if incident_id and (
            incident_id.lower() in message
        ):

            relevant_logs.append({
                **log,
                "match_reason": "INCIDENT_ID"
            })

            continue

        # Other matches must be close to
        # the incident observation timestamp.
        if not start_time <= log_time <= end_time:

            continue

        resource_match = bool(
            resource and resource in message
        )

        title_match = bool(
            title and title in message
        )

        if resource_match or title_match:

            relevant_logs.append({
                **log,
                "match_reason": "RESOURCE_OR_TITLE"
            })

        elif log["level"] in IMPORTANT_LEVELS:

            relevant_logs.append({
                **log,
                "match_reason": "NEARBY_IMPORTANT_EVENT"
            })

    return relevant_logs[-limit:][::-1]


# ==========================================
# COMPLETE LOG ANALYSIS
# ==========================================

def analyze_logs(limit=DEFAULT_LOG_LIMIT):

    if not 1 <= limit <= MAX_LOG_LIMIT:

        raise ValueError(
            "Log limit must be between 1 and 200."
        )

    logs = read_recent_logs(limit=limit)

    return {
        "generated_at": get_timestamp(),

        "log_file": LOG_FILE.name,

        "log_file_exists": LOG_FILE.exists(),

        "summary": summarize_logs(logs),

        "important_logs": get_important_logs(
            logs,
            limit=20
        ),

        "recent_logs": logs[::-1]
    }


# ==========================================
# STANDALONE EXECUTION
# ==========================================

if __name__ == "__main__":

    print("=" * 60)

    print("DEVOPS COPILOT AI - LOG ANALYZER")

    print("=" * 60)

    print("\nAnalysing application logs...\n")

    result = analyze_logs(limit=20)

    print(
        json.dumps(
            result,
            indent=4
        )
    )

    print("\nLog analysis completed.")

    print("=" * 60)