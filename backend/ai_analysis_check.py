import json

import database

from ai_engine import analyze_incident, AIEngineError


def main():

    print("=" * 60)
    print("DEVOPS COPILOT AI - LIVE INCIDENT ANALYSIS")
    print("=" * 60)

    database.initialize_database()

    incidents = database.get_incidents()

    if not incidents:
        print("No incidents found in the database.")
        return

    open_incidents = [
        incident
        for incident in incidents
        if incident["status"] == "OPEN"
    ]

    if not open_incidents:
        print("No open incidents available for analysis.")
        return

    # Select the most recently updated open incident
    incident = max(
        open_incidents,
        key=lambda item: item["updated_at"]
    )

    print("\nINCIDENT RETRIEVED FROM SQLITE")
    print("-" * 60)

    print(json.dumps(incident, indent=4))

    print("\nGenerating AI analysis...")
    print("Please wait...\n")

    try:

        result = analyze_incident(incident)

        print("STRUCTURED AI INCIDENT ANALYSIS")
        print("-" * 60)

        print(json.dumps(result, indent=4))

        print("-" * 60)
        print("AI incident analysis successful.")

    except AIEngineError as error:

        print("AI incident analysis failed.")
        print(f"Error type: {type(error).__name__}")
        print(f"Message: {error}")

        raise SystemExit(1)

    print("=" * 60)


if __name__ == "__main__":
    main()