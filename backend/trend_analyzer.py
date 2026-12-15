import json

from datetime import datetime
from statistics import mean

import database


# ==========================================
# CONFIGURATION
# ==========================================

DEFAULT_HISTORY_LIMIT = 100

MAX_HISTORY_LIMIT = 1000

TREND_THRESHOLD = 5.0

RESOURCE_THRESHOLDS = {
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


# ==========================================
# TIMESTAMP
# ==========================================

def get_timestamp():

    return datetime.now().astimezone().isoformat(
        timespec="seconds"
    )


# ==========================================
# TREND CLASSIFICATION
# ==========================================

def classify_trend(values):

    if len(values) < 2:
        return "INSUFFICIENT_DATA"

    change = values[-1] - values[0]

    if change >= TREND_THRESHOLD:
        return "INCREASING"

    if change <= -TREND_THRESHOLD:
        return "DECREASING"

    if max(values) - min(values) >= TREND_THRESHOLD:
        return "FLUCTUATING"

    return "STABLE"


# ==========================================
# RESOURCE ANALYSIS
# ==========================================

def analyze_resource(history, resource):

    if resource not in RESOURCE_THRESHOLDS:
        raise ValueError("Unsupported resource.")

    field = f"{resource}_usage"

    values = [
        record[field]
        for record in history
    ]

    thresholds = RESOURCE_THRESHOLDS[resource]

    if not values:

        return {
            "resource": resource,
            "sample_count": 0,
            "trend": "INSUFFICIENT_DATA"
        }

    warning_samples = sum(
        thresholds["warning"] <= value
        < thresholds["critical"]
        for value in values
    )

    critical_samples = sum(
        value >= thresholds["critical"]
        for value in values
    )

    normal_samples = sum(
        value < thresholds["warning"]
        for value in values
    )

    return {
        "resource": resource,

        "sample_count": len(values),

        "first_recorded_value": round(
            values[0], 2
        ),

        "latest_recorded_value": round(
            values[-1], 2
        ),

        "minimum_usage": round(
            min(values), 2
        ),

        "maximum_usage": round(
            max(values), 2
        ),

        "average_usage": round(
            mean(values), 2
        ),

        "change_percentage_points": round(
            values[-1] - values[0], 2
        ),

        "usage_range": round(
            max(values) - min(values), 2
        ),

        "trend": classify_trend(values),

        "warning_threshold": thresholds["warning"],

        "critical_threshold": thresholds["critical"],

        "normal_samples": normal_samples,

        "warning_samples": warning_samples,

        "critical_samples": critical_samples,

        "threshold_breach_percent": round(
            (
                (warning_samples + critical_samples)
                / len(values)
            ) * 100,
            2
        )
    }


# ==========================================
# HISTORICAL METRICS ANALYSIS
# ==========================================

def analyze_historical_metrics(
    limit=DEFAULT_HISTORY_LIMIT
):

    if not 1 <= limit <= MAX_HISTORY_LIMIT:

        raise ValueError(
            "History limit must be between 1 and 1000."
        )

    history = database.get_metrics_history(
        limit=limit
    )

    # Sort records from oldest to newest
    history = sorted(
        history,
        key=lambda record: (
            datetime.fromisoformat(
                record["timestamp"]
            ),
            record["id"]
        )
    )

    if not history:

        return {
            "generated_at": get_timestamp(),
            "total_samples": 0,
            "status": "INSUFFICIENT_DATA",
            "resources": {}
        }

    first_timestamp = history[0]["timestamp"]

    last_timestamp = history[-1]["timestamp"]

    start_time = datetime.fromisoformat(
        first_timestamp
    )

    end_time = datetime.fromisoformat(
        last_timestamp
    )

    duration_minutes = round(
        (end_time - start_time).total_seconds() / 60,
        2
    )

    return {
        "generated_at": get_timestamp(),

        "total_samples": len(history),

        "status": (
            "AVAILABLE"
            if len(history) >= 2
            else "INSUFFICIENT_DATA"
        ),

        "observation_window": {
            "start": first_timestamp,
            "end": last_timestamp,
            "duration_minutes": duration_minutes
        },

        "resources": {
            "cpu": analyze_resource(
                history, "cpu"
            ),

            "memory": analyze_resource(
                history, "memory"
            ),

            "disk": analyze_resource(
                history, "disk"
            )
        }
    }


# ==========================================
# STANDALONE EXECUTION
# ==========================================

if __name__ == "__main__":

    print("=" * 60)

    print(
        "DEVOPS COPILOT AI - HISTORICAL TREND ANALYSIS"
    )

    print("=" * 60)

    database.initialize_database()

    print("\nAnalysing historical metrics...\n")

    result = analyze_historical_metrics()

    print(
        json.dumps(
            result,
            indent=4
        )
    )

    print("\nHistorical trend analysis completed.")

    print("=" * 60)