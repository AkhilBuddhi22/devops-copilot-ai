import unittest

from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import database
import incident_engine


class TestIncidentEngine(unittest.TestCase):

    def setUp(self):
        """Prepare an isolated database for each test."""

        self.temp_directory = TemporaryDirectory()

        self.addCleanup(self.temp_directory.cleanup)

        self.test_db_path = (
            Path(self.temp_directory.name) / "test_incidents.db"
        )

        self.db_patch = patch.object(
            database,
            "DB_PATH",
            self.test_db_path
        )

        self.db_patch.start()

        self.addCleanup(self.db_patch.stop)

        # Prevent simulated incidents from entering real logs
        self.logger_patch = patch.object(
            incident_engine,
            "logger"
        )

        self.logger_patch.start()

        self.addCleanup(self.logger_patch.stop)

        database.initialize_database()

    def create_snapshot(self, cpu=30, memory=50, disk=50):
        """Generate simulated system metrics."""

        metrics = {}

        values = {
            "cpu": cpu,
            "memory": memory,
            "disk": disk
        }

        for resource, value in values.items():

            thresholds = incident_engine.THRESHOLDS[resource]

            if value >= thresholds["critical"]:
                status = "CRITICAL"

            elif value >= thresholds["warning"]:
                status = "WARNING"

            else:
                status = "NORMAL"

            metrics[resource] = {
                "usage_percent": value,
                "status": status
            }

        statuses = [
            metric["status"]
            for metric in metrics.values()
        ]

        if "CRITICAL" in statuses:
            overall_status = "CRITICAL"

        elif "WARNING" in statuses:
            overall_status = "WARNING"

        else:
            overall_status = "HEALTHY"

        return {
            "timestamp": database.get_timestamp(),
            "status": overall_status,
            "metrics": metrics
        }

    def create_application_snapshot(
        self,
        status="HEALTHY",
        status_code=200,
        response_time=40
    ):
        """Generate simulated application health data."""

        return {
            "timestamp": database.get_timestamp(),
            "application": "DevOps Copilot AI",
            "url": "http://127.0.0.1:8000/health",
            "status": status,
            "status_code": status_code,
            "response_time_ms": response_time,
            "message": f"Simulated application status: {status}"
        }

    # TEST 1
    def test_healthy_system(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot()
        )

        self.assertEqual(
            len(database.get_incidents()),
            0
        )

    # TEST 2
    def test_memory_warning(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=85)
        )

        incidents = database.get_incidents()

        self.assertEqual(len(incidents), 1)

        self.assertEqual(
            incidents[0]["incident_key"],
            "memory"
        )

        self.assertEqual(
            incidents[0]["severity"],
            "WARNING"
        )

    # TEST 3
    def test_memory_critical(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=95)
        )

        incidents = database.get_incidents()

        self.assertEqual(
            incidents[0]["severity"],
            "CRITICAL"
        )

    # TEST 4
    def test_duplicate_incident_prevention(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=85)
        )

        first = database.get_incidents()[0]

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=87)
        )

        incidents = database.get_incidents()

        self.assertEqual(len(incidents), 1)

        self.assertEqual(
            incidents[0]["incident_id"],
            first["incident_id"]
        )

        self.assertEqual(
            incidents[0]["occurrences"],
            2
        )

    # TEST 5
    def test_severity_escalation(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=85)
        )

        first = database.get_incidents()[0]

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=95)
        )

        updated = database.get_incidents()[0]

        self.assertEqual(
            first["incident_id"],
            updated["incident_id"]
        )

        self.assertEqual(
            updated["severity"],
            "CRITICAL"
        )

    # TEST 6
    def test_incident_resolution(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=85)
        )

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=50)
        )

        incident = database.get_incidents()[0]

        self.assertEqual(
            incident["status"],
            "RESOLVED"
        )

        self.assertIsNotNone(
            incident["resolved_at"]
        )

    # TEST 7
    def test_recurring_incident_history(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=85)
        )

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=50)
        )

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=85)
        )

        incidents = database.get_incidents()

        self.assertEqual(len(incidents), 2)

        self.assertNotEqual(
            incidents[0]["incident_id"],
            incidents[1]["incident_id"]
        )

        self.assertEqual(
            incidents[0]["status"],
            "RESOLVED"
        )

        self.assertEqual(
            incidents[1]["status"],
            "OPEN"
        )

    # TEST 8
    def test_cpu_thresholds(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(cpu=70)
        )

        self.assertEqual(
            database.get_incidents()[0]["severity"],
            "WARNING"
        )

        incident_engine.detect_system_incidents(
            self.create_snapshot(cpu=90)
        )

        self.assertEqual(
            database.get_incidents()[0]["severity"],
            "CRITICAL"
        )

    # TEST 9
    def test_disk_thresholds(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(disk=80)
        )

        self.assertEqual(
            database.get_incidents()[0]["severity"],
            "WARNING"
        )

        incident_engine.detect_system_incidents(
            self.create_snapshot(disk=95)
        )

        self.assertEqual(
            database.get_incidents()[0]["severity"],
            "CRITICAL"
        )

    # TEST 10
    def test_multiple_system_incidents(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(
                cpu=95,
                memory=85,
                disk=96
            )
        )

        summary = database.get_incident_summary()

        self.assertEqual(
            summary["open_incidents"],
            3
        )

        self.assertEqual(
            summary["critical_incidents"],
            2
        )

        self.assertEqual(
            summary["warning_incidents"],
            1
        )

    # TEST 11
    def test_application_outage(self):

        snapshot = self.create_application_snapshot(
            status="DOWN",
            status_code=None,
            response_time=None
        )

        incident_engine.detect_application_incidents(
            snapshot
        )

        incident = database.get_incidents()[0]

        self.assertEqual(
            incident["incident_key"],
            "application_outage"
        )

        self.assertEqual(
            incident["severity"],
            "CRITICAL"
        )

    # TEST 12
    def test_application_latency(self):

        snapshot = self.create_application_snapshot(
            status="WARNING",
            response_time=750
        )

        incident_engine.detect_application_incidents(
            snapshot
        )

        incident = database.get_incidents()[0]

        self.assertEqual(
            incident["incident_key"],
            "application_latency"
        )

        self.assertEqual(
            incident["severity"],
            "WARNING"
        )

    # TEST 13
    def test_application_recovery(self):

        incident_engine.detect_application_incidents(
            self.create_application_snapshot(
                status="DOWN",
                status_code=None,
                response_time=None
            )
        )

        incident_engine.detect_application_incidents(
            self.create_application_snapshot()
        )

        incident = database.get_incidents()[0]

        self.assertEqual(
            incident["status"],
            "RESOLVED"
        )

    # TEST 14
    def test_latency_to_outage_transition(self):

        incident_engine.detect_application_incidents(
            self.create_application_snapshot(
                status="WARNING",
                response_time=750
            )
        )

        incident_engine.detect_application_incidents(
            self.create_application_snapshot(
                status="DOWN",
                status_code=None,
                response_time=None
            )
        )

        incidents = database.get_incidents()

        self.assertEqual(len(incidents), 2)

        self.assertEqual(
            incidents[0]["status"],
            "RESOLVED"
        )

        self.assertEqual(
            incidents[1]["incident_key"],
            "application_outage"
        )

        self.assertEqual(
            incidents[1]["status"],
            "OPEN"
        )

    # TEST 15
    def test_complete_detection_pipeline(self):

        system_snapshot = self.create_snapshot(
            memory=85
        )

        application_snapshot = (
            self.create_application_snapshot()
        )

        with patch.object(
            incident_engine,
            "collect_metrics",
            return_value=system_snapshot
        ) as mock_collect:

            with patch.object(
                incident_engine,
                "check_application",
                return_value=application_snapshot
            ) as mock_application:

                result = (
                    incident_engine.run_incident_detection()
                )

        mock_collect.assert_called_once()

        mock_application.assert_called_once()

        self.assertEqual(
            result["summary"]["open_incidents"],
            1
        )

        self.assertGreater(
            result["metrics_record_id"],
            0
        )

        history = database.get_metrics_history()

        self.assertEqual(len(history), 1)

        self.assertEqual(
            history[0]["memory_usage"],
            85
        )

    # TEST 16
    def test_persistent_incident_detection(self):

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=85)
        )

        first = database.get_incidents()[0]

        # Reinitialize the existing database
        database.initialize_database()

        incident_engine.detect_system_incidents(
            self.create_snapshot(memory=88)
        )

        incidents = database.get_incidents()

        self.assertEqual(len(incidents), 1)

        self.assertEqual(
            incidents[0]["incident_id"],
            first["incident_id"]
        )

        self.assertEqual(
            incidents[0]["occurrences"],
            2
        )


if __name__ == "__main__":

    unittest.main(verbosity=2)