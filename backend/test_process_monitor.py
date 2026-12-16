import unittest

from datetime import datetime
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import psutil
import process_monitor as pm


class TestProcessMonitor(unittest.TestCase):

    def make_process(
        self,
        pid=100,
        name="test-process",
        cpu=25.0,
        memory_percent=10.0,
        memory_mb=256
    ):
        process = MagicMock()

        process.pid = pid
        process.name.return_value = name
        process.cpu_percent.side_effect = [0.0, cpu]
        process.memory_percent.return_value = memory_percent

        process.memory_info.return_value = SimpleNamespace(
            rss=memory_mb * pm.BYTES_PER_MB
        )

        return process

    def make_record(self, pid, cpu, memory):
        return {
            "pid": pid,
            "name": f"process-{pid}",
            "cpu_percent": cpu,
            "memory_percent": 10.0,
            "memory_mb": memory
        }

    def test_timestamp_is_timezone_aware(self):
        timestamp = datetime.fromisoformat(
            pm.get_timestamp()
        )

        self.assertIsNotNone(timestamp.utcoffset())

    @patch("process_monitor.psutil.swap_memory")
    @patch("process_monitor.psutil.virtual_memory")
    def test_memory_information(self, mock_memory, mock_swap):
        mock_memory.return_value = SimpleNamespace(
            total=8 * pm.BYTES_PER_GB,
            available=2 * pm.BYTES_PER_GB,
            used=6 * pm.BYTES_PER_GB,
            percent=75.0
        )

        mock_swap.return_value = SimpleNamespace(
            total=4 * pm.BYTES_PER_GB,
            used=1 * pm.BYTES_PER_GB,
            percent=25.0
        )

        result = pm.get_memory_information()

        self.assertEqual(result["total_memory_gb"], 8.0)
        self.assertEqual(result["available_memory_gb"], 2.0)
        self.assertEqual(result["used_memory_gb"], 6.0)
        self.assertEqual(result["memory_usage_percent"], 75.0)
        self.assertEqual(result["swap_total_gb"], 4.0)
        self.assertEqual(result["swap_used_gb"], 1.0)
        self.assertEqual(result["swap_usage_percent"], 25.0)

    def test_invalid_sampling_interval(self):
        for interval in (0, -1):
            with self.subTest(interval=interval):
                with self.assertRaises(ValueError):
                    pm.collect_processes(
                        sample_interval=interval
                    )

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_empty_process_collection(
        self, mock_iter, mock_sleep
    ):
        mock_iter.return_value = []

        result = pm.collect_processes()

        self.assertEqual(result, [])
        mock_sleep.assert_called_once_with(1.0)

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_successful_process_collection(
        self, mock_iter, mock_sleep
    ):
        process = self.make_process(
            pid=123,
            name="sample-app",
            cpu=35.678,
            memory_percent=12.345,
            memory_mb=512
        )

        mock_iter.return_value = [process]

        result = pm.collect_processes(
            sample_interval=0.5
        )

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["pid"], 123)
        self.assertEqual(result[0]["name"], "sample-app")
        self.assertEqual(result[0]["cpu_percent"], 35.68)
        self.assertEqual(result[0]["memory_percent"], 12.35)
        self.assertEqual(result[0]["memory_mb"], 512.0)

        self.assertEqual(
            process.cpu_percent.call_count, 2
        )

        mock_sleep.assert_called_once_with(0.5)

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_idle_process_is_excluded(
        self, mock_iter, mock_sleep
    ):
        idle = self.make_process(pid=0)
        normal = self.make_process(pid=100)

        mock_iter.return_value = [idle, normal]

        result = pm.collect_processes()

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["pid"], 100)

        idle.cpu_percent.assert_not_called()

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_duplicate_process_is_excluded(
        self, mock_iter, mock_sleep
    ):
        first = self.make_process(pid=100)
        duplicate = self.make_process(pid=100)

        mock_iter.return_value = [first, duplicate]

        result = pm.collect_processes()

        self.assertEqual(len(result), 1)

        duplicate.cpu_percent.assert_not_called()

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_access_denied_during_baseline(
        self, mock_iter, mock_sleep
    ):
        blocked = self.make_process(pid=100)

        blocked.cpu_percent.side_effect = (
            psutil.AccessDenied(pid=100)
        )

        normal = self.make_process(pid=200)

        mock_iter.return_value = [blocked, normal]

        result = pm.collect_processes()

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["pid"], 200)

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_process_disappears_during_baseline(
        self, mock_iter, mock_sleep
    ):
        process = self.make_process(pid=100)

        process.cpu_percent.side_effect = (
            psutil.NoSuchProcess(pid=100)
        )

        mock_iter.return_value = [process]

        self.assertEqual(pm.collect_processes(), [])

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_process_disappears_during_sampling(
        self, mock_iter, mock_sleep
    ):
        process = self.make_process(pid=100)

        process.cpu_percent.side_effect = [
            0.0,
            psutil.NoSuchProcess(pid=100)
        ]

        mock_iter.return_value = [process]

        self.assertEqual(pm.collect_processes(), [])

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_access_denied_during_sampling(
        self, mock_iter, mock_sleep
    ):
        process = self.make_process(pid=100)

        process.memory_info.side_effect = (
            psutil.AccessDenied(pid=100)
        )

        mock_iter.return_value = [process]

        self.assertEqual(pm.collect_processes(), [])

    @patch("process_monitor.time.sleep")
    @patch("process_monitor.psutil.process_iter")
    def test_zombie_process_is_skipped(
        self, mock_iter, mock_sleep
    ):
        process = self.make_process(pid=100)

        process.cpu_percent.side_effect = (
            psutil.ZombieProcess(pid=100)
        )

        mock_iter.return_value = [process]

        self.assertEqual(pm.collect_processes(), [])

    def test_top_cpu_processes(self):
        processes = [
            self.make_record(1, 10, 500),
            self.make_record(2, 90, 100),
            self.make_record(3, 50, 300)
        ]

        result = pm.get_top_processes(
            processes, resource="cpu", limit=2
        )

        self.assertEqual(
            [process["pid"] for process in result],
            [2, 3]
        )

    def test_top_memory_processes(self):
        processes = [
            self.make_record(1, 90, 100),
            self.make_record(2, 10, 900),
            self.make_record(3, 50, 500)
        ]

        result = pm.get_top_processes(
            processes, resource="memory", limit=2
        )

        self.assertEqual(
            [process["pid"] for process in result],
            [2, 3]
        )

    def test_invalid_resource(self):
        with self.assertRaises(ValueError):
            pm.get_top_processes(
                [], resource="disk"
            )

    def test_invalid_process_limit(self):
        for limit in (0, -1, 51):
            with self.subTest(limit=limit):
                with self.assertRaises(ValueError):
                    pm.get_top_processes(
                        [], resource="cpu", limit=limit
                    )

    def test_top_processes_excludes_duplicates(self):
        processes = [
            self.make_record(1, 20, 100),
            self.make_record(1, 80, 200),
            self.make_record(2, 50, 300)
        ]

        result = pm.get_top_processes(
            processes, resource="cpu"
        )

        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]["pid"], 1)
        self.assertEqual(result[0]["cpu_percent"], 80)

    def test_top_processes_excludes_idle_process(self):
        processes = [
            self.make_record(0, 99, 0),
            self.make_record(1, 20, 100)
        ]

        result = pm.get_top_processes(
            processes, resource="cpu"
        )

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["pid"], 1)

    def test_empty_top_processes(self):
        self.assertEqual(
            pm.get_top_processes([], resource="cpu"),
            []
        )

    def test_invalid_snapshot_limit(self):
        for limit in (0, 51):
            with self.subTest(limit=limit):
                with self.assertRaises(ValueError):
                    pm.collect_process_snapshot(limit=limit)

    @patch("process_monitor.get_memory_information")
    @patch("process_monitor.psutil.cpu_count")
    @patch("process_monitor.psutil.pids")
    @patch("process_monitor.collect_processes")
    def test_complete_process_snapshot(
        self,
        mock_collect,
        mock_pids,
        mock_cpu_count,
        mock_memory
    ):
        mock_collect.return_value = [
            self.make_record(1, 90, 100),
            self.make_record(2, 20, 900),
            self.make_record(3, 50, 500)
        ]

        mock_pids.return_value = [1, 2, 3, 4, 5]

        mock_cpu_count.side_effect = (
            lambda logical=True: 4 if logical else 2
        )

        mock_memory.return_value = {
            "memory_usage_percent": 75.0
        }

        result = pm.collect_process_snapshot(limit=2)

        self.assertEqual(
            result["total_system_processes"], 5
        )

        self.assertEqual(
            result["accessible_processes"], 3
        )

        self.assertEqual(result["logical_cpu_count"], 4)
        self.assertEqual(result["physical_cpu_count"], 2)

        self.assertEqual(
            result["memory_information"],
            {"memory_usage_percent": 75.0}
        )

        self.assertEqual(
            [p["pid"] for p in result["top_cpu_processes"]],
            [1, 3]
        )

        self.assertEqual(
            [p["pid"] for p in result["top_memory_processes"]],
            [2, 3]
        )

        self.assertIn("timestamp", result)

        mock_collect.assert_called_once_with()


if __name__ == "__main__":
    unittest.main()
