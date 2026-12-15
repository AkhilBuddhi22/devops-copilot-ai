import unittest

from datetime import datetime
from unittest.mock import patch

from trend_analyzer import (
    classify_trend,
    analyze_resource,
    analyze_historical_metrics,
    get_timestamp,
)


class TestTrendClassification(unittest.TestCase):

    def test_empty_values(self):
        self.assertEqual(
            classify_trend([]),
            "INSUFFICIENT_DATA"
        )

    def test_single_value(self):
        self.assertEqual(
            classify_trend([50]),
            "INSUFFICIENT_DATA"
        )

    def test_increasing_trend(self):
        self.assertEqual(
            classify_trend([30, 40, 50]),
            "INCREASING"
        )

    def test_decreasing_trend(self):
        self.assertEqual(
            classify_trend([80, 70, 60]),
            "DECREASING"
        )

    def test_stable_trend(self):
        self.assertEqual(
            classify_trend([50, 51, 52]),
            "STABLE"
        )

    def test_fluctuating_trend(self):
        self.assertEqual(
            classify_trend([50, 80, 50]),
            "FLUCTUATING"
        )

    def test_increasing_boundary(self):
        self.assertEqual(
            classify_trend([50, 55]),
            "INCREASING"
        )

    def test_decreasing_boundary(self):
        self.assertEqual(
            classify_trend([55, 50]),
            "DECREASING"
        )

    def test_below_trend_threshold(self):
        self.assertEqual(
            classify_trend([50, 54.9]),
            "STABLE"
        )

    def test_constant_values(self):
        self.assertEqual(
            classify_trend([60, 60, 60]),
            "STABLE"
        )


