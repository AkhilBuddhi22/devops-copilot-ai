import re

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


ALLOWED_PUBLIC_PATHS = {
    "/",
    "/health",
    "/metrics",
    "/metrics/history",
    "/applications/health",
    "/logs",
    "/settings",
    "/incidents",
    "/incidents/summary",
    "/analyses",
    "/analyses/stats",
    "/database/stats",
}


ALLOWED_PUBLIC_PATTERNS = (
    re.compile(r"/incidents/[^/]+"),
    re.compile(r"/incidents/[^/]+/analyses"),
    re.compile(r"/incidents/[^/]+/analyses/latest"),
    re.compile(r"/analyses/[^/]+"),
)


BLOCKED_PUBLIC_PATHS = {
    "/incidents/detect",
    "/metrics/collect",
}


def is_public_request_allowed(method, path):
    if method == "OPTIONS":
        return True

    if method != "GET":
        return False

    if path in BLOCKED_PUBLIC_PATHS:
        return False

    if path in ALLOWED_PUBLIC_PATHS:
        return True

    return any(
        pattern.fullmatch(path)
        for pattern in ALLOWED_PUBLIC_PATTERNS
    )


class PublicDemoSecurityMiddleware(BaseHTTPMiddleware):

    async def dispatch(self, request, call_next):
        if not is_public_request_allowed(
            request.method,
            request.url.path
        ):
            return JSONResponse(
                status_code=403,
                content={
                    "detail": (
                        "This operation is unavailable "
                        "in public demo mode."
                    )
                }
            )

        return await call_next(request)
