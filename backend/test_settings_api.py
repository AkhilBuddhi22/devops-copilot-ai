import json
import unittest

from datetime import datetime
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app


class TestSettingsAPI(unittest.TestCase):

    def setUp(self):
        self.collector = SimpleNamespace(interval=10)

        self.collector_patch = patch.object(
            app.state,
            "metrics_collector",
            self.collector,
            create=True,
        )

        self.collector_patch.start()
        self.addCleanup(self.collector_patch.stop)

        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def test_settings_returns_http_200(self):
        response = self.client.get("/settings")

        self.assertEqual(response.status_code, 200)

    def test_settings_returns_json(self):
        response = self.client.get("/settings")

        self.assertIn(
            "application/json",
            response.headers["content-type"],
        )

    def test_settings_contains_required_sections(self):
        data = self.client.get("/settings").json()

        required_sections = {
            "timestamp",
            "application",
            "monitoring",
            "application_health",
            "ai",
            "logging",
            "storage",
            "security",
        }

        self.assertTrue(
            required_sections.issubset(data.keys())
        )

    def test_settings_contains_application_name(self):
        data = self.client.get("/settings").json()

        self.assertEqual(
            data["application"]["name"],
            "DevOps Copilot AI",
        )

    def test_settings_contains_application_version(self):
        data = self.client.get("/settings").json()

        self.assertEqual(
            data["application"]["version"],
            app.version,
        )

    def test_settings_contains_valid_timestamp(self):
        data = self.client.get("/settings").json()

        timestamp = datetime.fromisoformat(
            data["timestamp"]
        )

        self.assertIsNotNone(timestamp.tzinfo)

    def test_settings_uses_active_collector_interval(self):
        self.collector.interval = 25

        data = self.client.get("/settings").json()

        self.assertEqual(
            data["monitoring"][
                "metrics_collection_interval_seconds"
            ],
            25,
        )

    def test_settings_contains_resource_thresholds(self):
        data = self.client.get("/settings").json()

        thresholds = data["monitoring"]["thresholds"]

        for resource in ("cpu", "memory", "disk"):
            with self.subTest(resource=resource):
                self.assertIn(resource, thresholds)

                self.assertLess(
                    thresholds[resource]["warning"],
                    thresholds[resource]["critical"],
                )

    def test_settings_contains_health_configuration(self):
        data = self.client.get("/settings").json()

        self.assertGreater(
            data["application_health"][
                "request_timeout_seconds"
            ],
            0,
        )

        self.assertGreater(
            data["application_health"][
                "warning_response_time_ms"
            ],
            0,
        )

    def test_settings_is_read_only(self):
        data = self.client.get("/settings").json()

        self.assertTrue(
            data["security"]["settings_read_only"]
        )

    def test_settings_disables_automatic_remediation(self):
        data = self.client.get("/settings").json()

        self.assertFalse(
            data["security"]["automatic_remediation"]
        )

        self.assertFalse(
            data["ai"]["automatic_remediation"]
        )

    def test_settings_does_not_expose_api_key(self):
        fake_key = "test-secret-not-a-real-api-key"

        with patch.dict(
            "os.environ",
            {"GEMINI_API_KEY": fake_key},
        ):
            response = self.client.get("/settings")

        self.assertEqual(response.status_code, 200)

        self.assertNotIn(fake_key, response.text)

        self.assertFalse(
            response.json()["security"][
                "credentials_exposed"
            ]
        )

    def test_settings_reports_configured_ai(self):
        with patch.dict(
            "os.environ",
            {"GEMINI_API_KEY": "mock-test-key"},
        ):
            data = self.client.get("/settings").json()

        self.assertTrue(data["ai"]["configured"])

        self.assertEqual(
            data["ai"]["configuration_status"],
            "CONFIGURED",
        )

    def test_settings_reports_unconfigured_ai(self):
        with patch.dict(
            "os.environ",
            {"GEMINI_API_KEY": ""},
        ):
            data = self.client.get("/settings").json()

        self.assertFalse(data["ai"]["configured"])

    def test_settings_does_not_claim_ai_connectivity(self):
        data = self.client.get("/settings").json()

        self.assertFalse(
            data["ai"]["connectivity_verified"]
        )

    def test_settings_contains_sqlite_configuration(self):
        data = self.client.get("/settings").json()

        self.assertEqual(
            data["storage"]["database_engine"],
            "SQLite",
        )

        self.assertTrue(
            data["storage"]["persistent_storage"]
        )

    def test_settings_rejects_post_requests(self):
        response = self.client.post(
            "/settings",
            json={"settings_read_only": False},
        )

        self.assertEqual(response.status_code, 405)

    def test_settings_rejects_put_requests(self):
        response = self.client.put(
            "/settings",
            json={"environment": "production"},
        )

        self.assertEqual(response.status_code, 405)

    def test_settings_rejects_delete_requests(self):
        response = self.client.delete("/settings")

        self.assertEqual(response.status_code, 405)

    def test_settings_returns_503_without_collector(self):
        with patch.object(
            app.state,
            "metrics_collector",
            None,
        ):
            response = self.client.get("/settings")

        self.assertEqual(response.status_code, 503)

        self.assertEqual(
            response.json()["detail"],
            "Metrics collector is not initialized",
        )

    def test_settings_response_is_json_serializable(self):
        data = self.client.get("/settings").json()

        serialized = json.dumps(data)

        self.assertIsInstance(serialized, str)


if __name__ == "__main__":
    unittest.main()