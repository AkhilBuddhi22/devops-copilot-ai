import json
import os
import logging
import unittest

from datetime import datetime
from unittest.mock import patch

from settings_service import (
    get_ai_configuration,
    get_logging_configuration,
    get_monitoring_thresholds,
    get_application_settings,
)

from config import (
    APP_NAME,
    APP_ENV,
    MONITORING_SCOPE,
    CPU_WARNING_THRESHOLD,
    CPU_CRITICAL_THRESHOLD,
    MEMORY_WARNING_THRESHOLD,
    MEMORY_CRITICAL_THRESHOLD,
    DISK_WARNING_THRESHOLD,
    DISK_CRITICAL_THRESHOLD,
)

from application_monitor import (
    TIMEOUT,
    WARNING_RESPONSE_TIME,
)

from metrics_collector import DEFAULT_COLLECTION_INTERVAL


# ==========================================
# AI CONFIGURATION TESTS
# ==========================================

class TestAIConfiguration(unittest.TestCase):

    def test_ai_provider(self):
        result = get_ai_configuration()

        self.assertEqual(
            result["provider"],
            "Google Gemini"
        )

    def test_configured_api_key(self):
        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "test-secret-key"}
        ):
            result = get_ai_configuration()

        self.assertTrue(result["configured"])
        self.assertEqual(
            result["configuration_status"],
            "CONFIGURED"
        )

    def test_missing_api_key(self):
        with patch.dict(os.environ, {}, clear=True):
            result = get_ai_configuration()

        self.assertFalse(result["configured"])
        self.assertEqual(
            result["configuration_status"],
            "NOT_CONFIGURED"
        )

    def test_empty_api_key(self):
        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": ""}
        ):
            result = get_ai_configuration()

        self.assertFalse(result["configured"])

    def test_whitespace_api_key(self):
        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "   "}
        ):
            result = get_ai_configuration()

        self.assertFalse(result["configured"])

    def test_placeholder_api_key(self):
        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "your_api_key_here"}
        ):
            result = get_ai_configuration()

        self.assertFalse(result["configured"])

    def test_custom_model(self):
        with patch.dict(
            os.environ,
            {"GEMINI_MODEL": "test-model"}
        ):
            result = get_ai_configuration()

        self.assertEqual(
            result["model"],
            "test-model"
        )

    def test_api_key_not_exposed(self):
        secret = "private-test-api-key"

        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": secret}
        ):
            result = get_ai_configuration()

        self.assertNotIn(
            secret,
            json.dumps(result)
        )

        self.assertNotIn("api_key", result)

    def test_connectivity_not_claimed(self):
        result = get_ai_configuration()

        self.assertFalse(
            result["connectivity_verified"]
        )

    def test_automatic_remediation_disabled(self):
        result = get_ai_configuration()

        self.assertFalse(
            result["automatic_remediation"]
        )


# ==========================================
# MONITORING THRESHOLD TESTS
# ==========================================

class TestMonitoringThresholds(unittest.TestCase):

    def test_cpu_thresholds(self):
        result = get_monitoring_thresholds()

        self.assertEqual(
            result["cpu"]["warning"],
            CPU_WARNING_THRESHOLD
        )

        self.assertEqual(
            result["cpu"]["critical"],
            CPU_CRITICAL_THRESHOLD
        )

    def test_memory_thresholds(self):
        result = get_monitoring_thresholds()

        self.assertEqual(
            result["memory"]["warning"],
            MEMORY_WARNING_THRESHOLD
        )

        self.assertEqual(
            result["memory"]["critical"],
            MEMORY_CRITICAL_THRESHOLD
        )

    def test_disk_thresholds(self):
        result = get_monitoring_thresholds()

        self.assertEqual(
            result["disk"]["warning"],
            DISK_WARNING_THRESHOLD
        )

        self.assertEqual(
            result["disk"]["critical"],
            DISK_CRITICAL_THRESHOLD
        )

    def test_threshold_units(self):
        result = get_monitoring_thresholds()

        for resource in result.values():
            self.assertEqual(
                resource["unit"],
                "percent"
            )

    def test_threshold_ordering(self):
        result = get_monitoring_thresholds()

        for resource in result.values():
            self.assertLess(
                resource["warning"],
                resource["critical"]
            )

    def test_threshold_ranges(self):
        result = get_monitoring_thresholds()

        for resource in result.values():
            self.assertGreaterEqual(
                resource["warning"],
                0
            )

            self.assertLessEqual(
                resource["critical"],
                100
            )


# ==========================================
# LOGGING CONFIGURATION TESTS
# ==========================================

