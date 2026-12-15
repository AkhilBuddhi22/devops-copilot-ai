from time import perf_counter

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from prometheus_metrics import record_http_request


# ==========================================
# PROMETHEUS HTTP MONITORING MIDDLEWARE
# ==========================================

class PrometheusMiddleware(BaseHTTPMiddleware):

    async def dispatch(self, request: Request, call_next):

        # Exclude Prometheus scrape requests
        if request.url.path == "/metrics/prometheus":
            return await call_next(request)

        start_time = perf_counter()

        status_code = 500

        try:

            response = await call_next(request)

            status_code = response.status_code

            return response

        finally:

            duration = perf_counter() - start_time

            route = request.scope.get("route")

            endpoint = getattr(
                route,
                "path",
                "unmatched"
            )

            method = request.method

            if method not in (
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS",
                "HEAD",
            ):
                method = "OTHER"

            record_http_request(
                method=method,
                endpoint=endpoint,
                status_code=status_code,
                duration=duration
            )