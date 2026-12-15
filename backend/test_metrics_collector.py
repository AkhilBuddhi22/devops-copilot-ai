import asyncio
import unittest

from unittest.mock import patch

from metrics_collector import (
    MetricsCollector,
    collect_and_save_metrics,
    refresh_incident_metrics,
    DEFAULT_COLLECTION_INTERVAL
)


class TestMetricsCollection(unittest.TestCase):

    def test_default_interval(self):

        self.assertEqual(
            DEFAULT_COLLECTION_INTERVAL,
            10
        )

    def test_invalid_zero_interval(self):

        with self.assertRaises(ValueError):
            MetricsCollector(interval=0)

    def test_invalid_negative_interval(self):

        with self.assertRaises(ValueError):
            MetricsCollector(interval=-5)

    def test_initial_running_status(self):

        collector = MetricsCollector()

        self.assertFalse(collector.is_running)

    @patch("metrics_collector.update_system_metrics")
    @patch("metrics_collector.save_metrics")
    @patch("metrics_collector.collect_metrics")
    def test_collect_and_save_metrics(
        self,
        mock_collect,
        mock_save,
        mock_update
    ):

        snapshot = {
            "timestamp": "2026-12-15T13:00:00+05:30",
            "status": "HEALTHY",
            "metrics": {
                "cpu": {
                    "usage_percent": 35.0,
                    "status": "NORMAL"
                },
                "memory": {
                    "usage_percent": 60.0,
                    "status": "NORMAL"
                },
                "disk": {
                    "usage_percent": 50.0,
                    "status": "NORMAL"
                }
            }
        }

        mock_collect.return_value = snapshot
        mock_save.return_value = 101

        result = collect_and_save_metrics()

        self.assertEqual(result, 101)

        mock_collect.assert_called_once_with()

        mock_save.assert_called_once_with(snapshot)

        mock_update.assert_called_once_with(snapshot)

    @patch("metrics_collector.update_incident_metrics")
    @patch("metrics_collector.get_incident_summary")
    def test_refresh_incident_metrics(
        self,
        mock_summary,
        mock_update
    ):

        summary = {
            "total_incidents": 3,
            "open_incidents": 2,
            "resolved_incidents": 1,
            "critical_incidents": 1,
            "warning_incidents": 1
        }

        mock_summary.return_value = summary

        refresh_incident_metrics()

        mock_summary.assert_called_once_with()

        mock_update.assert_called_once_with(summary)


class TestMetricsCollectorLifecycle(
    unittest.IsolatedAsyncioTestCase
):

    async def asyncSetUp(self):

        self.collect_patcher = patch(
            "metrics_collector.collect_and_save_metrics",
            return_value=101
        )

        self.mock_collect = self.collect_patcher.start()

        self.addCleanup(self.collect_patcher.stop)

        self.refresh_patcher = patch(
            "metrics_collector.refresh_incident_metrics"
        )

        self.mock_refresh = self.refresh_patcher.start()

        self.addCleanup(self.refresh_patcher.stop)

        self.logger_patcher = patch(
            "metrics_collector.logger"
        )

        self.mock_logger = self.logger_patcher.start()

        self.addCleanup(self.logger_patcher.stop)

        self.failure_patcher = patch(
            "metrics_collector.record_collection_failure"
        )

        self.mock_failure = self.failure_patcher.start()

        self.addCleanup(self.failure_patcher.stop)

        self.collector = MetricsCollector(
            interval=0.05
        )

    async def asyncTearDown(self):

        await self.collector.stop()

    async def wait_for_calls(self, mock_function, count):

        async def wait():

            while mock_function.call_count < count:

                await asyncio.sleep(0.01)

        await asyncio.wait_for(
            wait(),
            timeout=3
        )

    async def test_start_collector(self):

        await self.collector.start()

        self.assertTrue(
            self.collector.is_running
        )

    async def test_stop_collector(self):

        await self.collector.start()

        await self.collector.stop()

        self.assertFalse(
            self.collector.is_running
        )

    async def test_stop_before_start(self):

        await self.collector.stop()

        self.assertFalse(
            self.collector.is_running
        )

    async def test_duplicate_start(self):

        await self.collector.start()

        original_task = self.collector._task

        await self.collector.start()

        self.assertIs(
            self.collector._task,
            original_task
        )

    async def test_repeated_collection(self):

        await self.collector.start()

        await self.wait_for_calls(
            self.mock_collect,
            3
        )

        self.assertGreaterEqual(
            self.mock_collect.call_count,
            3
        )

    async def test_recovery_after_error(self):

        self.mock_collect.side_effect = [
            RuntimeError("Simulated collection failure"),
            101,
            102
        ]

        await self.collector.start()

        await self.wait_for_calls(
            self.mock_collect,
            2
        )

        await self.collector.stop()

        self.assertGreaterEqual(
            self.mock_collect.call_count,
            2
        )

        self.mock_logger.exception.assert_called()

        self.mock_failure.assert_called()

    async def test_incident_metrics_refresh(self):

        await self.collector.start()

        await self.wait_for_calls(
            self.mock_refresh,
            2
        )

        self.assertGreaterEqual(
            self.mock_refresh.call_count,
            2
        )

    async def test_recovery_after_refresh_error(self):

        self.mock_refresh.side_effect = [
            RuntimeError("Simulated refresh failure"),
            None,
            None
        ]

        await self.collector.start()

        await self.wait_for_calls(
            self.mock_refresh,
            2
        )

        await self.collector.stop()

        self.assertGreaterEqual(
            self.mock_refresh.call_count,
            2
        )

        self.mock_logger.exception.assert_called_with(
            "Prometheus incident metrics refresh failed"
        )

        self.mock_failure.assert_not_called()


if __name__ == "__main__":

    unittest.main(verbosity=2)