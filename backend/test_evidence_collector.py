import unittest

from datetime import datetime
from unittest.mock import patch

import evidence_collector as ec


class TestEvidenceCollector(unittest.TestCase):

    def setUp(self):
        self.incident = {
            "incident_id": "INC-TEST-001",
            "title": "High memory utilization",
            "severity": "WARNING",
            "category": "RESOURCE",
            "status": "OPEN",
            "affected_resource": "memory",
            "current_value": 85.0,
            "threshold": 75.0,
            "occurrences": 2,
            "created_at": "2026-01-01T11:50:00+00:00",
            "updated_at": "2026-01-01T12:00:00+00:00",
            "resolved_at": None
        }

        self.snapshot = {
            "timestamp": "2026-01-01T12:01:00+00:00",
            "total_system_processes": 10,
            "accessible_processes": 8,
            "logical_cpu_count": 4,
            "memory_information": {
                "memory_usage_percent": 85.0
            },
            "top_cpu_processes": [
                {"pid": 100, "name": "test-process"}
            ],
            "top_memory_processes": [
                {"pid": 200, "name": "test-memory-process"}
            ]
        }

    def record(self, record_id, timestamp):
        return {
            "id": record_id,
            "timestamp": timestamp
        }

    def log_event(self, timestamp):
        return {
            "timestamp": timestamp,
            "level": "WARNING",
            "message": "Synthetic private log message",
            "match_reason": "RESOURCE_OR_TITLE"
        }

    def test_timestamp_is_timezone_aware(self):
        timestamp = datetime.fromisoformat(ec.get_timestamp())
        self.assertIsNotNone(timestamp.utcoffset())

    def test_incident_context(self):
        result = ec.build_incident_context(self.incident)

        self.assertEqual(result["incident_id"], "INC-TEST-001")
        self.assertEqual(result["recorded_value"], 85.0)
        self.assertEqual(result["threshold"], 75.0)
        self.assertEqual(result["affected_resource"], "memory")
        self.assertEqual(result["severity"], "WARNING")
        self.assertEqual(result["occurrences"], 2)

    def test_empty_incident_context(self):
        result = ec.build_incident_context({})

        self.assertIsNone(result["incident_id"])
        self.assertIsNone(result["recorded_value"])

    def test_reference_time_prefers_updated_at(self):
        result = ec.get_incident_reference_time(self.incident)

        self.assertEqual(
            result,
            datetime.fromisoformat(self.incident["updated_at"])
        )

    def test_reference_time_falls_back_to_created_at(self):
        self.incident["updated_at"] = None

        result = ec.get_incident_reference_time(self.incident)

        self.assertEqual(
            result,
            datetime.fromisoformat(self.incident["created_at"])
        )

    def test_missing_reference_time(self):
        with self.assertRaises(ValueError):
            ec.get_incident_reference_time({})

    def test_invalid_reference_time(self):
        with self.assertRaises(ValueError):
            ec.get_incident_reference_time({
                "updated_at": "invalid-timestamp"
            })

    @patch("evidence_collector.database.get_metrics_history")
    def test_empty_historical_evidence(self, mock_history):
        mock_history.return_value = []

        result = ec.collect_historical_evidence(self.incident)

        self.assertEqual(result["status"], "INSUFFICIENT_DATA")
        self.assertEqual(result["total_samples"], 0)
        self.assertEqual(result["resources"], {})

        mock_history.assert_called_once_with(limit=100)

    @patch("evidence_collector.database.get_metrics_history")
    def test_history_outside_observation_window(self, mock_history):
        mock_history.return_value = [
            self.record(1, "2026-01-01T11:29:59+00:00"),
            self.record(2, "2026-01-01T12:00:01+00:00")
        ]

        result = ec.collect_historical_evidence(self.incident)

        self.assertEqual(result["total_samples"], 0)
        self.assertEqual(result["status"], "INSUFFICIENT_DATA")

    @patch("evidence_collector.analyze_resource")
    @patch("evidence_collector.database.get_metrics_history")
    def test_single_historical_sample(
        self, mock_history, mock_analyze
    ):
        mock_history.return_value = [
            self.record(1, "2026-01-01T11:45:00+00:00")
        ]

        mock_analyze.return_value = {"status": "TEST"}

        result = ec.collect_historical_evidence(self.incident)

        self.assertEqual(result["total_samples"], 1)
        self.assertEqual(result["status"], "INSUFFICIENT_DATA")
        self.assertEqual(mock_analyze.call_count, 3)

    @patch("evidence_collector.analyze_resource")
    @patch("evidence_collector.database.get_metrics_history")
    def test_history_filtering_and_sorting(
        self, mock_history, mock_analyze
    ):
        start = self.record(
            1, "2026-01-01T11:30:00+00:00"
        )

        middle = self.record(
            2, "2026-01-01T11:45:00+00:00"
        )

        end = self.record(
            3, "2026-01-01T12:00:00+00:00"
        )

        mock_history.return_value = [
            end,
            self.record(4, "2026-01-01T12:01:00+00:00"),
            middle,
            start,
            self.record(5, "2026-01-01T11:29:00+00:00")
        ]

        mock_analyze.side_effect = (
            lambda records, resource: {"resource": resource}
        )

        result = ec.collect_historical_evidence(
            self.incident, limit=50
        )

        self.assertEqual(result["status"], "AVAILABLE")
        self.assertEqual(result["total_samples"], 3)

        self.assertEqual(
            result["observation_window"]["start"],
            start["timestamp"]
        )

        self.assertEqual(
            result["observation_window"]["end"],
            end["timestamp"]
        )

        for resource in ("cpu", "memory", "disk"):
            mock_analyze.assert_any_call(
                [start, middle, end], resource
            )

            self.assertEqual(
                result["resources"][resource]["resource"],
                resource
            )

        mock_history.assert_called_once_with(limit=50)

    @patch("evidence_collector.analyze_resource")
    @patch("evidence_collector.database.get_metrics_history")
    def test_equal_timestamps_sorted_by_id(
        self, mock_history, mock_analyze
    ):
        first = self.record(
            1, "2026-01-01T11:45:00+00:00"
        )

        second = self.record(
            2, "2026-01-01T11:45:00+00:00"
        )

        mock_history.return_value = [second, first]
        mock_analyze.return_value = {}

        ec.collect_historical_evidence(self.incident)

        mock_analyze.assert_any_call(
            [first, second], "memory"
        )

    @patch("evidence_collector.collect_process_snapshot")
    def test_live_evidence(self, mock_snapshot):
        mock_snapshot.return_value = self.snapshot

        result = ec.collect_live_evidence(limit=3)

        self.assertEqual(result["status"], "AVAILABLE")
        self.assertEqual(
            result["evidence_type"],
            "LIVE_PROCESS_SNAPSHOT"
        )

        self.assertEqual(result["accessible_processes"], 8)
        self.assertEqual(result["total_system_processes"], 10)
        self.assertEqual(result["logical_cpu_count"], 4)

        self.assertEqual(
            result["top_memory_processes"],
            self.snapshot["top_memory_processes"]
        )

        mock_snapshot.assert_called_once_with(limit=3)

    @patch("evidence_collector.get_incident_logs")
    def test_no_log_evidence(self, mock_logs):
        mock_logs.return_value = []

        result = ec.collect_log_evidence(self.incident)

        self.assertEqual(result["status"], "INSUFFICIENT_DATA")
        self.assertEqual(result["total_relevant_logs"], 0)
        self.assertEqual(result["events"], [])
        self.assertEqual(result["summary"]["total_logs"], 0)

    @patch("evidence_collector.get_incident_logs")
    def test_future_logs_are_excluded(self, mock_logs):
        mock_logs.return_value = [
            self.log_event("2026-01-01T11:55:00+00:00"),
            self.log_event("2026-01-01T12:00:00+00:00"),
            self.log_event("2026-01-01T12:01:00+00:00")
        ]

        result = ec.collect_log_evidence(self.incident)

        self.assertEqual(result["status"], "AVAILABLE")
        self.assertEqual(result["total_relevant_logs"], 2)
        self.assertEqual(result["summary"]["warning_count"], 2)

    @patch("evidence_collector.get_incident_logs")
    def test_raw_log_messages_are_excluded(self, mock_logs):
        mock_logs.return_value = [
            self.log_event("2026-01-01T11:55:00+00:00")
        ]

        result = ec.collect_log_evidence(
            self.incident, limit=5
        )

        self.assertEqual(
            set(result["events"][0]),
            {"timestamp", "level", "match_reason"}
        )

        self.assertNotIn(
            "Synthetic private log message",
            str(result)
        )

        mock_logs.assert_called_once_with(
            self.incident, limit=5
        )

    def test_high_evidence_coverage(self):
        result = ec.assess_evidence_quality(
            {"total_samples": 5},
            {"status": "AVAILABLE"},
            {"total_relevant_logs": 2}
        )

        self.assertEqual(result["evidence_coverage"], "HIGH")
        self.assertEqual(len(result["available_sources"]), 3)
        self.assertEqual(result["missing_evidence"], [])

    def test_medium_evidence_coverage(self):
        result = ec.assess_evidence_quality(
            {"total_samples": 5},
            {"status": "AVAILABLE"},
            {"total_relevant_logs": 0}
        )

        self.assertEqual(result["evidence_coverage"], "MEDIUM")
        self.assertEqual(len(result["available_sources"]), 2)
        self.assertEqual(len(result["missing_evidence"]), 1)

    def test_low_evidence_coverage(self):
        result = ec.assess_evidence_quality(
            {"total_samples": 1},
            {"status": "AVAILABLE"},
            {"total_relevant_logs": 0}
        )

        self.assertEqual(result["evidence_coverage"], "LOW")
        self.assertEqual(len(result["available_sources"]), 1)
        self.assertEqual(len(result["missing_evidence"]), 2)

    def test_all_evidence_unavailable(self):
        result = ec.assess_evidence_quality(
            {"total_samples": 0},
            {"status": "UNAVAILABLE"},
            {"total_relevant_logs": 0}
        )

        self.assertEqual(result["evidence_coverage"], "LOW")
        self.assertEqual(result["available_sources"], [])
        self.assertEqual(len(result["missing_evidence"]), 3)

    def test_evidence_quality_includes_limitations(self):
        result = ec.assess_evidence_quality(
            {"total_samples": 5},
            {"status": "AVAILABLE"},
            {"total_relevant_logs": 2}
        )

        self.assertIn(
            "Evidence coverage is not root cause confidence.",
            result["limitations"]
        )

    def test_missing_incident_id(self):
        with self.assertRaises(ValueError):
            ec.collect_incident_evidence({})

    @patch("evidence_collector.get_incident_logs")
    @patch("evidence_collector.collect_process_snapshot")
    @patch("evidence_collector.analyze_resource")
    @patch("evidence_collector.database.get_metrics_history")
    def test_complete_evidence_collection(
        self,
        mock_history,
        mock_analyze,
        mock_snapshot,
        mock_logs
    ):
        mock_history.return_value = [
            self.record(1, "2026-01-01T11:45:00+00:00"),
            self.record(2, "2026-01-01T11:55:00+00:00")
        ]

        mock_analyze.side_effect = (
            lambda records, resource: {"resource": resource}
        )

        mock_snapshot.return_value = self.snapshot

        mock_logs.return_value = [
            self.log_event("2026-01-01T11:55:00+00:00")
        ]

        result = ec.collect_incident_evidence(self.incident)

        self.assertEqual(result["incident_id"], "INC-TEST-001")
        self.assertEqual(
            result["evidence_quality"]["evidence_coverage"],
            "HIGH"
        )

        self.assertEqual(
            result["historical_evidence"]["total_samples"], 2
        )

        self.assertEqual(
            result["live_process_evidence"]["status"],
            "AVAILABLE"
        )

        self.assertEqual(
            result["log_evidence"]["total_relevant_logs"], 1
        )

        self.assertNotIn(
            "Synthetic private log message",
            str(result)
        )


if __name__ == "__main__":
    unittest.main()
