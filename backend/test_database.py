import unittest
import sqlite3

from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from concurrent.futures import ThreadPoolExecutor

import database


class TestDatabase(unittest.TestCase):

    def setUp(self):
        """Create an isolated database before each test."""

        self.temp_directory = TemporaryDirectory()

        self.addCleanup(
            self.temp_directory.cleanup
        )

        self.test_db_path = (
            Path(self.temp_directory.name) / "test.db"
        )

        self.db_patch = patch.object(
            database,
            "DB_PATH",
            self.test_db_path
        )

        self.db_patch.start()

        self.addCleanup(
            self.db_patch.stop
        )

        database.initialize_database()

    def create_incident(
        self,
        value=85,
        severity="WARNING"
    ):
        """Create a simulated memory incident."""

        return database.create_or_update_incident(
            incident_key="memory",
            title=f"{severity} Memory Utilization",
            severity=severity,
            category="SYSTEM",
            affected_resource="Memory",
            current_value=value,
            threshold=90 if severity == "CRITICAL" else 75,
            message=f"Memory utilization is {value}%"
        )

    def create_metrics_snapshot(self):
        """Generate simulated system metrics."""

        return {
            "timestamp": database.get_timestamp(),
            "status": "WARNING",
            "metrics": {
                "cpu": {
                    "usage_percent": 45.5,
                    "status": "NORMAL"
                },
                "memory": {
                    "usage_percent": 85.0,
                    "status": "WARNING"
                },
                "disk": {
                    "usage_percent": 60.0,
                    "status": "NORMAL"
                }
            }
        }

    # TEST 1
    def test_database_initialization(self):

        self.assertTrue(
            self.test_db_path.exists()
        )

        with database.get_connection() as connection:

            tables = connection.execute(
                "SELECT name FROM sqlite_master WHERE type = ?",
                ("table",)
            ).fetchall()

        table_names = [
            row["name"] for row in tables
        ]

        self.assertIn(
            "incidents",
            table_names
        )

        self.assertIn(
            "metrics_history",
            table_names
        )

    # TEST 2
    def test_incident_creation(self):

        incident = self.create_incident()

        self.assertEqual(
            incident["severity"],
            "WARNING"
        )

        self.assertEqual(
            incident["status"],
            "OPEN"
        )

        self.assertEqual(
            incident["occurrences"],
            1
        )

        self.assertTrue(
            incident["incident_id"].startswith("INC-")
        )

    # TEST 3
    def test_duplicate_prevention(self):

        first = self.create_incident(85)

        second = self.create_incident(87)

        self.assertEqual(
            first["incident_id"],
            second["incident_id"]
        )

        self.assertEqual(
            second["occurrences"],
            2
        )

        self.assertEqual(
            len(database.get_incidents()),
            1
        )

    # TEST 4
    def test_severity_escalation(self):

        first = self.create_incident(85)

        updated = self.create_incident(
            95,
            "CRITICAL"
        )

        self.assertEqual(
            first["incident_id"],
            updated["incident_id"]
        )

        self.assertEqual(
            updated["severity"],
            "CRITICAL"
        )

        self.assertEqual(
            updated["occurrences"],
            2
        )

    # TEST 5
    def test_incident_resolution(self):

        self.create_incident()

        resolved = database.resolve_incident(
            "memory"
        )

        self.assertEqual(
            resolved["status"],
            "RESOLVED"
        )

        self.assertIsNotNone(
            resolved["resolved_at"]
        )

    # TEST 6
    def test_incident_history(self):

        first = self.create_incident()

        database.resolve_incident("memory")

        second = self.create_incident()

        self.assertNotEqual(
            first["incident_id"],
            second["incident_id"]
        )

        incidents = database.get_incidents()

        self.assertEqual(
            len(incidents),
            2
        )

        self.assertEqual(
            incidents[0]["status"],
            "RESOLVED"
        )

        self.assertEqual(
            incidents[1]["status"],
            "OPEN"
        )

    # TEST 7
    def test_get_incident_by_id(self):

        created = self.create_incident()

        retrieved = database.get_incident_by_id(
            created["incident_id"]
        )

        self.assertEqual(
            created,
            retrieved
        )

        self.assertIsNone(
            database.get_incident_by_id("INVALID-ID")
        )

    # TEST 8
    def test_incident_summary(self):

        self.create_incident()

        summary = database.get_incident_summary()

        self.assertEqual(
            summary["total_incidents"],
            1
        )

        self.assertEqual(
            summary["open_incidents"],
            1
        )

        self.assertEqual(
            summary["warning_incidents"],
            1
        )

        self.assertEqual(
            summary["critical_incidents"],
            0
        )

    # TEST 9
    def test_save_metrics(self):

        snapshot = self.create_metrics_snapshot()

        record_id = database.save_metrics(
            snapshot
        )

        self.assertGreater(
            record_id,
            0
        )

        history = database.get_metrics_history()

        self.assertEqual(
            len(history),
            1
        )

        self.assertEqual(
            history[0]["cpu_usage"],
            45.5
        )

        self.assertEqual(
            history[0]["memory_usage"],
            85.0
        )

    # TEST 10
    def test_metrics_history_limit(self):

        for _ in range(5):

            database.save_metrics(
                self.create_metrics_snapshot()
            )

        history = database.get_metrics_history(
            limit=3
        )

        self.assertEqual(
            len(history),
            3
        )

        self.assertGreater(
            history[0]["id"],
            history[1]["id"]
        )

    # TEST 11
    def test_database_statistics(self):

        self.create_incident()

        database.save_metrics(
            self.create_metrics_snapshot()
        )

        statistics = database.get_database_statistics()

        self.assertEqual(
            statistics["total_incidents"],
            1
        )

        self.assertEqual(
            statistics["total_metrics_records"],
            1
        )

    # TEST 12
    def test_database_persistence(self):

        created = self.create_incident()

        # Reopen the database using a new connection
        database.initialize_database()

        retrieved = database.get_incident_by_id(
            created["incident_id"]
        )

        self.assertIsNotNone(
            retrieved
        )

        self.assertEqual(
            created["incident_id"],
            retrieved["incident_id"]
        )

    # TEST 13
    def test_invalid_metrics_limit(self):

        with self.assertRaises(ValueError):

            database.get_metrics_history(limit=0)

        with self.assertRaises(ValueError):

            database.get_metrics_history(limit=1001)

    # TEST 14
    def test_database_integrity(self):

        with database.get_connection() as connection:

            result = connection.execute(
                "PRAGMA integrity_check"
            ).fetchone()[0]

        self.assertEqual(
            result,
            "ok"
        )

    # TEST 15
    def test_concurrent_duplicate_prevention(self):

        with ThreadPoolExecutor(max_workers=4) as executor:

            results = list(
                executor.map(
                    self.create_incident,
                    [81, 82, 83, 84]
                )
            )

        incident_ids = {
            incident["incident_id"]
            for incident in results
        }

        self.assertEqual(
            len(incident_ids),
            1
        )

        incidents = database.get_incidents()

        self.assertEqual(
            len(incidents),
            1
        )

        self.assertEqual(
            incidents[0]["occurrences"],
            4
        )

    # TEST 16
    def test_transaction_rollback(self):

        with self.assertRaises(sqlite3.IntegrityError):

            self.create_incident(
                value=85,
                severity="INVALID"
            )

        self.assertEqual(
            len(database.get_incidents()),
            0
        )


if __name__ == "__main__":

    unittest.main(verbosity=2)