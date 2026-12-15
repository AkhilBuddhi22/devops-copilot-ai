import unittest

from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from starlette.requests import Request
from starlette.responses import Response

from prometheus_middleware import PrometheusMiddleware


class TestPrometheusMiddleware(unittest.IsolatedAsyncioTestCase):

    def setUp(self):
        self.middleware = PrometheusMiddleware(
            app=AsyncMock()
        )

    def create_request(
        self,
        path="/health",
        method="GET",
        route_path=None
    ):
        scope = {
            "type": "http",
            "method": method,
            "path": path,
            "headers": [],
            "query_string": b"",
            "scheme": "http",
            "server": ("localhost", 8000),
        }

        if route_path is not None:
            scope["route"] = SimpleNamespace(
                path=route_path
            )

        return Request(scope)

    @patch("prometheus_middleware.record_http_request")
    async def test_successful_request(self, mock_record):

        request = self.create_request(
            route_path="/health"
        )

        call_next = AsyncMock(
            return_value=Response(status_code=200)
        )

        response = await self.middleware.dispatch(
            request, call_next
        )

        self.assertEqual(response.status_code, 200)

        mock_record.assert_called_once()

        recorded = mock_record.call_args.kwargs

        self.assertEqual(recorded["method"], "GET")
        self.assertEqual(recorded["endpoint"], "/health")
        self.assertEqual(recorded["status_code"], 200)

    @patch("prometheus_middleware.record_http_request")
    async def test_client_error(self, mock_record):

        request = self.create_request(
            path="/missing"
        )

        call_next = AsyncMock(
            return_value=Response(status_code=404)
        )

        response = await self.middleware.dispatch(
            request, call_next
        )

        self.assertEqual(response.status_code, 404)

        recorded = mock_record.call_args.kwargs

        self.assertEqual(recorded["status_code"], 404)
        self.assertEqual(recorded["endpoint"], "unmatched")

    @patch("prometheus_middleware.record_http_request")
    async def test_server_error(self, mock_record):

        request = self.create_request(
            path="/error",
            route_path="/error"
        )

        call_next = AsyncMock(
            return_value=Response(status_code=500)
        )

        response = await self.middleware.dispatch(
            request, call_next
        )

        self.assertEqual(response.status_code, 500)

        self.assertEqual(
            mock_record.call_args.kwargs["status_code"],
            500
        )

    @patch("prometheus_middleware.record_http_request")
    async def test_dynamic_route_grouping(self, mock_record):

        request = self.create_request(
            path="/incidents/INC-12345",
            route_path="/incidents/{incident_id}"
        )

        call_next = AsyncMock(
            return_value=Response(status_code=200)
        )

        await self.middleware.dispatch(
            request, call_next
        )

        self.assertEqual(
            mock_record.call_args.kwargs["endpoint"],
            "/incidents/{incident_id}"
        )

    @patch("prometheus_middleware.record_http_request")
    async def test_prometheus_endpoint_exclusion(
        self, mock_record
    ):

        request = self.create_request(
            path="/metrics/prometheus",
            route_path="/metrics/prometheus"
        )

        call_next = AsyncMock(
            return_value=Response(status_code=200)
        )

        response = await self.middleware.dispatch(
            request, call_next
        )

        self.assertEqual(response.status_code, 200)

        call_next.assert_awaited_once_with(request)

        mock_record.assert_not_called()

    @patch("prometheus_middleware.record_http_request")
    async def test_unknown_http_method(self, mock_record):

        request = self.create_request(
            method="CUSTOM",
            route_path="/health"
        )

        call_next = AsyncMock(
            return_value=Response(status_code=405)
        )

        await self.middleware.dispatch(
            request, call_next
        )

        self.assertEqual(
            mock_record.call_args.kwargs["method"],
            "OTHER"
        )

    @patch("prometheus_middleware.record_http_request")
    async def test_unhandled_exception(self, mock_record):

        request = self.create_request(
            route_path="/health"
        )

        call_next = AsyncMock(
            side_effect=RuntimeError(
                "Simulated backend failure"
            )
        )

        with self.assertRaises(RuntimeError):

            await self.middleware.dispatch(
                request, call_next
            )

        mock_record.assert_called_once()

        self.assertEqual(
            mock_record.call_args.kwargs["status_code"],
            500
        )

    @patch("prometheus_middleware.record_http_request")
    @patch("prometheus_middleware.perf_counter")
    async def test_request_duration(
        self, mock_timer, mock_record
    ):

        mock_timer.side_effect = [10.0, 10.25]

        request = self.create_request(
            route_path="/health"
        )

        call_next = AsyncMock(
            return_value=Response(status_code=200)
        )

        await self.middleware.dispatch(
            request, call_next
        )

        self.assertAlmostEqual(
            mock_record.call_args.kwargs["duration"],
            0.25
        )

    @patch("prometheus_middleware.record_http_request")
    async def test_post_request(self, mock_record):

        request = self.create_request(
            path="/incidents/detect",
            method="POST",
            route_path="/incidents/detect"
        )

        call_next = AsyncMock(
            return_value=Response(status_code=201)
        )

        await self.middleware.dispatch(
            request, call_next
        )

        recorded = mock_record.call_args.kwargs

        self.assertEqual(recorded["method"], "POST")
        self.assertEqual(recorded["status_code"], 201)

    @patch("prometheus_middleware.record_http_request")
    async def test_response_preserved(self, mock_record):

        request = self.create_request(
            route_path="/health"
        )

        original_response = Response(
            content="Healthy",
            status_code=200
        )

        call_next = AsyncMock(
            return_value=original_response
        )

        response = await self.middleware.dispatch(
            request, call_next
        )

        self.assertIs(response, original_response)


if __name__ == "__main__":
    unittest.main(verbosity=2)