import unittest

from datetime import datetime
from types import SimpleNamespace
from unittest.mock import patch
from contextlib import redirect_stdout
from io import StringIO

from monitor import (
    get_status,
    collect_metrics,
    monitor_system,
)


class TestResourceStatus(unittest.TestCase):

    def test_normal_status(self):
        self.assertEqual(
            get_status(40, 70, 90),
            "NORMAL"
        )

    def test_warning_status(self):
        self.assertEqual(
            get_status(80, 70, 90),
            "WARNING"
        )

    def test_critical_status(self):
        self.assertEqual(
            get_status(95, 70, 90),
            "CRITICAL"
        )

    def test_warning_boundary(self):
        self.assertEqual(
            get_status(70, 70, 90),
            "WARNING"
        )

    def test_critical_boundary(self):
        self.assertEqual(
            get_status(90, 70, 90),
            "CRITICAL"
        )

    def test_below_warning_boundary(self):
        self.assertEqual(
            get_status(69.9, 70, 90),
            "NORMAL"
        )

    def test_below_critical_boundary(self):
        self.assertEqual(
            get_status(89.9, 70, 90),
            "WARNING"
        )

    def test_zero_usage(self):
        self.assertEqual(
            get_status(0, 70, 90),
            "NORMAL"
        )

    def test_full_usage(self):
        self.assertEqual(
            get_status(100, 70, 90),
            "CRITICAL"
        )


class TestSystemMetrics(unittest.TestCase):

    def collect_mock_metrics(self, cpu, memory, disk):

        with (
            patch(
                "monitor.psutil.cpu_percent",
                return_value=cpu
            ) as mock_cpu,

            patch(
                "monitor.psutil.virtual_memory",
                return_value=SimpleNamespace(
                    percent=memory
                )
            ),

            patch(
                "monitor.psutil.disk_usage",
                return_value=SimpleNamespace(
                    percent=disk
                )
            ),

            patch(
                "monitor.platform.system",
                return_value="TestOS"
            )
        ):

            result = collect_metrics()

            mock_cpu.assert_called_once_with(
                interval=1
            )

            return result

    def test_healthy_system(self):

        result = self.collect_mock_metrics(
            30, 40, 50
        )

        self.assertEqual(
            result["status"],
            "HEALTHY"
        )

    def test_cpu_warning(self):

        result = self.collect_mock_metrics(
            75, 40, 50
        )

        self.assertEqual(
            result["metrics"]["cpu"]["status"],
            "WARNING"
        )

        self.assertEqual(
            result["status"],
            "WARNING"
        )

    def test_memory_warning(self):

        result = self.collect_mock_metrics(
            30, 80, 50
        )

        self.assertEqual(
            result["metrics"]["memory"]["status"],
            "WARNING"
        )

    def test_disk_warning(self):

        result = self.collect_mock_metrics(
            30, 40, 85
        )

        self.assertEqual(
            result["metrics"]["disk"]["status"],
            "WARNING"
        )

    def test_cpu_critical(self):

        result = self.collect_mock_metrics(
            95, 40, 50
        )

        self.assertEqual(
            result["metrics"]["cpu"]["status"],
            "CRITICAL"
        )

        self.assertEqual(
            result["status"],
            "CRITICAL"
        )

    def test_memory_critical(self):

        result = self.collect_mock_metrics(
            30, 95, 50
        )

        self.assertEqual(
            result["metrics"]["memory"]["status"],
            "CRITICAL"
        )

        self.assertEqual(
            result["status"],
            "CRITICAL"
        )

    def test_disk_critical(self):

        result = self.collect_mock_metrics(
            30, 40, 96
        )

        self.assertEqual(
            result["metrics"]["disk"]["status"],
            "CRITICAL"
        )

        self.assertEqual(
            result["status"],
            "CRITICAL"
        )

    def test_critical_overrides_warning(self):

        result = self.collect_mock_metrics(
            75, 95, 85
        )

        self.assertEqual(
            result["status"],
            "CRITICAL"
        )

    def test_metrics_values(self):

        result = self.collect_mock_metrics(
            35.5, 62.5, 71.2
        )

        metrics = result["metrics"]

        self.assertEqual(
            metrics["cpu"]["usage_percent"],
            35.5
        )

        self.assertEqual(
            metrics["memory"]["usage_percent"],
            62.5
        )

        self.assertEqual(
            metrics["disk"]["usage_percent"],
            71.2
        )

    def test_environment_information(self):

        result = self.collect_mock_metrics(
            30, 40, 50
        )

        environment = result["environment"]

        self.assertIn(
            "app_env",
            environment
        )

        self.assertIn(
            "monitoring_scope",
            environment
        )

        self.assertEqual(
            environment["operating_system"],
            "TestOS"
        )

    def test_valid_timestamp(self):

        result = self.collect_mock_metrics(
            30, 40, 50
        )

        timestamp = datetime.fromisoformat(
            result["timestamp"]
        )

        self.assertIsNotNone(
            timestamp.tzinfo
        )

    def test_snapshot_structure(self):

        result = self.collect_mock_metrics(
            30, 40, 50
        )

        self.assertEqual(
            set(result),
            {
                "timestamp",
                "status",
                "environment",
                "metrics"
            }
        )

        self.assertEqual(
            set(result["metrics"]),
            {"cpu", "memory", "disk"}
        )

    def test_console_monitor_output(self):

        snapshot = self.collect_mock_metrics(
            30, 40, 50
        )

        output = StringIO()

        with patch(
            "monitor.collect_metrics",
            return_value=snapshot
        ):

            with redirect_stdout(output):

                monitor_system()

        text = output.getvalue()

        self.assertIn(
            "DEVOPS COPILOT AI - SYSTEM MONITOR",
            text
        )

        self.assertIn("CPU Usage", text)
        self.assertIn("RAM Usage", text)
        self.assertIn("Disk Usage", text)
        self.assertIn("HEALTHY", text)


if __name__ == "__main__":
    unittest.main(verbosity=2)