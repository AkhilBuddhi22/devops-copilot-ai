import time
import json
import requests

from datetime import datetime

from logger import logger
from config import APP_NAME, APP_HEALTH_URL
from prometheus_metrics import update_application_metrics


# ==========================================
# APPLICATION CONFIGURATION
# ==========================================

APP_URL = APP_HEALTH_URL

TIMEOUT = 5
WARNING_RESPONSE_TIME = 500


# ==========================================
# APPLICATION HEALTH MONITORING
# ==========================================

def check_application() -> dict:
    """Check application availability and response time."""

    timestamp = datetime.now().astimezone().isoformat(
        timespec="seconds"
    )

    start_time = time.perf_counter()

    try:

        response = requests.get(
            APP_URL,
            timeout=TIMEOUT
        )

        response_time = round(
            (time.perf_counter() - start_time) * 1000,
            2
        )

        status_code = response.status_code

        if not 200 <= status_code < 300:

            status = "DOWN"
            message = f"Unexpected HTTP status {status_code}"

            logger.error(f"{APP_NAME}: {message}")

        elif response_time >= WARNING_RESPONSE_TIME:

            status = "WARNING"
            message = "Application response is slow"

            logger.warning(
                f"{APP_NAME}: {message} - {response_time} ms"
            )

        else:

            status = "HEALTHY"
            message = "Application is running normally"

            logger.info(
                f"{APP_NAME}: HTTP {status_code} - "
                f"{response_time} ms"
            )

        result = {
            "timestamp": timestamp,
            "application": APP_NAME,
            "url": APP_URL,
            "status": status,
            "status_code": status_code,
            "response_time_ms": response_time,
            "message": message
        }

        update_application_metrics(result)

        return result

    except requests.exceptions.Timeout:

        message = "Application request timed out"

    except requests.exceptions.ConnectionError:

        message = "Unable to connect to application"

    except requests.exceptions.RequestException:

        message = "Application request failed"

    logger.error(f"{APP_NAME}: {message}")

    result = {
        "timestamp": timestamp,
        "application": APP_NAME,
        "url": APP_URL,
        "status": "DOWN",
        "status_code": None,
        "response_time_ms": None,
        "message": message
    }

    update_application_metrics(result)

    return result


# ==========================================
# STANDALONE APPLICATION MONITOR
# ==========================================

if __name__ == "__main__":

    result = check_application()

    print("\nAPPLICATION MONITORING REPORT")
    print("=" * 50)
    print(json.dumps(result, indent=4))
    print("=" * 50)