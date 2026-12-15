import unittest

from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch, AsyncMock

from fastapi.testclient import TestClient

import main


class TestFastAPIEndpoints(unittest.TestCase):

    def setUp(self):

        self.client = TestClient(main.app)
        self.addCleanup(self.client.close)

        self.incident = {
            "incident_id": "INC-TEST-001",
            "severity": "WARNING",
            "status": "OPEN",
            "resource": "cpu"
        }

        self.analysis = {
            "analysis_id": "ANA-TEST-001",
            "incident_id": "INC-TEST-001"
        }

        self.snapshot = {
            "timestamp": "2026-12-15T13:00:00+05:30",
            "status": "HEALTHY",
            "metrics": {
                "cpu": {
                    "usage_percent": 30,
                    "status": "NORMAL"
                },
                "memory": {
                    "usage_percent": 40,
                    "status": "NORMAL"
                },
                "disk": {
                    "usage_percent": 50,
                    "status": "NORMAL"
                }
            }
        }

    # ======================================
    # GENERAL AND HEALTH ENDPOINTS
    # ======================================

    def test_home_endpoint(self):

        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(
            data["project"],
            "DevOps Copilot AI"
        )

        self.assertEqual(data["status"], "running")

        self.assertIn("endpoints", data)

    def test_health_endpoint(self):

        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["status"], "ok")

        self.assertEqual(
            data["service"],
            "devops-copilot-ai"
        )

        timestamp = datetime.fromisoformat(
            data["timestamp"]
        )

        self.assertIsNotNone(timestamp.tzinfo)

    def test_unknown_endpoint(self):

        response = self.client.get(
            "/nonexistent-endpoint"
        )

        self.assertEqual(response.status_code, 404)

    # ======================================
    # SYSTEM METRICS
    # ======================================

    @patch("main.collect_metrics")
    def test_metrics_endpoint(self, mock_collect):

        mock_collect.return_value = self.snapshot

        response = self.client.get("/metrics")

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json(),
            self.snapshot
        )

        mock_collect.assert_called_once_with()

    @patch("main.database.save_metrics")
    @patch("main.collect_metrics")
    def test_collect_metrics(
        self,
        mock_collect,
        mock_save
    ):

        mock_collect.return_value = self.snapshot
        mock_save.return_value = 101

        response = self.client.post(
            "/metrics/collect"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["record_id"], 101)

        self.assertEqual(
            data["snapshot"],
            self.snapshot
        )

        mock_save.assert_called_once_with(
            self.snapshot
        )

    @patch("main.database.get_metrics_history")
    def test_metrics_history(self, mock_history):

        mock_history.return_value = [
            {"id": 1, "cpu_usage": 40}
        ]

        response = self.client.get(
            "/metrics/history?limit=50"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["total_records"], 1)
        self.assertEqual(data["limit"], 50)

        mock_history.assert_called_once_with(
            limit=50
        )

    @patch("main.database.get_metrics_history")
    def test_empty_metrics_history(
        self,
        mock_history
    ):

        mock_history.return_value = []

        response = self.client.get(
            "/metrics/history"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["total_records"],
            0
        )

        mock_history.assert_called_once_with(
            limit=100
        )

    def test_invalid_metrics_history_limit(self):

        response = self.client.get(
            "/metrics/history?limit=0"
        )

        self.assertEqual(response.status_code, 422)

    def test_excessive_metrics_history_limit(self):

        response = self.client.get(
            "/metrics/history?limit=1001"
        )

        self.assertEqual(response.status_code, 422)

    def test_non_numeric_history_limit(self):

        response = self.client.get(
            "/metrics/history?limit=abc"
        )

        self.assertEqual(response.status_code, 422)

    # ======================================
    # PROMETHEUS
    # ======================================

    def test_prometheus_endpoint(self):

        response = self.client.get(
            "/metrics/prometheus"
        )

        self.assertEqual(response.status_code, 200)

        self.assertIn(
            "text/plain",
            response.headers["content-type"]
        )

        self.assertIn(
            "devops_cpu_usage_percent",
            response.text
        )

    # ======================================
    # APPLICATION MONITORING
    # ======================================

    @patch("main.check_application")
    def test_application_health(self, mock_check):

        mock_check.return_value = {
            "status": "HEALTHY",
            "status_code": 200,
            "response_time_ms": 100
        }

        response = self.client.get(
            "/applications/health"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["status"],
            "HEALTHY"
        )

    @patch("main.check_application")
    def test_application_down(self, mock_check):

        mock_check.return_value = {
            "status": "DOWN",
            "status_code": None
        }

        response = self.client.get(
            "/applications/health"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["status"],
            "DOWN"
        )

    # ======================================
    # LOG MANAGEMENT
    # ======================================

    def test_missing_log_file(self):

        with TemporaryDirectory() as directory:

            path = Path(directory) / "missing.log"

            with patch("main.LOG_FILE", path):

                response = self.client.get("/logs")

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json(),
            {"total_logs": 0, "logs": []}
        )

    def test_read_log_file(self):

        with TemporaryDirectory() as directory:

            path = Path(directory) / "app.log"

            path.write_text(
                "2026-12-15 13:00:00 | INFO | Started\n"
                "Invalid log entry\n"
                "2026-12-15 13:01:00 | ERROR | Failed\n",
                encoding="utf-8"
            )

            with patch("main.LOG_FILE", path):

                response = self.client.get("/logs")

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["total_logs"], 2)

        self.assertEqual(
            data["logs"][0]["level"],
            "INFO"
        )

        self.assertEqual(
            data["logs"][1]["level"],
            "ERROR"
        )

    def test_log_limit(self):

        with TemporaryDirectory() as directory:

            path = Path(directory) / "app.log"

            path.write_text(
                "2026-12-15 13:00:00 | INFO | First\n"
                "2026-12-15 13:01:00 | INFO | Second\n",
                encoding="utf-8"
            )

            with patch("main.LOG_FILE", path):

                response = self.client.get(
                    "/logs?limit=1"
                )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["total_logs"],
            1
        )

        self.assertEqual(
            response.json()["logs"][0]["message"],
            "Second"
        )

    def test_invalid_log_limit(self):

        response = self.client.get("/logs?limit=201")

        self.assertEqual(response.status_code, 422)

    # ======================================
    # INCIDENT MANAGEMENT
    # ======================================

    @patch("main.run_incident_detection")
    def test_detect_incidents(self, mock_detect):

        mock_detect.return_value = {
            "incidents": [self.incident]
        }

        response = self.client.post(
            "/incidents/detect"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["incidents"],
            [self.incident]
        )

        mock_detect.assert_called_once_with()

    @patch("main.get_incidents")
    def test_list_incidents(self, mock_incidents):

        mock_incidents.return_value = [
            self.incident
        ]

        response = self.client.get("/incidents")

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["total_incidents"],
            1
        )

    @patch("main.get_incidents")
    def test_empty_incidents(self, mock_incidents):

        mock_incidents.return_value = []

        response = self.client.get("/incidents")

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["total_incidents"],
            0
        )

    @patch("main.get_incident_summary")
    def test_incident_summary(self, mock_summary):

        mock_summary.return_value = {
            "total_incidents": 2,
            "open_incidents": 1,
            "resolved_incidents": 1,
            "critical_incidents": 0,
            "warning_incidents": 1
        }

        response = self.client.get(
            "/incidents/summary"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["open_incidents"],
            1
        )

    @patch("main.database.get_incident_by_id")
    def test_incident_details(self, mock_incident):

        mock_incident.return_value = self.incident

        response = self.client.get(
            "/incidents/INC-TEST-001"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json(),
            self.incident
        )

        mock_incident.assert_called_once_with(
            "INC-TEST-001"
        )

    @patch("main.database.get_incident_by_id")
    def test_incident_not_found(self, mock_incident):

        mock_incident.return_value = None

        response = self.client.get(
            "/incidents/UNKNOWN"
        )

        self.assertEqual(response.status_code, 404)

        self.assertEqual(
            response.json()["detail"],
            "Incident not found"
        )

    # ======================================
    # AI ANALYSIS GENERATION
    # ======================================

    @patch("main.ai_repository.save_analysis")
    @patch("main.analyze_incident")
    @patch("main.database.get_incident_by_id")
    def test_generate_ai_analysis(
        self,
        mock_incident,
        mock_analyze,
        mock_save
    ):

        mock_incident.return_value = self.incident
        mock_analyze.return_value = self.analysis
        mock_save.return_value = self.analysis

        response = self.client.post(
            "/incidents/INC-TEST-001/analyze"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["analysis_id"],
            "ANA-TEST-001"
        )

        mock_analyze.assert_called_once_with(
            self.incident
        )

        mock_save.assert_called_once_with(
            self.analysis
        )

    @patch("main.analyze_incident")
    @patch("main.database.get_incident_by_id")
    def test_analyze_missing_incident(
        self,
        mock_incident,
        mock_analyze
    ):

        mock_incident.return_value = None

        response = self.client.post(
            "/incidents/UNKNOWN/analyze"
        )

        self.assertEqual(response.status_code, 404)

        mock_analyze.assert_not_called()

    def simulate_ai_error(
        self,
        exception_type,
        expected_status,
        expected_detail
    ):

        with (
            patch(
                "main.database.get_incident_by_id",
                return_value=self.incident
            ),

            patch(
                "main.analyze_incident",
                side_effect=exception_type("Test error")
            ),

            patch(
                "main.ai_repository.save_analysis"
            ) as mock_save
        ):

            response = self.client.post(
                "/incidents/INC-TEST-001/analyze"
            )

            mock_save.assert_not_called()

        self.assertEqual(
            response.status_code,
            expected_status
        )

        self.assertEqual(
            response.json()["detail"],
            expected_detail
        )

    def test_ai_configuration_error(self):

        self.simulate_ai_error(
            main.AIConfigurationError,
            503,
            "AI service is not configured"
        )

    def test_ai_service_error(self):

        self.simulate_ai_error(
            main.AIServiceError,
            503,
            "AI service is temporarily unavailable"
        )

    def test_ai_response_error(self):

        self.simulate_ai_error(
            main.AIResponseError,
            502,
            "AI service returned an invalid response"
        )

    def test_ai_evidence_error(self):

        self.simulate_ai_error(
            main.AIEvidenceError,
            500,
            "Unable to collect incident evidence"
        )

    def test_ai_engine_error(self):

        self.simulate_ai_error(
            main.AIEngineError,
            500,
            "Incident analysis failed"
        )

    # ======================================
    # INCIDENT AI ANALYSIS HISTORY
    # ======================================

    @patch("main.ai_repository.get_incident_analyses")
    @patch("main.database.get_incident_by_id")
    def test_incident_analysis_history(
        self,
        mock_incident,
        mock_analyses
    ):

        mock_incident.return_value = self.incident
        mock_analyses.return_value = [self.analysis]

        response = self.client.get(
            "/incidents/INC-TEST-001/analyses?limit=10"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["total_analyses"], 1)
        self.assertEqual(data["limit"], 10)

        mock_analyses.assert_called_once_with(
            "INC-TEST-001",
            limit=10
        )

    @patch("main.database.get_incident_by_id")
    def test_history_missing_incident(
        self,
        mock_incident
    ):

        mock_incident.return_value = None

        response = self.client.get(
            "/incidents/UNKNOWN/analyses"
        )

        self.assertEqual(response.status_code, 404)

    def test_invalid_incident_analysis_limit(self):

        response = self.client.get(
            "/incidents/INC-TEST-001/analyses?limit=101"
        )

        self.assertEqual(response.status_code, 422)

    @patch("main.ai_repository.get_latest_analysis")
    @patch("main.database.get_incident_by_id")
    def test_latest_analysis(
        self,
        mock_incident,
        mock_latest
    ):

        mock_incident.return_value = self.incident
        mock_latest.return_value = self.analysis

        response = self.client.get(
            "/incidents/INC-TEST-001/analyses/latest"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json(),
            self.analysis
        )

    @patch("main.database.get_incident_by_id")
    def test_latest_analysis_missing_incident(
        self,
        mock_incident
    ):

        mock_incident.return_value = None

        response = self.client.get(
            "/incidents/UNKNOWN/analyses/latest"
        )

        self.assertEqual(response.status_code, 404)

    @patch("main.ai_repository.get_latest_analysis")
    @patch("main.database.get_incident_by_id")
    def test_latest_analysis_not_found(
        self,
        mock_incident,
        mock_latest
    ):

        mock_incident.return_value = self.incident
        mock_latest.return_value = None

        response = self.client.get(
            "/incidents/INC-TEST-001/analyses/latest"
        )

        self.assertEqual(response.status_code, 404)

        self.assertEqual(
            response.json()["detail"],
            "No AI analysis found for this incident"
        )

    # ======================================
    # ALL AI ANALYSES
    # ======================================

    @patch("main.ai_repository.get_all_analyses")
    def test_all_analyses(self, mock_analyses):

        mock_analyses.return_value = [
            self.analysis
        ]

        response = self.client.get(
            "/analyses?limit=10"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["total_analyses"],
            1
        )

        mock_analyses.assert_called_once_with(
            limit=10
        )

    def test_invalid_analysis_limit(self):

        response = self.client.get(
            "/analyses?limit=0"
        )

        self.assertEqual(response.status_code, 422)

    @patch("main.ai_repository.get_analysis_statistics")
    def test_analysis_statistics(self, mock_stats):

        mock_stats.return_value = {
            "total_analyses": 5
        }

        response = self.client.get(
            "/analyses/stats"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["total_analyses"],
            5
        )

    @patch("main.ai_repository.get_analysis_by_id")
    def test_analysis_details(self, mock_analysis):

        mock_analysis.return_value = self.analysis

        response = self.client.get(
            "/analyses/ANA-TEST-001"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json(),
            self.analysis
        )

    @patch("main.ai_repository.get_analysis_by_id")
    def test_analysis_not_found(self, mock_analysis):

        mock_analysis.return_value = None

        response = self.client.get(
            "/analyses/UNKNOWN"
        )

        self.assertEqual(response.status_code, 404)

        self.assertEqual(
            response.json()["detail"],
            "AI analysis not found"
        )

    # ======================================
    # DATABASE STATISTICS
    # ======================================

    @patch("main.database.get_database_statistics")
    def test_database_statistics(self, mock_stats):

        mock_stats.return_value = {
            "total_incidents": 5,
            "total_metrics_records": 100
        }

        response = self.client.get(
            "/database/stats"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["total_metrics_records"],
            100
        )


class TestApplicationLifecycle(unittest.TestCase):

    @patch("main.logger")
    @patch("main.MetricsCollector")
    @patch("main.ai_repository.initialize_ai_table")
    @patch("main.database.initialize_database")
    def test_application_lifecycle(
        self,
        mock_database,
        mock_ai_table,
        mock_collector,
        mock_logger
    ):

        collector = mock_collector.return_value

        collector.start = AsyncMock()
        collector.stop = AsyncMock()

        with TestClient(main.app) as client:

            response = client.get("/health")

            self.assertEqual(
                response.status_code,
                200
            )

            mock_database.assert_called_once_with()

            mock_ai_table.assert_called_once_with()

            mock_collector.assert_called_once_with(
                interval=10
            )

            collector.start.assert_awaited_once()

            collector.stop.assert_not_awaited()

        collector.stop.assert_awaited_once()


if __name__ == "__main__":
    unittest.main(verbosity=2)