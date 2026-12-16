import unittest
import tempfile

from pathlib import Path
from datetime import datetime
from unittest.mock import patch

import log_analyzer as la


class TestLogAnalyzer(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp_dir.cleanup)

        self.log_file = Path(self.temp_dir.name) / "test.log"

        self.log_patch = patch(
            "log_analyzer.LOG_FILE",
            self.log_file
        )

        self.log_patch.start()
        self.addCleanup(self.log_patch.stop)

        self.incident = {
            "incident_id": "INC-TEST-001",
            "affected_resource": "Memory",
            "title": "High resource utilization",
            "updated_at": "2026-01-01T12:00:00+00:00"
        }

    def write_logs(self, lines):
        self.log_file.write_text(
            "\n".join(lines) + "\n",
            encoding="utf-8"
        )

    def make_log(self, level, message, timestamp=None):
        return {
            "timestamp": timestamp or
                "2026-01-01T12:00:00+00:00",
            "level": level,
            "message": message
        }

    def test_timestamp_is_timezone_aware(self):
        result = datetime.fromisoformat(
            la.get_timestamp()
        )
        self.assertIsNotNone(result.utcoffset())

    def test_redact_api_key(self):
        result = la.redact_sensitive_information(
            "api_key=synthetic-value"
        )
        self.assertEqual(result, "api_key=[REDACTED]")

    def test_redact_password(self):
        result = la.redact_sensitive_information(
            "password: test-password"
        )
        self.assertNotIn("test-password", result)
        self.assertIn("[REDACTED]", result)

    def test_redact_token(self):
        result = la.redact_sensitive_information(
            "token=synthetic-token"
        )
        self.assertNotIn("synthetic-token", result)

    def test_redact_secret(self):
        result = la.redact_sensitive_information(
            "secret=synthetic-secret"
        )
        self.assertNotIn("synthetic-secret", result)

    def test_redact_bearer_token(self):
        result = la.redact_sensitive_information(
            "Authorization: Bearer synthetic-token"
        )
        self.assertIn("Bearer [REDACTED]", result)
        self.assertNotIn("synthetic-token", result)

    def test_redact_google_key_pattern(self):
        fake_key = "AIza" + "X" * 35

        result = la.redact_sensitive_information(
            fake_key
        )

        self.assertEqual(
            result,
            "[REDACTED_API_KEY]"
        )

    def test_message_length_limit(self):
        result = la.redact_sensitive_information(
            "A" * 1000
        )
        self.assertEqual(len(result), 500)

    def test_normal_message_unchanged(self):
        message = "Backend service started"

        self.assertEqual(
            la.redact_sensitive_information(message),
            message
        )

    def test_parse_valid_log(self):
        result = la.parse_log_line(
            "2026-01-01T12:00:00+00:00 | INFO | Started"
        )

        self.assertEqual(result["level"], "INFO")
        self.assertEqual(result["message"], "Started")

        self.assertEqual(
            datetime.fromisoformat(result["timestamp"]),
            datetime.fromisoformat(
                "2026-01-01T12:00:00+00:00"
            )
        )

    def test_parse_invalid_format(self):
        self.assertIsNone(
            la.parse_log_line("Invalid log entry")
        )

    def test_parse_invalid_level(self):
        self.assertIsNone(
            la.parse_log_line(
                "2026-01-01T12:00:00+00:00 | UNKNOWN | Test"
            )
        )

    def test_parse_invalid_timestamp(self):
        self.assertIsNone(
            la.parse_log_line(
                "invalid-date | INFO | Test"
            )
        )

    def test_parse_redacts_sensitive_message(self):
        result = la.parse_log_line(
            "2026-01-01T12:00:00+00:00 | ERROR | password=demo"
        )

        self.assertNotIn("demo", result["message"])
        self.assertIn("[REDACTED]", result["message"])

    def test_missing_log_file(self):
        self.assertEqual(la.read_recent_logs(), [])

    def test_invalid_read_limits(self):
        for limit in (0, -1, la.MAX_SCAN_LINES + 1):
            with self.subTest(limit=limit):
                with self.assertRaises(ValueError):
                    la.read_recent_logs(limit=limit)

    def test_read_recent_logs_respects_limit(self):
        self.write_logs([
            "2026-01-01T12:00:00+00:00 | INFO | First",
            "2026-01-01T12:01:00+00:00 | WARNING | Second",
            "2026-01-01T12:02:00+00:00 | ERROR | Third"
        ])

        result = la.read_recent_logs(limit=2)

        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]["message"], "Second")
        self.assertEqual(result[1]["message"], "Third")

    def test_invalid_log_lines_are_skipped(self):
        self.write_logs([
            "Invalid log entry",
            "2026-01-01T12:00:00+00:00 | INFO | Valid"
        ])

        result = la.read_recent_logs()

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["message"], "Valid")

    def test_empty_log_summary(self):
        result = la.summarize_logs([])

        self.assertEqual(result["total_logs"], 0)
        self.assertEqual(result["error_count"], 0)
        self.assertEqual(result["critical_count"], 0)

    def test_severity_summary(self):
        logs = [
            self.make_log("DEBUG", "Debug"),
            self.make_log("INFO", "Info"),
            self.make_log("WARNING", "Warning"),
            self.make_log("WARNING", "Another warning"),
            self.make_log("ERROR", "Error"),
            self.make_log("CRITICAL", "Critical")
        ]

        result = la.summarize_logs(logs)

        self.assertEqual(result["total_logs"], 6)
        self.assertEqual(result["debug_count"], 1)
        self.assertEqual(result["info_count"], 1)
        self.assertEqual(result["warning_count"], 2)
        self.assertEqual(result["error_count"], 1)
        self.assertEqual(result["critical_count"], 1)

    def test_important_logs_filtering(self):
        logs = [
            self.make_log("INFO", "Info"),
            self.make_log("WARNING", "Warning"),
            self.make_log("ERROR", "Error"),
            self.make_log("CRITICAL", "Critical")
        ]

        result = la.get_important_logs(logs, limit=2)

        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]["level"], "CRITICAL")
        self.assertEqual(result[1]["level"], "ERROR")

    def test_invalid_important_log_limit(self):
        with self.assertRaises(ValueError):
            la.get_important_logs([], limit=0)

    def test_invalid_incident_log_limit(self):
        with self.assertRaises(ValueError):
            la.get_incident_logs(
                self.incident, limit=0
            )

    def test_invalid_observation_window(self):
        for window in (0, 1441):
            with self.subTest(window=window):
                with self.assertRaises(ValueError):
                    la.get_incident_logs(
                        self.incident,
                        window_minutes=window
                    )

    def test_missing_incident_timestamp(self):
        self.assertEqual(
            la.get_incident_logs({}),
            []
        )

    @patch("log_analyzer.read_recent_logs")
    def test_direct_incident_id_match(self, mock_logs):
        mock_logs.return_value = [
            self.make_log(
                "INFO",
                "Incident INC-TEST-001 detected",
                "2026-01-01T10:00:00+00:00"
            )
        ]

        result = la.get_incident_logs(self.incident)

        self.assertEqual(len(result), 1)
        self.assertEqual(
            result[0]["match_reason"],
            "INCIDENT_ID"
        )

    @patch("log_analyzer.read_recent_logs")
    def test_resource_match(self, mock_logs):
        mock_logs.return_value = [
            self.make_log(
                "INFO",
                "Memory usage increased"
            )
        ]

        result = la.get_incident_logs(self.incident)

        self.assertEqual(len(result), 1)
        self.assertEqual(
            result[0]["match_reason"],
            "RESOURCE_OR_TITLE"
        )

    @patch("log_analyzer.read_recent_logs")
    def test_title_match(self, mock_logs):
        mock_logs.return_value = [
            self.make_log(
                "INFO",
                "High resource utilization detected"
            )
        ]

        result = la.get_incident_logs(self.incident)

        self.assertEqual(len(result), 1)
        self.assertEqual(
            result[0]["match_reason"],
            "RESOURCE_OR_TITLE"
        )

    @patch("log_analyzer.read_recent_logs")
    def test_nearby_important_event(self, mock_logs):
        mock_logs.return_value = [
            self.make_log(
                "ERROR",
                "Service request failed"
            )
        ]

        result = la.get_incident_logs(self.incident)

        self.assertEqual(len(result), 1)
        self.assertEqual(
            result[0]["match_reason"],
            "NEARBY_IMPORTANT_EVENT"
        )

    @patch("log_analyzer.read_recent_logs")
    def test_unrelated_info_event_excluded(self, mock_logs):
        mock_logs.return_value = [
            self.make_log(
                "INFO",
                "Routine service startup"
            )
        ]

        self.assertEqual(
            la.get_incident_logs(self.incident),
            []
        )

    @patch("log_analyzer.read_recent_logs")
    def test_outside_window_event_excluded(self, mock_logs):
        mock_logs.return_value = [
            self.make_log(
                "ERROR",
                "Memory usage increased",
                "2026-01-01T10:00:00+00:00"
            )
        ]

        self.assertEqual(
            la.get_incident_logs(self.incident),
            []
        )

    @patch("log_analyzer.read_recent_logs")
    def test_incident_log_limit_and_order(self, mock_logs):
        mock_logs.return_value = [
            self.make_log("WARNING", "First"),
            self.make_log("ERROR", "Second"),
            self.make_log("CRITICAL", "Third")
        ]

        result = la.get_incident_logs(
            self.incident,
            limit=2
        )

        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]["message"], "Third")
        self.assertEqual(result[1]["message"], "Second")

    def test_invalid_analysis_limit(self):
        for limit in (0, 201):
            with self.subTest(limit=limit):
                with self.assertRaises(ValueError):
                    la.analyze_logs(limit=limit)

    def test_analysis_missing_file(self):
        result = la.analyze_logs()

        self.assertFalse(result["log_file_exists"])
        self.assertEqual(
            result["summary"]["total_logs"],
            0
        )
        self.assertEqual(result["recent_logs"], [])

    def test_complete_log_analysis(self):
        self.write_logs([
            "2026-01-01T12:00:00+00:00 | INFO | Started",
            "2026-01-01T12:01:00+00:00 | WARNING | High usage",
            "2026-01-01T12:02:00+00:00 | ERROR | Failed"
        ])

        result = la.analyze_logs(limit=3)

        self.assertTrue(result["log_file_exists"])
        self.assertEqual(result["log_file"], "test.log")
        self.assertEqual(
            result["summary"]["total_logs"],
            3
        )
        self.assertEqual(
            result["summary"]["warning_count"],
            1
        )
        self.assertEqual(
            result["summary"]["error_count"],
            1
        )
        self.assertEqual(
            len(result["important_logs"]),
            2
        )
        self.assertEqual(
            result["recent_logs"][0]["message"],
            "Failed"
        )


if __name__ == "__main__":
    unittest.main()