class TestResourceAnalysis(unittest.TestCase):

    def setUp(self):

        self.history = [
            {
                "cpu_usage": 50,
                "memory_usage": 60,
                "disk_usage": 70
            },
            {
                "cpu_usage": 75,
                "memory_usage": 80,
                "disk_usage": 85
            },
            {
                "cpu_usage": 95,
                "memory_usage": 95,
                "disk_usage": 98
            }
        ]

    def test_unsupported_resource(self):

        with self.assertRaises(ValueError):
            analyze_resource(self.history, "network")

    def test_empty_history(self):

        result = analyze_resource([], "cpu")

        self.assertEqual(result["sample_count"], 0)

        self.assertEqual(
            result["trend"],
            "INSUFFICIENT_DATA"
        )

    def test_sample_count(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertEqual(result["sample_count"], 3)

    def test_minimum_usage(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertEqual(result["minimum_usage"], 50)

    def test_maximum_usage(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertEqual(result["maximum_usage"], 95)

    def test_average_usage(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertAlmostEqual(
            result["average_usage"],
            73.33,
            places=2
        )

    def test_first_and_latest_values(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertEqual(
            result["first_recorded_value"], 50
        )

        self.assertEqual(
            result["latest_recorded_value"], 95
        )

    def test_usage_change(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertEqual(
            result["change_percentage_points"], 45
        )

    def test_usage_range(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertEqual(result["usage_range"], 45)

    def test_sample_classification(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertEqual(result["normal_samples"], 1)
        self.assertEqual(result["warning_samples"], 1)
        self.assertEqual(result["critical_samples"], 1)

    def test_threshold_breach_percentage(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertAlmostEqual(
            result["threshold_breach_percent"],
            66.67,
            places=2
        )

    def test_cpu_thresholds(self):

        result = analyze_resource(
            self.history, "cpu"
        )

        self.assertEqual(
            result["warning_threshold"], 70
        )

        self.assertEqual(
            result["critical_threshold"], 90
        )

    def test_memory_thresholds(self):

        result = analyze_resource(
            self.history, "memory"
        )

        self.assertEqual(
            result["warning_threshold"], 75
        )

        self.assertEqual(
            result["critical_threshold"], 90
        )

    def test_disk_thresholds(self):

        result = analyze_resource(
            self.history, "disk"
        )

        self.assertEqual(
            result["warning_threshold"], 80
        )

        self.assertEqual(
            result["critical_threshold"], 95
        )

    def test_exact_threshold_boundaries(self):

        history = [
            {"cpu_usage": 69.9},
            {"cpu_usage": 70},
            {"cpu_usage": 89.9},
            {"cpu_usage": 90}
        ]

        result = analyze_resource(history, "cpu")

        self.assertEqual(result["normal_samples"], 1)
        self.assertEqual(result["warning_samples"], 2)
        self.assertEqual(result["critical_samples"], 1)

    def test_single_resource_sample(self):

        result = analyze_resource(
            [{"cpu_usage": 50}],
            "cpu"
        )

        self.assertEqual(result["sample_count"], 1)

        self.assertEqual(
            result["trend"],
            "INSUFFICIENT_DATA"
        )


class TestHistoricalMetrics(unittest.TestCase):

    def setUp(self):

        self.history = [
            {
                "id": 2,
                "timestamp": "2026-12-15T13:10:00+05:30",
                "cpu_usage": 80,
                "memory_usage": 85,
                "disk_usage": 90
            },
            {
                "id": 1,
                "timestamp": "2026-12-15T13:00:00+05:30",
                "cpu_usage": 40,
                "memory_usage": 50,
                "disk_usage": 60
            }
        ]

    def test_invalid_zero_limit(self):

        with self.assertRaises(ValueError):
            analyze_historical_metrics(limit=0)

    def test_invalid_negative_limit(self):

        with self.assertRaises(ValueError):
            analyze_historical_metrics(limit=-1)

    def test_invalid_large_limit(self):

        with self.assertRaises(ValueError):
            analyze_historical_metrics(limit=1001)

    @patch("trend_analyzer.database.get_metrics_history")
    def test_empty_history(self, mock_history):

        mock_history.return_value = []

        result = analyze_historical_metrics()

        self.assertEqual(result["total_samples"], 0)

        self.assertEqual(
            result["status"],
            "INSUFFICIENT_DATA"
        )

        self.assertEqual(result["resources"], {})

    @patch("trend_analyzer.database.get_metrics_history")
    def test_available_history(self, mock_history):

        mock_history.return_value = self.history

        result = analyze_historical_metrics()

        self.assertEqual(result["status"], "AVAILABLE")
        self.assertEqual(result["total_samples"], 2)

    @patch("trend_analyzer.database.get_metrics_history")
    def test_chronological_sorting(self, mock_history):

        mock_history.return_value = self.history

        result = analyze_historical_metrics()

        cpu = result["resources"]["cpu"]

        self.assertEqual(
            cpu["first_recorded_value"], 40
        )

        self.assertEqual(
            cpu["latest_recorded_value"], 80
        )

    @patch("trend_analyzer.database.get_metrics_history")
    def test_observation_window(self, mock_history):

        mock_history.return_value = self.history

        result = analyze_historical_metrics()

        window = result["observation_window"]

        self.assertEqual(
            window["duration_minutes"], 10.0
        )

        self.assertEqual(
            window["start"],
            "2026-12-15T13:00:00+05:30"
        )

        self.assertEqual(
            window["end"],
            "2026-12-15T13:10:00+05:30"
        )

    @patch("trend_analyzer.database.get_metrics_history")
    def test_all_resources_present(self, mock_history):

        mock_history.return_value = self.history

        result = analyze_historical_metrics()

        self.assertEqual(
            set(result["resources"]),
            {"cpu", "memory", "disk"}
        )

    @patch("trend_analyzer.database.get_metrics_history")
    def test_single_history_record(self, mock_history):

        mock_history.return_value = self.history[:1]

        result = analyze_historical_metrics()

        self.assertEqual(result["total_samples"], 1)

        self.assertEqual(
            result["status"],
            "INSUFFICIENT_DATA"
        )

        self.assertEqual(
            result["observation_window"]["duration_minutes"],
            0
        )

    @patch("trend_analyzer.database.get_metrics_history")
    def test_custom_history_limit(self, mock_history):

        mock_history.return_value = []

        analyze_historical_metrics(limit=500)

        mock_history.assert_called_once_with(limit=500)

    @patch("trend_analyzer.database.get_metrics_history")
    def test_maximum_valid_limit(self, mock_history):

        mock_history.return_value = []

        analyze_historical_metrics(limit=1000)

        mock_history.assert_called_once_with(limit=1000)

    def test_valid_timestamp(self):

        timestamp = datetime.fromisoformat(
            get_timestamp()
        )

        self.assertIsNotNone(timestamp.tzinfo)


if __name__ == "__main__":
    unittest.main(verbosity=2)