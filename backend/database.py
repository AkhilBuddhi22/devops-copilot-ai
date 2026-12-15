import sqlite3

from pathlib import Path
from contextlib import contextmanager
from datetime import datetime
from uuid import uuid4

from config import BASE_DIR, DB_PATH



def get_timestamp():
    """Return the current timestamp."""

    return datetime.now().astimezone().isoformat(
        timespec="seconds"
    )


@contextmanager
def get_connection():
    """Create and safely close a database connection."""

    # Ensure the database directory exists
    Path(DB_PATH).parent.mkdir(
        parents=True,
        exist_ok=True
    )

    connection = sqlite3.connect(
        DB_PATH,
        timeout=10
    )

    connection.row_factory = sqlite3.Row

    try:

        yield connection

        connection.commit()

    except Exception:

        connection.rollback()

        raise

    finally:

        connection.close()


def initialize_database():
    """Initialize database tables and indexes."""

    with get_connection() as connection:

        connection.execute("PRAGMA journal_mode=WAL")

        connection.execute("""
            CREATE TABLE IF NOT EXISTS incidents (

                incident_id TEXT PRIMARY KEY,

                incident_key TEXT NOT NULL,

                title TEXT NOT NULL,

                severity TEXT NOT NULL
                    CHECK (severity IN ('WARNING', 'CRITICAL')),

                category TEXT NOT NULL
                    CHECK (category IN ('SYSTEM', 'APPLICATION')),

                status TEXT NOT NULL DEFAULT 'OPEN'
                    CHECK (status IN ('OPEN', 'RESOLVED')),

                affected_resource TEXT NOT NULL,

                current_value REAL,

                threshold REAL,

                message TEXT NOT NULL,

                created_at TEXT NOT NULL,

                updated_at TEXT NOT NULL,

                resolved_at TEXT,

                occurrences INTEGER NOT NULL DEFAULT 1
                    CHECK (occurrences >= 1)

            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS metrics_history (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                timestamp TEXT NOT NULL,

                cpu_usage REAL NOT NULL,

                memory_usage REAL NOT NULL,

                disk_usage REAL NOT NULL,

                cpu_status TEXT NOT NULL,

                memory_status TEXT NOT NULL,

                disk_status TEXT NOT NULL,

                overall_status TEXT NOT NULL

            )
        """)

        # Prevent multiple open incidents for the same resource
        connection.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS
            idx_unique_open_incident

            ON incidents (incident_key)

            WHERE status = 'OPEN'
        """)

        # Improve incident queries
        connection.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_incident_status

            ON incidents (status)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_incident_created_at

            ON incidents (created_at)
        """)

        # Improve historical metrics queries
        connection.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_metrics_timestamp

            ON metrics_history (timestamp)
        """)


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
    """Create an incident or update an existing open incident."""

    timestamp = get_timestamp()

    with get_connection() as connection:

        # Prevent concurrent writers from creating duplicates
        connection.execute("BEGIN IMMEDIATE")

        existing = connection.execute("""
            SELECT *

            FROM incidents

            WHERE incident_key = ?

            AND status = 'OPEN'

        """, (incident_key,)).fetchone()

        if existing:

            incident_id = existing["incident_id"]

            connection.execute("""
                UPDATE incidents

                SET title = ?,
                    severity = ?,
                    current_value = ?,
                    threshold = ?,
                    message = ?,
                    updated_at = ?,
                    occurrences = occurrences + 1

                WHERE incident_id = ?

            """, (
                title,
                severity,
                current_value,
                threshold,
                message,
                timestamp,
                incident_id
            ))

        else:

            incident_id = f"INC-{uuid4().hex.upper()}"

            connection.execute("""
                INSERT INTO incidents (

                    incident_id,
                    incident_key,
                    title,
                    severity,
                    category,
                    status,
                    affected_resource,
                    current_value,
                    threshold,
                    message,
                    created_at,
                    updated_at,
                    resolved_at,
                    occurrences

                )

                VALUES (
                    ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?, ?
                )

            """, (
                incident_id,
                incident_key,
                title,
                severity,
                category,
                "OPEN",
                affected_resource,
                current_value,
                threshold,
                message,
                timestamp,
                timestamp,
                None,
                1
            ))

        incident = connection.execute("""
            SELECT *

            FROM incidents

            WHERE incident_id = ?

        """, (incident_id,)).fetchone()

        return dict(incident)


def resolve_incident(incident_key):
    """Resolve an existing open incident."""

    timestamp = get_timestamp()

    with get_connection() as connection:

        connection.execute("BEGIN IMMEDIATE")

        existing = connection.execute("""
            SELECT incident_id

            FROM incidents

            WHERE incident_key = ?

            AND status = 'OPEN'

        """, (incident_key,)).fetchone()

        if existing is None:

            return None

        incident_id = existing["incident_id"]

        connection.execute("""
            UPDATE incidents

            SET status = 'RESOLVED',
                resolved_at = ?,
                updated_at = ?

            WHERE incident_id = ?

        """, (
            timestamp,
            timestamp,
            incident_id
        ))

        incident = connection.execute("""
            SELECT *

            FROM incidents

            WHERE incident_id = ?

        """, (incident_id,)).fetchone()

        return dict(incident)


def get_incidents():
    """Retrieve all incidents from the database."""

    with get_connection() as connection:

        rows = connection.execute("""
            SELECT *

            FROM incidents

            ORDER BY rowid ASC
        """).fetchall()

        return [dict(row) for row in rows]


def get_incident_by_id(incident_id):
    """Retrieve a specific incident using its unique ID."""

    with get_connection() as connection:

        row = connection.execute("""
            SELECT *

            FROM incidents

            WHERE incident_id = ?

        """, (incident_id,)).fetchone()

        return dict(row) if row else None


def get_incident_summary():
    """Calculate incident statistics."""

    with get_connection() as connection:

        row = connection.execute("""
            SELECT

                COUNT(*) AS total_incidents,

                COUNT(
                    CASE WHEN status = 'OPEN'
                    THEN 1 END
                ) AS open_incidents,

                COUNT(
                    CASE WHEN status = 'RESOLVED'
                    THEN 1 END
                ) AS resolved_incidents,

                COUNT(
                    CASE WHEN status = 'OPEN'
                    AND severity = 'CRITICAL'
                    THEN 1 END
                ) AS critical_incidents,

                COUNT(
                    CASE WHEN status = 'OPEN'
                    AND severity = 'WARNING'
                    THEN 1 END
                ) AS warning_incidents

            FROM incidents

        """).fetchone()

        return dict(row)


def save_metrics(snapshot):
    """Save a system metrics snapshot."""

    metrics = snapshot["metrics"]

    with get_connection() as connection:

        cursor = connection.execute("""
            INSERT INTO metrics_history (

                timestamp,
                cpu_usage,
                memory_usage,
                disk_usage,
                cpu_status,
                memory_status,
                disk_status,
                overall_status

            )

            VALUES (?, ?, ?, ?, ?, ?, ?, ?)

        """, (
            snapshot["timestamp"],
            metrics["cpu"]["usage_percent"],
            metrics["memory"]["usage_percent"],
            metrics["disk"]["usage_percent"],
            metrics["cpu"]["status"],
            metrics["memory"]["status"],
            metrics["disk"]["status"],
            snapshot["status"]
        ))

        return cursor.lastrowid


def get_metrics_history(limit=100):
    """Retrieve recent historical system metrics."""

    if not 1 <= limit <= 1000:

        raise ValueError(
            "Limit must be between 1 and 1000"
        )

    with get_connection() as connection:

        rows = connection.execute("""
            SELECT *

            FROM metrics_history

            ORDER BY id DESC

            LIMIT ?

        """, (limit,)).fetchall()

        return [dict(row) for row in rows]


def get_database_statistics():
    """Retrieve database record counts."""

    with get_connection() as connection:

        incident_count = connection.execute("""
            SELECT COUNT(*) FROM incidents
        """).fetchone()[0]

        metrics_count = connection.execute("""
            SELECT COUNT(*) FROM metrics_history
        """).fetchone()[0]

        return {
            "database": DB_PATH.name,
            "total_incidents": incident_count,
            "total_metrics_records": metrics_count
        }


# Standalone database initialization
if __name__ == "__main__":

    import json

    initialize_database()

    print("\nDEVOPS COPILOT AI - DATABASE")

    print("=" * 60)

    print("Database initialized successfully.")

    print(f"Database location: {DB_PATH}")

    print("\nDatabase statistics:")

    print(
        json.dumps(
            get_database_statistics(),
            indent=4
        )
    )

    print("=" * 60)