import asyncio
import unittest

from unittest.mock import patch

from metrics_collector import (
    MetricsCollector,
    collect_and_save_metrics,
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

    @patch("metrics_collector.save_metrics")
    @patch("metrics_collector.collect_metrics")
    def test_collect_and_save_metrics(
        self,
        mock_collect,
        mock_save
    ):

        snapshot = {
            "timestamp": "2026-12-15T13:00:00+05:30",
            "overall_status": "HEALTHY",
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

        mock_collect.assert_called_once()

        mock_save.assert_called_once_with(snapshot)


class TestMetricsCollectorLifecycle(
    unittest.IsolatedAsyncioTestCase
):

    async def asyncSetUp(self):

        self.collector = MetricsCollector(
            interval=0.05
        )

    async def asyncTearDown(self):

        await self.collector.stop()

    @patch(
        "metrics_collector.collect_and_save_metrics"
    )
    async def test_start_collector(self, mock_collect):

        await self.collector.start()

        self.assertTrue(
            self.collector.is_running
        )

    @patch(
        "metrics_collector.collect_and_save_metrics"
    )
    async def test_stop_collector(self, mock_collect):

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

    @patch(
        "metrics_collector.collect_and_save_metrics"
    )
    async def test_duplicate_start(self, mock_collect):

        await self.collector.start()

        original_task = self.collector._task

        await self.collector.start()

        self.assertIs(
            self.collector._task,
            original_task
        )

    @patch(
        "metrics_collector.collect_and_save_metrics"
    )
    async def test_repeated_collection(
        self,
        mock_collect
    ):

        await self.collector.start()

        async def wait_for_collections():

            while mock_collect.call_count < 3:

                await asyncio.sleep(0.01)

        await asyncio.wait_for(
            wait_for_collections(),
            timeout=3
        )

        self.assertGreaterEqual(
            mock_collect.call_count,
            3
        )

    @patch("metrics_collector.logger")
    @patch(
        "metrics_collector.collect_and_save_metrics"
    )
    async def test_recovery_after_error(
        self,
        mock_collect,
        mock_logger
    ):

        mock_collect.side_effect = [
            RuntimeError("Simulated collection failure"),
            101,
            102
        ]

        await self.collector.start()

        async def wait_for_recovery():

            while mock_collect.call_count < 2:

                await asyncio.sleep(0.01)

        await asyncio.wait_for(
            wait_for_recovery(),
            timeout=3
        )

        await self.collector.stop()

        self.assertGreaterEqual(
            mock_collect.call_count,
            2
        )

        mock_logger.exception.assert_called()


if __name__ == "__main__":

    unittest.main(verbosity=2)