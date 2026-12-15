import math
import unittest

from datetime import datetime
from prometheus_client import REGISTRY, CONTENT_TYPE_LATEST

from prometheus_metrics import (
    update_system_metrics,
    update_incident_metrics,
    update_application_metrics,
    record_collection_failure,
    record_http_request,
    get_prometheus_metrics,
)


class TestPrometheusMetrics(unittest.TestCase):

    def setUp(self):

        self.timestamp = "2026-12-15T13:00:00+05:30"

        self.snapshot = {
            "timestamp": self.timestamp,
            "metrics": {
                "cpu": {
                    "usage_percent": 45.5
                },
                "memory": {
                    "usage_percent": 65.2
                },
                "disk": {
                    "usage_percent": 72.8
                }
            }
        }

    def get_value(self, name, labels=None):

        value = REGISTRY.get_sample_value(
            name,
            labels or {}
        )

        return value if value is not None else 0.0

    def test_cpu_gauge(self):

        update_system_metrics(self.snapshot)

        self.assertAlmostEqual(
            self.get_value("devops_cpu_usage_percent"),
            45.5
        )

    def test_memory_gauge(self):

        update_system_metrics(self.snapshot)

        self.assertAlmostEqual(
            self.get_value("devops_memory_usage_percent"),
            65.2
        )

    def test_disk_gauge(self):

        update_system_metrics(self.snapshot)

        self.assertAlmostEqual(
            self.get_value("devops_disk_usage_percent"),
            72.8
        )

    def test_collection_timestamp(self):

        update_system_metrics(self.snapshot)

        expected = datetime.fromisoformat(
            self.timestamp
        ).timestamp()

        self.assertAlmostEqual(
            self.get_value(
                "devops_metrics_last_collection_timestamp_seconds"
            ),
            expected
        )

    def test_open_incident_count(self):

        update_incident_metrics({
            "open_incidents": 5,
            "critical_incidents": 2
        })

        self.assertEqual(
            self.get_value("devops_open_incidents"),
            5
        )

    def test_critical_incident_count(self):

        update_incident_metrics({
            "open_incidents": 5,
            "critical_incidents": 2
        })

        self.assertEqual(
            self.get_value("devops_critical_incidents"),
            2
        )

    def test_incident_count_reset(self):

        update_incident_metrics({
            "open_incidents": 5,
            "critical_incidents": 2
        })

        update_incident_metrics({
            "open_incidents": 0,
            "critical_incidents": 0
        })

        self.assertEqual(
            self.get_value("devops_open_incidents"),
            0
        )

        self.assertEqual(
            self.get_value("devops_critical_incidents"),
            0
        )

    def test_healthy_application(self):

        update_application_metrics({
            "status": "HEALTHY",
            "response_time_ms": 150,
            "timestamp": self.timestamp
        })

        self.assertEqual(
            self.get_value("devops_application_up"),
            1
        )

    def test_warning_application(self):

        update_application_metrics({
            "status": "WARNING",
            "response_time_ms": 1500,
            "timestamp": self.timestamp
        })

        self.assertEqual(
            self.get_value("devops_application_up"),
            1
        )

    def test_unavailable_application(self):

        update_application_metrics({
            "status": "CRITICAL",
            "response_time_ms": None,
            "timestamp": self.timestamp
        })

        self.assertEqual(
            self.get_value("devops_application_up"),
            0
        )

    def test_application_response_time_conversion(self):

        update_application_metrics({
            "status": "HEALTHY",
            "response_time_ms": 250,
            "timestamp": self.timestamp
        })

        self.assertAlmostEqual(
            self.get_value(
                "devops_application_response_time_seconds"
            ),
            0.25
        )

    def test_missing_application_response_time(self):

        update_application_metrics({
            "status": "CRITICAL",
            "response_time_ms": None,
            "timestamp": self.timestamp
        })

        value = self.get_value(
            "devops_application_response_time_seconds"
        )

        self.assertTrue(math.isnan(value))

    def test_application_last_check_timestamp(self):

        update_application_metrics({
            "status": "HEALTHY",
            "response_time_ms": 100,
            "timestamp": self.timestamp
        })

        expected = datetime.fromisoformat(
            self.timestamp
        ).timestamp()

        self.assertAlmostEqual(
            self.get_value(
                "devops_application_last_check_timestamp_seconds"
            ),
            expected
        )

    def test_collection_failure_counter(self):

        name = "devops_metrics_collection_failures_total"

        before = self.get_value(name)

        record_collection_failure()

        after = self.get_value(name)

        self.assertEqual(after - before, 1)

    def test_successful_http_request(self):

        labels = {
            "method": "GET",
            "endpoint": "/test/success",
            "status_code": "200"
        }

        name = "devops_http_requests_total"

        before = self.get_value(name, labels)

        record_http_request(
            "GET",
            "/test/success",
            200,
            0.1
        )

        after = self.get_value(name, labels)

        self.assertEqual(after - before, 1)

    def test_success_does_not_increment_error_counter(self):

        labels = {
            "method": "GET",
            "endpoint": "/test/no-error",
            "status_code": "200"
        }

        name = "devops_http_errors_total"

        before = self.get_value(name, labels)

        record_http_request(
            "GET",
            "/test/no-error",
            200,
            0.1
        )

        after = self.get_value(name, labels)

        self.assertEqual(after, before)

    def test_client_error_counter(self):

        labels = {
            "method": "GET",
            "endpoint": "/test/client-error",
            "status_code": "404"
        }

        name = "devops_http_errors_total"

        before = self.get_value(name, labels)

        record_http_request(
            "GET",
            "/test/client-error",
            404,
            0.05
        )

        after = self.get_value(name, labels)

        self.assertEqual(after - before, 1)

    def test_server_error_counter(self):

        labels = {
            "method": "POST",
            "endpoint": "/test/server-error",
            "status_code": "500"
        }

        name = "devops_http_errors_total"

        before = self.get_value(name, labels)

        record_http_request(
            "POST",
            "/test/server-error",
            500,
            0.2
        )

        after = self.get_value(name, labels)

        self.assertEqual(after - before, 1)

    def test_http_duration_histogram_count(self):

        labels = {
            "method": "GET",
            "endpoint": "/test/duration"
        }

        name = "devops_http_request_duration_seconds_count"

        before = self.get_value(name, labels)

        record_http_request(
            "GET",
            "/test/duration",
            200,
            0.25
        )

        after = self.get_value(name, labels)

        self.assertEqual(after - before, 1)

    def test_http_duration_histogram_sum(self):

        labels = {
            "method": "GET",
            "endpoint": "/test/duration-sum"
        }

        name = "devops_http_request_duration_seconds_sum"

        before = self.get_value(name, labels)

        record_http_request(
            "GET",
            "/test/duration-sum",
            200,
            0.75
        )

        after = self.get_value(name, labels)

        self.assertAlmostEqual(after - before, 0.75)

    def test_prometheus_exposition(self):

        update_system_metrics(self.snapshot)

        content, content_type = get_prometheus_metrics()

        self.assertIsInstance(content, bytes)

        self.assertEqual(
            content_type,
            CONTENT_TYPE_LATEST
        )

        self.assertIn(
            b"devops_cpu_usage_percent",
            content
        )

        self.assertIn(
            b"devops_memory_usage_percent",
            content
        )

        self.assertIn(
            b"devops_disk_usage_percent",
            content
        )


if __name__ == "__main__":

    unittest.main(verbosity=2)