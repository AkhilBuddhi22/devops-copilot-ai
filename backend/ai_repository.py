import json

from uuid import uuid4

import database


# ==========================================
# CONFIGURATION
# ==========================================

DEFAULT_ANALYSIS_LIMIT = 20

MAX_ANALYSIS_LIMIT = 100


# ==========================================
# INITIALIZE AI ANALYSIS TABLE
# ==========================================

def initialize_ai_table():

    with database.get_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS ai_analyses (

                analysis_id TEXT PRIMARY KEY,

                incident_id TEXT NOT NULL,

                model TEXT NOT NULL,

                generated_at TEXT NOT NULL,

                analysis_type TEXT NOT NULL,

                priority TEXT NOT NULL CHECK (
                    priority IN (
                        'LOW',
                        'MEDIUM',
                        'HIGH',
                        'CRITICAL'
                    )
                ),

                evidence_coverage TEXT NOT NULL CHECK (
                    evidence_coverage IN (
                        'LOW',
                        'MEDIUM',
                        'HIGH',
                        'UNKNOWN'
                    )
                ),

                evidence_quality_json TEXT NOT NULL,

                analysis_json TEXT NOT NULL,

                FOREIGN KEY (incident_id)
                    REFERENCES incidents(incident_id)
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_ai_analysis_incident
            ON ai_analyses (incident_id)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_ai_analysis_generated_at
            ON ai_analyses (generated_at)
        """)


# ==========================================
# CONVERT DATABASE RECORD TO DICTIONARY
# ==========================================

def deserialize_analysis(record):

    if record is None:
        return None

    result = dict(record)

    result["evidence_quality"] = json.loads(
        result.pop("evidence_quality_json")
    )

    result["analysis"] = json.loads(
        result.pop("analysis_json")
    )

    return result


# ==========================================
# SAVE AI ANALYSIS
# ==========================================

def save_analysis(result):

    incident_id = result.get("incident_id")

    if not incident_id:

        raise ValueError(
            "Incident ID is required."
        )

    analysis = result["analysis"]

    evidence_quality = result.get(
        "evidence_quality", {}
    )

    analysis_id = (
        f"ANA-{uuid4().hex.upper()}"
    )

    with database.get_connection() as connection:

        existing_incident = connection.execute(
            """
            SELECT incident_id
            FROM incidents
            WHERE incident_id = ?
            """,
            (incident_id,)
        ).fetchone()

        if existing_incident is None:

            raise ValueError(
                "Incident does not exist."
            )

        connection.execute(
            """
            INSERT INTO ai_analyses (

                analysis_id,
                incident_id,
                model,
                generated_at,
                analysis_type,
                priority,
                evidence_coverage,
                evidence_quality_json,
                analysis_json

            )

            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                analysis_id,

                incident_id,

                result["model"],

                result["generated_at"],

                result.get(
                    "analysis_type",
                    "EVIDENCE_BASED"
                ),

                analysis["priority"],

                evidence_quality.get(
                    "evidence_coverage",
                    "UNKNOWN"
                ),

                json.dumps(
                    evidence_quality
                ),

                json.dumps(
                    analysis
                )
            )
        )

        record = connection.execute(
            """
            SELECT *
            FROM ai_analyses
            WHERE analysis_id = ?
            """,
            (analysis_id,)
        ).fetchone()

        return deserialize_analysis(record)


# ==========================================
# GET ANALYSIS BY ID
# ==========================================

def get_analysis_by_id(analysis_id):

    with database.get_connection() as connection:

        record = connection.execute(
            """
            SELECT *
            FROM ai_analyses
            WHERE analysis_id = ?
            """,
            (analysis_id,)
        ).fetchone()

        return deserialize_analysis(record)


# ==========================================
# GET INCIDENT ANALYSIS HISTORY
# ==========================================

def get_incident_analyses(
    incident_id,
    limit=DEFAULT_ANALYSIS_LIMIT
):

    if not 1 <= limit <= MAX_ANALYSIS_LIMIT:

        raise ValueError(
            "Analysis limit must be between 1 and 100."
        )

    with database.get_connection() as connection:

        records = connection.execute(
            """
            SELECT *
            FROM ai_analyses

            WHERE incident_id = ?

            ORDER BY
                julianday(generated_at) DESC,
                rowid DESC

            LIMIT ?
            """,
            (incident_id, limit)
        ).fetchall()

        return [
            deserialize_analysis(record)
            for record in records
        ]


# ==========================================
# GET LATEST INCIDENT ANALYSIS
# ==========================================

def get_latest_analysis(incident_id):

    analyses = get_incident_analyses(
        incident_id,
        limit=1
    )

    if not analyses:
        return None

    return analyses[0]


# ==========================================
# GET ALL AI ANALYSES
# ==========================================

def get_all_analyses(
    limit=DEFAULT_ANALYSIS_LIMIT
):

    if not 1 <= limit <= MAX_ANALYSIS_LIMIT:

        raise ValueError(
            "Analysis limit must be between 1 and 100."
        )

    with database.get_connection() as connection:

        records = connection.execute(
            """
            SELECT *
            FROM ai_analyses

            ORDER BY
                julianday(generated_at) DESC,
                rowid DESC

            LIMIT ?
            """,
            (limit,)
        ).fetchall()

        return [
            deserialize_analysis(record)
            for record in records
        ]


# ==========================================
# AI ANALYSIS STATISTICS
# ==========================================

def get_analysis_statistics():

    with database.get_connection() as connection:

        record = connection.execute("""
            SELECT

                COUNT(*) AS total_analyses,

                COUNT(DISTINCT incident_id)
                    AS analyzed_incidents,

                COUNT(
                    CASE WHEN priority = 'LOW'
                    THEN 1 END
                ) AS low_priority,

                COUNT(
                    CASE WHEN priority = 'MEDIUM'
                    THEN 1 END
                ) AS medium_priority,

                COUNT(
                    CASE WHEN priority = 'HIGH'
                    THEN 1 END
                ) AS high_priority,

                COUNT(
                    CASE WHEN priority = 'CRITICAL'
                    THEN 1 END
                ) AS critical_priority

            FROM ai_analyses
        """).fetchone()

        return dict(record)


# ==========================================
# STANDALONE EXECUTION
# ==========================================

if __name__ == "__main__":

    print("=" * 60)

    print("DEVOPS COPILOT AI - AI REPOSITORY")

    print("=" * 60)

    database.initialize_database()

    initialize_ai_table()

    print("\nAI analysis table initialized successfully.")

    print("\nAI analysis statistics:\n")

    print(
        json.dumps(
            get_analysis_statistics(),
            indent=4
        )
    )

    print("\nAI repository initialization completed.")

    print("=" * 60)