class TestLoggingConfiguration(unittest.TestCase):

    def test_logging_level(self):
        result = get_logging_configuration()

        self.assertEqual(result["level"], "INFO")

    def test_rotation_enabled(self):
        result = get_logging_configuration()

        self.assertTrue(result["rotation_enabled"])

    def test_maximum_file_size_bytes(self):
        result = get_logging_configuration()

        self.assertEqual(
            result["max_file_size_bytes"],
            5 * 1024 * 1024
        )

    def test_maximum_file_size_mb(self):
        result = get_logging_configuration()

        self.assertEqual(
            result["max_file_size_mb"],
            5.0
        )

    def test_backup_count(self):
        result = get_logging_configuration()

        self.assertEqual(
            result["backup_count"],
            3
        )

    def test_encoding(self):
        result = get_logging_configuration()

        self.assertEqual(
            result["encoding"],
            "utf-8"
        )

    def test_missing_file_handler(self):
        with patch(
            "settings_service.logger.handlers",
            [logging.NullHandler()]
        ):
            result = get_logging_configuration()

        self.assertFalse(result["rotation_enabled"])

        self.assertIsNone(
            result["max_file_size_bytes"]
        )

        self.assertIsNone(
            result["max_file_size_mb"]
        )

        self.assertIsNone(result["backup_count"])
        self.assertIsNone(result["encoding"])


# ==========================================
# APPLICATION SETTINGS TESTS
# ==========================================

class TestApplicationSettings(unittest.TestCase):

    def setUp(self):
        self.settings = get_application_settings(
            application_version="1.0.0"
        )

    def test_response_structure(self):
        expected_sections = {
            "timestamp",
            "application",
            "monitoring",
            "application_health",
            "ai",
            "logging",
            "storage",
            "security",
        }

        self.assertEqual(
            set(self.settings.keys()),
            expected_sections
        )

    def test_valid_timestamp(self):
        timestamp = datetime.fromisoformat(
            self.settings["timestamp"]
        )

        self.assertIsNotNone(timestamp.tzinfo)

    def test_application_name(self):
        self.assertEqual(
            self.settings["application"]["name"],
            APP_NAME
        )

    def test_application_version(self):
        self.assertEqual(
            self.settings["application"]["version"],
            "1.0.0"
        )

    def test_custom_application_version(self):
        result = get_application_settings("1.0.0")

        self.assertEqual(
            result["application"]["version"],
            "1.0.0"
        )

    def test_application_environment(self):
        self.assertEqual(
            self.settings["application"]["environment"],
            APP_ENV
        )

    def test_monitoring_scope(self):
        self.assertEqual(
            self.settings["monitoring"]["scope"],
            MONITORING_SCOPE
        )

    def test_default_collection_interval(self):
        self.assertEqual(
            self.settings["monitoring"][
                "metrics_collection_interval_seconds"
            ],
            DEFAULT_COLLECTION_INTERVAL
        )

    def test_custom_collection_interval(self):
        result = get_application_settings(
            application_version="1.0.0",
            collection_interval=30
        )

        self.assertEqual(
            result["monitoring"][
                "metrics_collection_interval_seconds"
            ],
            30
        )

    def test_application_request_timeout(self):
        self.assertEqual(
            self.settings["application_health"][
                "request_timeout_seconds"
            ],
            TIMEOUT
        )

    def test_warning_response_time(self):
        self.assertEqual(
            self.settings["application_health"][
                "warning_response_time_ms"
            ],
            WARNING_RESPONSE_TIME
        )

    def test_database_engine(self):
        self.assertEqual(
            self.settings["storage"]["database_engine"],
            "SQLite"
        )

    def test_persistent_storage(self):
        self.assertTrue(
            self.settings["storage"]["persistent_storage"]
        )

    def test_read_only_settings(self):
        self.assertTrue(
            self.settings["security"]["settings_read_only"]
        )

    def test_automatic_remediation_disabled(self):
        self.assertFalse(
            self.settings["security"][
                "automatic_remediation"
            ]
        )

    def test_credentials_not_exposed(self):
        secret = "sensitive-test-credential"

        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": secret}
        ):
            result = get_application_settings("1.0.0")

        self.assertNotIn(
            secret,
            json.dumps(result)
        )

        self.assertFalse(
            result["security"]["credentials_exposed"]
        )

    def test_json_serializable(self):
        serialized = json.dumps(self.settings)

        self.assertIsInstance(serialized, str)

    def test_sensitive_paths_not_exposed(self):
        from config import DB_PATH, LOG_DIR, LOG_FILE

        serialized = json.dumps(self.settings)

        for path in (DB_PATH, LOG_DIR, LOG_FILE):
            self.assertNotIn(
                json.dumps(str(path))[1:-1],
                serialized
            )


if __name__ == "__main__":
    unittest.main()