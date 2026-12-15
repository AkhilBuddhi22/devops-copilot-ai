import unittest
import requests

from datetime import datetime
from unittest.mock import patch, Mock

from application_monitor import (
    check_application,
    APP_URL,
    APP_NAME,
    TIMEOUT,
)


class TestApplicationMonitor(unittest.TestCase):

    def simulate_response(self, status_code, duration):

        response = Mock()
        response.status_code = status_code

        with (
            patch(
                "application_monitor.requests.get",
                return_value=response
            ) as mock_get,

            patch(
                "application_monitor.time.perf_counter",
                side_effect=[0.0, duration]
            ),

            patch(
                "application_monitor.update_application_metrics"
            ) as mock_metrics,

            patch("application_monitor.logger")
        ):

            result = check_application()

            mock_get.assert_called_once_with(
                APP_URL,
                timeout=TIMEOUT
            )

            mock_metrics.assert_called_once_with(result)

            return result

    def simulate_exception(self, exception):

        with (
            patch(
                "application_monitor.requests.get",
                side_effect=exception
            ),

            patch(
                "application_monitor.update_application_metrics"
            ) as mock_metrics,

            patch("application_monitor.logger")
        ):

            result = check_application()

            mock_metrics.assert_called_once_with(result)

            return result

    def test_healthy_application(self):

        result = self.simulate_response(200, 0.1)

        self.assertEqual(result["status"], "HEALTHY")
        self.assertEqual(result["status_code"], 200)

    def test_slow_application(self):

        result = self.simulate_response(200, 0.8)

        self.assertEqual(result["status"], "WARNING")

    def test_warning_threshold(self):

        result = self.simulate_response(200, 0.5)

        self.assertEqual(result["status"], "WARNING")

    def test_below_warning_threshold(self):

        result = self.simulate_response(200, 0.499)

        self.assertEqual(result["status"], "HEALTHY")

    def test_http_201_success(self):

        result = self.simulate_response(201, 0.1)

        self.assertEqual(result["status"], "HEALTHY")

    def test_http_204_success(self):

        result = self.simulate_response(204, 0.1)

        self.assertEqual(result["status"], "HEALTHY")

    def test_http_301_redirect(self):

        result = self.simulate_response(301, 0.1)

        self.assertEqual(result["status"], "DOWN")

    def test_http_404_error(self):

        result = self.simulate_response(404, 0.1)

        self.assertEqual(result["status"], "DOWN")
        self.assertEqual(result["status_code"], 404)

    def test_http_500_error(self):

        result = self.simulate_response(500, 0.1)

        self.assertEqual(result["status"], "DOWN")
        self.assertEqual(result["status_code"], 500)

    def test_http_503_error(self):

        result = self.simulate_response(503, 0.1)

        self.assertEqual(result["status"], "DOWN")

    def test_error_overrides_slow_response(self):

        result = self.simulate_response(500, 1.5)

        self.assertEqual(result["status"], "DOWN")

    def test_request_timeout(self):

        result = self.simulate_exception(
            requests.exceptions.Timeout("Timeout")
        )

        self.assertEqual(result["status"], "DOWN")

        self.assertEqual(
            result["message"],
            "Application request timed out"
        )

        self.assertIsNone(result["status_code"])
        self.assertIsNone(result["response_time_ms"])

    def test_connection_error(self):

        result = self.simulate_exception(
            requests.exceptions.ConnectionError(
                "Connection failed"
            )
        )

        self.assertEqual(result["status"], "DOWN")

        self.assertEqual(
            result["message"],
            "Unable to connect to application"
        )

    def test_generic_request_error(self):

        result = self.simulate_exception(
            requests.exceptions.RequestException(
                "Request failed"
            )
        )

        self.assertEqual(result["status"], "DOWN")

        self.assertEqual(
            result["message"],
            "Application request failed"
        )

    def test_response_time_conversion(self):

        result = self.simulate_response(200, 0.25)

        self.assertAlmostEqual(
            result["response_time_ms"],
            250.0
        )

    def test_application_information(self):

        result = self.simulate_response(200, 0.1)

        self.assertEqual(result["application"], APP_NAME)
        self.assertEqual(result["url"], APP_URL)

    def test_valid_timestamp(self):

        result = self.simulate_response(200, 0.1)

        timestamp = datetime.fromisoformat(
            result["timestamp"]
        )

        self.assertIsNotNone(timestamp.tzinfo)

    def test_response_structure(self):

        result = self.simulate_response(200, 0.1)

        self.assertEqual(
            set(result),
            {
                "timestamp",
                "application",
                "url",
                "status",
                "status_code",
                "response_time_ms",
                "message"
            }
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)