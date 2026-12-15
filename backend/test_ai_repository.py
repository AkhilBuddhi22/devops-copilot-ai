import unittest

from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import database
import ai_repository


class TestAIRepository(unittest.TestCase):

    def setUp(self):

        self.temp_dir = TemporaryDirectory()
        self.addCleanup(self.temp_dir.cleanup)

        self.db_path = (
            Path(self.temp_dir.name) / "test.db"
        )

        self.db_patch = patch.object(
            database,
            "DB_PATH",
            self.db_path
        )

        self.db_patch.start()
        self.addCleanup(self.db_patch.stop)

        database.initialize_database()

        ai_repository.initialize_ai_table()

        self.incident = database.create_or_update_incident(
            incident_key="memory",
            title="WARNING Memory Utilization",
            severity="WARNING",
            category="SYSTEM",
            affected_resource="Memory",
            current_value=88.5,
            threshold=75.0,
            message="Test memory incident"
        )

        self.incident_id = self.incident["incident_id"]

        self.sample_analysis = {
            "incident_id": self.incident_id,
            "model": "test-model",
            "generated_at": database.get_timestamp(),
            "analysis_type": "EVIDENCE_BASED",

            "evidence_quality": {
                "evidence_coverage": "HIGH",
                "available_sources": [
                    "HISTORICAL_METRICS",
                    "LIVE_PROCESS_SNAPSHOT",
                    "INCIDENT_LOGS"
                ],
                "missing_evidence": []
            },

            "analysis": {
                "summary": "Simulated memory incident analysis.",

                "observed_facts": [
                    "Recorded memory usage was 88.5%."
                ],

                "potential_root_causes": [
                    "High application memory consumption."
                ],

                "impact_assessment": (
                    "Potential system performance degradation."
                ),

                "troubleshooting_steps": [
                    "Inspect Task Manager."
                ],

                "preventive_recommendations": [
                    "Monitor memory utilization."
                ],

                "missing_evidence": [
                    "Long-term memory usage measurements."
                ],

                "priority": "MEDIUM"
            }
        }

    # ==========================================
    # TEST TABLE INITIALIZATION
    # ==========================================

    def test_initialize_ai_table(self):

        ai_repository.initialize_ai_table()

        stats = ai_repository.get_analysis_statistics()

        self.assertEqual(
            stats["total_analyses"], 0
        )

    # ==========================================
    # TEST SAVING ANALYSIS
    # ==========================================

    def test_save_analysis(self):

        result = ai_repository.save_analysis(
            self.sample_analysis
        )

        self.assertTrue(
            result["analysis_id"].startswith("ANA-")
        )

        self.assertEqual(
            result["incident_id"],
            self.incident_id
        )

        self.assertEqual(
            result["priority"],
            "MEDIUM"
        )

    # ==========================================
    # TEST RETRIEVAL BY ID
    # ==========================================

    def test_get_analysis_by_id(self):

        saved = ai_repository.save_analysis(
            self.sample_analysis
        )

        retrieved = ai_repository.get_analysis_by_id(
            saved["analysis_id"]
        )

        self.assertEqual(saved, retrieved)

    # ==========================================
    # TEST UNKNOWN ANALYSIS
    # ==========================================

    def test_unknown_analysis(self):

        result = ai_repository.get_analysis_by_id(
            "ANA-INVALID"
        )

        self.assertIsNone(result)

    # ==========================================
    # TEST INCIDENT ANALYSIS HISTORY
    # ==========================================

    def test_incident_analysis_history(self):

        ai_repository.save_analysis(
            self.sample_analysis
        )

        ai_repository.save_analysis(
            self.sample_analysis
        )

        history = ai_repository.get_incident_analyses(
            self.incident_id
        )

        self.assertEqual(len(history), 2)

    # ==========================================
    # TEST LATEST ANALYSIS
    # ==========================================

    def test_latest_analysis(self):

        ai_repository.save_analysis(
            self.sample_analysis
        )

        latest_saved = ai_repository.save_analysis(
            self.sample_analysis
        )

        latest = ai_repository.get_latest_analysis(
            self.incident_id
        )

        self.assertEqual(
            latest["analysis_id"],
            latest_saved["analysis_id"]
        )

    # ==========================================
    # TEST EMPTY HISTORY
    # ==========================================

    def test_empty_history(self):

        history = ai_repository.get_incident_analyses(
            self.incident_id
        )

        self.assertEqual(history, [])

        self.assertIsNone(
            ai_repository.get_latest_analysis(
                self.incident_id
            )
        )

    # ==========================================
    # TEST ALL ANALYSES
    # ==========================================

    def test_get_all_analyses(self):

        ai_repository.save_analysis(
            self.sample_analysis
        )

        ai_repository.save_analysis(
            self.sample_analysis
        )

        results = ai_repository.get_all_analyses()

        self.assertEqual(len(results), 2)

    # ==========================================
    # TEST ANALYSIS LIMIT
    # ==========================================

    def test_analysis_limit(self):

        for _ in range(3):

            ai_repository.save_analysis(
                self.sample_analysis
            )

        results = ai_repository.get_all_analyses(
            limit=2
        )

        self.assertEqual(len(results), 2)

    # ==========================================
    # TEST INVALID LIMIT
    # ==========================================

    def test_invalid_limit(self):

        with self.assertRaises(ValueError):

            ai_repository.get_all_analyses(
                limit=0
            )

        with self.assertRaises(ValueError):

            ai_repository.get_incident_analyses(
                self.incident_id,
                limit=101
            )

    # ==========================================
    # TEST INVALID INCIDENT
    # ==========================================

    def test_invalid_incident(self):

        invalid_analysis = {
            **self.sample_analysis,
            "incident_id": "INC-INVALID"
        }

        with self.assertRaises(ValueError):

            ai_repository.save_analysis(
                invalid_analysis
            )

    # ==========================================
    # TEST MISSING INCIDENT ID
    # ==========================================

    def test_missing_incident_id(self):

        invalid_analysis = {
            **self.sample_analysis
        }

        invalid_analysis.pop("incident_id")

        with self.assertRaises(ValueError):

            ai_repository.save_analysis(
                invalid_analysis
            )

    # ==========================================
    # TEST JSON SERIALIZATION
    # ==========================================

    def test_json_serialization(self):

        result = ai_repository.save_analysis(
            self.sample_analysis
        )

        self.assertEqual(
            result["analysis"],
            self.sample_analysis["analysis"]
        )

        self.assertEqual(
            result["evidence_quality"],
            self.sample_analysis["evidence_quality"]
        )

    # ==========================================
    # TEST STATISTICS
    # ==========================================

    def test_analysis_statistics(self):

        ai_repository.save_analysis(
            self.sample_analysis
        )

        ai_repository.save_analysis(
            self.sample_analysis
        )

        stats = ai_repository.get_analysis_statistics()

        self.assertEqual(
            stats["total_analyses"], 2
        )

        self.assertEqual(
            stats["analyzed_incidents"], 1
        )

        self.assertEqual(
            stats["medium_priority"], 2
        )

    # ==========================================
    # TEST DATABASE PERSISTENCE
    # ==========================================

    def test_database_persistence(self):

        saved = ai_repository.save_analysis(
            self.sample_analysis
        )

        database.initialize_database()

        ai_repository.initialize_ai_table()

        retrieved = ai_repository.get_analysis_by_id(
            saved["analysis_id"]
        )

        self.assertEqual(saved, retrieved)


if __name__ == "__main__":

    unittest.main(verbosity=2)