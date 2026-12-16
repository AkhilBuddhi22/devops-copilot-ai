import json
import os
import unittest

from unittest.mock import MagicMock, patch

import ai_engine

from ai_engine import (
    AIEngineError,
    AIConfigurationError,
    AIServiceError,
    AIResponseError,
    IncidentAnalysis
)


class MockAPIError(Exception):

    def __init__(self, code):

        self.code = code

        super().__init__(
            f"Simulated API error: {code}"
        )


class TestAIEngine(unittest.TestCase):

    def setUp(self):

        self.incident = {
            "incident_id": "INC-TEST-001",
            "incident_key": "memory",
            "title": "WARNING Memory Utilization",
            "severity": "WARNING",
            "category": "SYSTEM",
            "status": "OPEN",
            "affected_resource": "Memory",
            "current_value": 88.5,
            "threshold": 75.0,
            "message": "High memory utilization",
            "occurrences": 3,
            "created_at": "2026-12-14T13:20:30+05:30",
            "updated_at": "2026-12-14T13:22:24+05:30"
        }

        self.valid_analysis = {
            "summary": "High memory utilization detected.",
            "observed_facts": [
                "Memory utilization is 88.5%."
            ],
            "potential_root_causes": [
                "Memory-intensive applications."
            ],
            "impact_assessment":
                "Possible performance degradation.",
            "troubleshooting_steps": [
                "Inspect Windows Task Manager."
            ],
            "preventive_recommendations": [
                "Establish memory usage baselines."
            ],
            "missing_evidence": [
                "Process-level memory consumption."
            ],
            "priority": "MEDIUM"
        }

        self.mock_response = MagicMock()

        self.mock_response.text = json.dumps(
            self.valid_analysis
        )

        self.mock_client = MagicMock()

        self.mock_client.models.generate_content.return_value = (
            self.mock_response
        )

        # Isolate AI engine tests from live monitoring and SQLite.
        self.mock_evidence = {
            "incident_id": self.incident["incident_id"],
            "evidence_quality": {
                "coverage": "LOW"
            }
        }

        self.evidence_patch = patch(
            "ai_engine.collect_incident_evidence",
            return_value=self.mock_evidence
        )

        self.mock_evidence_collector = self.evidence_patch.start()

        self.addCleanup(
            self.evidence_patch.stop
        )

        # Prevent real Gemini API calls
        self.client_patch = patch(
            "ai_engine.genai.Client",
            return_value=self.mock_client
        )

        self.client_patch.start()

        self.addCleanup(
            self.client_patch.stop
        )

        # Prevent test messages entering operational logs
        self.logger_patch = patch(
            "ai_engine.logger"
        )

        self.logger_patch.start()

        self.addCleanup(
            self.logger_patch.stop
        )

    # ======================================
    # CONFIGURATION TESTS
    # ======================================

    def test_missing_api_key(self):

        with patch.dict(os.environ, {}, clear=True):

            with self.assertRaises(AIConfigurationError):

                ai_engine.get_ai_client()

    def test_placeholder_api_key(self):

        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "your_api_key_here"},
            clear=True
        ):

            with self.assertRaises(AIConfigurationError):

                ai_engine.get_ai_client()

    def test_default_model(self):

        with patch.dict(os.environ, {}, clear=True):

            self.assertEqual(
                ai_engine.get_model_name(),
                ai_engine.DEFAULT_MODEL
            )

    def test_custom_model(self):

        with patch.dict(
            os.environ,
            {"GEMINI_MODEL": "test-model"}
        ):

            self.assertEqual(
                ai_engine.get_model_name(),
                "test-model"
            )

    # ======================================
    # SYSTEM CONTEXT AND PROMPT TESTS
    # ======================================

    def test_system_context(self):

        context = ai_engine.get_system_context()

        self.assertIn(
            "operating_system",
            context
        )

        self.assertIn(
            "os_release",
            context
        )

        self.assertIn(
            "architecture",
            context
        )

        self.assertIn(
            "python_version",
            context
        )

    def test_prompt_contains_incident_evidence(self):

        prompt = ai_engine.build_incident_prompt(
            self.incident
        )

        self.assertIn("INC-TEST-001", prompt)

        self.assertIn("88.5", prompt)

        self.assertIn("75.0", prompt)

        self.assertIn("WARNING", prompt)

        self.assertIn("Memory", prompt)

    # ======================================
    # RESPONSE VALIDATION TESTS
    # ======================================

    def test_valid_json_response(self):

        result = ai_engine.validate_ai_response(
            json.dumps(self.valid_analysis)
        )

        self.assertIsInstance(
            result,
            IncidentAnalysis
        )

        self.assertEqual(
            result.priority,
            "MEDIUM"
        )

    def test_empty_response(self):

        with self.assertRaises(AIResponseError):

            ai_engine.validate_ai_response("")

    def test_invalid_json_response(self):

        with self.assertRaises(AIResponseError):

            ai_engine.validate_ai_response(
                "This is not JSON"
            )

    def test_missing_required_field(self):

        invalid_analysis = self.valid_analysis.copy()

        del invalid_analysis["summary"]

        with self.assertRaises(AIResponseError):

            ai_engine.validate_ai_response(
                json.dumps(invalid_analysis)
            )

    def test_invalid_priority(self):

        invalid_analysis = self.valid_analysis.copy()

        invalid_analysis["priority"] = "UNKNOWN"

        with self.assertRaises(AIResponseError):

            ai_engine.validate_ai_response(
                json.dumps(invalid_analysis)
            )

    # ======================================
    # GENERATION AND RETRY TESTS
    # ======================================

    def test_successful_generation(self):

        result = ai_engine.generate_with_retry(
            self.mock_client,
            "test-model",
            "Test prompt"
        )

        self.assertEqual(
            result,
            self.mock_response
        )

        self.mock_client.models.generate_content.assert_called_once()

    @patch("ai_engine.time.sleep")
    def test_retry_after_503(self, mock_sleep):

        self.mock_client.models.generate_content.side_effect = [
            MockAPIError(503),
            self.mock_response
        ]

        result = ai_engine.generate_with_retry(
            self.mock_client,
            "test-model",
            "Test prompt"
        )

        self.assertEqual(
            result,
            self.mock_response
        )

        self.assertEqual(
            self.mock_client.models.generate_content.call_count,
            2
        )

        mock_sleep.assert_called_once_with(1)

    @patch("ai_engine.time.sleep")
    def test_retry_after_429(self, mock_sleep):

        self.mock_client.models.generate_content.side_effect = [
            MockAPIError(429),
            self.mock_response
        ]

        result = ai_engine.generate_with_retry(
            self.mock_client,
            "test-model",
            "Test prompt"
        )

        self.assertEqual(
            result,
            self.mock_response
        )

        self.assertEqual(
            self.mock_client.models.generate_content.call_count,
            2
        )

        mock_sleep.assert_called_once_with(1)

    @patch("ai_engine.time.sleep")
    def test_no_retry_after_404(self, mock_sleep):

        self.mock_client.models.generate_content.side_effect = (
            MockAPIError(404)
        )

        with self.assertRaises(AIServiceError):

            ai_engine.generate_with_retry(
                self.mock_client,
                "test-model",
                "Test prompt"
            )

        self.mock_client.models.generate_content.assert_called_once()

        mock_sleep.assert_not_called()

    @patch("ai_engine.time.sleep")
    def test_retry_exhaustion(self, mock_sleep):

        self.mock_client.models.generate_content.side_effect = (
            MockAPIError(503)
        )

        with self.assertRaises(AIServiceError):

            ai_engine.generate_with_retry(
                self.mock_client,
                "test-model",
                "Test prompt"
            )

        self.assertEqual(
            self.mock_client.models.generate_content.call_count,
            ai_engine.MAX_ATTEMPTS
        )

        self.assertEqual(
            mock_sleep.call_count,
            ai_engine.MAX_ATTEMPTS - 1
        )

    # ======================================
    # COMPLETE ANALYSIS TESTS
    # ======================================

    def test_complete_incident_analysis(self):

        with patch.dict(
            os.environ,
            {
                "GEMINI_API_KEY": "fake-test-key",
                "GEMINI_MODEL": "test-model"
            }
        ):

            result = ai_engine.analyze_incident(
                self.incident
            )

        self.assertEqual(
            result["incident_id"],
            "INC-TEST-001"
        )

        self.assertEqual(
            result["model"],
            "test-model"
        )

        self.assertIn(
            "generated_at",
            result
        )

        self.assertEqual(
            result["analysis"]["priority"],
            "MEDIUM"
        )

    def test_missing_incident_id(self):

        invalid_incident = self.incident.copy()

        del invalid_incident["incident_id"]

        with self.assertRaises(AIEngineError):

            ai_engine.analyze_incident(
                invalid_incident
            )

    def test_client_cleanup_after_success(self):

        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "fake-test-key"}
        ):

            ai_engine.analyze_incident(
                self.incident
            )

        self.mock_client.close.assert_called_once()

    def test_client_cleanup_after_invalid_response(self):

        self.mock_response.text = "Invalid JSON"

        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "fake-test-key"}
        ):

            with self.assertRaises(AIResponseError):

                ai_engine.analyze_incident(
                    self.incident
                )

        self.mock_client.close.assert_called_once()


if __name__ == "__main__":

    unittest.main(verbosity=2)