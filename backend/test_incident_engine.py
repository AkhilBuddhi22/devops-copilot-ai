from incident_engine import (
    detect_system_incidents,
    detect_application_incidents,
    get_incidents,
    get_incident_summary
)


def create_snapshot(cpu, memory, disk):
    """Create simulated system metrics for testing."""

    return {
        "metrics": {
            "cpu": {
                "usage_percent": cpu
            },
            "memory": {
                "usage_percent": memory
            },
            "disk": {
                "usage_percent": disk
            }
        }
    }


# TEST 1: Warning incident creation
print("\nTEST 1: Warning Incident Creation")

detect_system_incidents(
    create_snapshot(30, 85, 50)
)

first_incident = get_incidents()[0]
first_id = first_incident["incident_id"]

assert first_incident["severity"] == "WARNING"
assert first_incident["status"] == "OPEN"
assert first_incident["occurrences"] == 1

print("PASS: Warning incident created")


# TEST 2: Duplicate incident prevention
print("\nTEST 2: Duplicate Incident Prevention")

detect_system_incidents(
    create_snapshot(30, 87, 50)
)

all_incidents = get_incidents()

assert len(all_incidents) == 1
assert all_incidents[0]["incident_id"] == first_id
assert all_incidents[0]["occurrences"] == 2

print("PASS: Duplicate incident prevented")
print("Occurrences:", all_incidents[0]["occurrences"])


# TEST 3: Severity escalation
print("\nTEST 3: Severity Escalation")

detect_system_incidents(
    create_snapshot(30, 95, 50)
)

incident = get_incidents()[0]

assert incident["severity"] == "CRITICAL"
assert incident["incident_id"] == first_id
assert incident["occurrences"] == 3

print("PASS: WARNING escalated to CRITICAL")


# TEST 4: Incident recovery
print("\nTEST 4: Incident Recovery")

detect_system_incidents(
    create_snapshot(30, 50, 50)
)

incident = get_incidents()[0]

assert incident["status"] == "RESOLVED"
assert incident["resolved_at"] is not None

print("PASS: Incident resolved successfully")


# TEST 5: Incident recurrence and history
print("\nTEST 5: Incident History")

detect_system_incidents(
    create_snapshot(30, 85, 50)
)

all_incidents = get_incidents()

assert len(all_incidents) == 2
assert all_incidents[0]["status"] == "RESOLVED"
assert all_incidents[1]["status"] == "OPEN"
assert all_incidents[1]["incident_id"] != first_id

print("PASS: Previous incident history preserved")


# TEST 6: Application outage detection
print("\nTEST 6: Application Outage Detection")

detect_application_incidents({
    "application": "DevOps Copilot AI",
    "status": "DOWN",
    "status_code": None,
    "response_time_ms": None,
    "message": "Simulated application outage"
})

outage = next(
    incident for incident in get_incidents()
    if incident["incident_key"] == "application_outage"
)

assert outage["severity"] == "CRITICAL"
assert outage["status"] == "OPEN"

print("PASS: Application outage detected")


# TEST 7: Application recovery
print("\nTEST 7: Application Recovery")

detect_application_incidents({
    "application": "DevOps Copilot AI",
    "status": "HEALTHY",
    "status_code": 200,
    "response_time_ms": 40,
    "message": "Simulated application recovery"
})

outage = next(
    incident for incident in get_incidents()
    if incident["incident_key"] == "application_outage"
)

assert outage["status"] == "RESOLVED"

print("PASS: Application recovery detected")


# Final summary
print("\n" + "=" * 50)
print("ALL 7 INCIDENT ENGINE TESTS PASSED")
print("=" * 50)

print("\nFinal Incident Summary:")

for key, value in get_incident_summary().items():
    print(f"{key}: {value}")