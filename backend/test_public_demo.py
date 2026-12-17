import os
import subprocess
import sys
import unittest


class PublicDemoTests(unittest.TestCase):

    def test_public_demo_integration(self):

        environment = os.environ.copy()

        environment["PUBLIC_DEMO_MODE"] = "true"
        environment["CORS_ORIGINS"] = "http://localhost:5173"

        code = """
from unittest.mock import patch

from fastapi.testclient import TestClient
from main import app

with (
    patch(
        "main.collect_metrics",
        side_effect=AssertionError("Real monitoring accessed")
    ) as metrics,

    patch(
        "main.MetricsCollector",
        side_effect=AssertionError("Real collector started")
    ) as collector,

    patch(
        "main.check_application",
        side_effect=AssertionError("Real application accessed")
    ) as health,

    patch(
        "main.get_application_settings",
        side_effect=AssertionError("Real settings accessed")
    ) as settings,

    patch(
        "ai_engine.get_ai_client",
        side_effect=AssertionError("Gemini accessed")
    ) as ai
):

    with TestClient(app) as client:

        endpoints = [
            "/health",
            "/metrics",
            "/metrics/history",
            "/incidents",
            "/incidents/summary",
            "/analyses",
            "/analyses/stats",
            "/applications/health",
            "/logs",
            "/settings",
            "/database/stats",
        ]

        for endpoint in endpoints:
            assert client.get(endpoint).status_code == 200, endpoint

        assert client.get(
            "/metrics"
        ).json()["environment"]["monitoring_scope"] == "synthetic-demo"

        incidents = client.get("/incidents").json()

        assert incidents["total_incidents"] == 4

        reports = client.get("/analyses").json()

        assert reports["total_analyses"] == 2

        assert all(
            report["analysis_type"] == "DEMO_SAMPLE"
            for report in reports["analyses"]
        )

        for limit in (1, 10, 50, 100, 200):
            response = client.get(
                "/logs",
                params={"limit": limit}
            )

            assert response.status_code == 200
            assert len(response.json()["logs"]) == limit

        for limit in (0, -1, 201):
            assert client.get(
                "/logs",
                params={"limit": limit}
            ).status_code == 422

        incident_id = incidents["incidents"][0]["incident_id"]

        blocked = [
            ("GET", "/docs"),
            ("GET", "/redoc"),
            ("GET", "/openapi.json"),
            ("GET", "/metrics/prometheus"),
            ("POST", "/metrics/collect"),
            ("POST", "/incidents/detect"),
            ("POST", f"/incidents/{incident_id}/analyze"),
            ("DELETE", "/logs"),
            ("POST", "/settings"),
        ]

        for method, endpoint in blocked:
            assert client.request(
                method, endpoint
            ).status_code == 403, endpoint

        response = client.get(
            "/health",
            headers={"Origin": "http://localhost:5173"}
        )

        assert response.headers.get(
            "access-control-allow-origin"
        ) == "http://localhost:5173"

        assert client.get(
            "/settings"
        ).json()["ai"]["configured"] is False

    metrics.assert_not_called()
    collector.assert_not_called()
    health.assert_not_called()
    settings.assert_not_called()
    ai.assert_not_called()

print("PUBLIC DEMO INTEGRATION PASSED")
"""

        result = subprocess.run(
            [sys.executable, "-c", code],
            env=environment,
            capture_output=True,
            text=True,
            timeout=90,
        )

        self.assertEqual(
            result.returncode,
            0,
            result.stdout + result.stderr,
        )

        self.assertIn(
            "PUBLIC DEMO INTEGRATION PASSED",
            result.stdout,
        )


if __name__ == "__main__":
    unittest.main()
