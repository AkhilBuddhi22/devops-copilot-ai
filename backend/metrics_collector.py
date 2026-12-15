import asyncio

from monitor import collect_metrics
from database import save_metrics
from logger import logger
from database import get_incident_summary
from prometheus_metrics import update_incident_metrics
from prometheus_metrics import (
    update_system_metrics,
    record_collection_failure,
)


# ==========================================
# COLLECTOR CONFIGURATION
# ==========================================

DEFAULT_COLLECTION_INTERVAL = 10


# ==========================================
# COLLECT AND STORE METRICS
# ==========================================

def collect_and_save_metrics():

    snapshot = collect_metrics()

    record_id = save_metrics(snapshot)

    update_system_metrics(snapshot)

    return record_id

def refresh_incident_metrics():

    summary = get_incident_summary()

    update_incident_metrics(summary)
# ==========================================
# BACKGROUND METRICS COLLECTOR
# ==========================================

class MetricsCollector:

    def __init__(
        self,
        interval: float = DEFAULT_COLLECTION_INTERVAL
    ):

        if interval <= 0:
            raise ValueError(
                "Collection interval must be positive"
            )

        self.interval = interval

        self._task = None

        self._stop_event = asyncio.Event()

    @property
    def is_running(self) -> bool:

        return (
            self._task is not None
            and not self._task.done()
        )

    # ======================================
    # START COLLECTOR
    # ======================================

    async def start(self):

        if self.is_running:
            return

        self._stop_event.clear()

        self._task = asyncio.create_task(
            self._collection_loop()
        )

        logger.info(
            "Background metrics collector started "
            "with interval %s seconds",
            self.interval
        )

    # ======================================
    # STOP COLLECTOR
    # ======================================

    async def stop(self):

        if self._task is None:
            return

        self._stop_event.set()

        try:

            await self._task

        finally:

            self._task = None

            logger.info(
                "Background metrics collector stopped"
            )

    # ======================================
    # AUTOMATIC COLLECTION LOOP
    # ======================================

    async def _collection_loop(self):

        while not self._stop_event.is_set():

            try:

                await asyncio.to_thread(
                    collect_and_save_metrics
                )

            except Exception:

                record_collection_failure()

                logger.exception(
                    "Background metrics collection failed"
                )

            try:

                await asyncio.to_thread(
                    refresh_incident_metrics
                )

            except Exception:

                logger.exception(
                    "Prometheus incident metrics refresh failed"
                )

            if self._stop_event.is_set():
                break

            try:

                await asyncio.wait_for(
                    self._stop_event.wait(),
                    timeout=self.interval
                )

            except TimeoutError:

                continue

# ==========================================
# STANDALONE COLLECTOR
# ==========================================

async def main():

    from database import initialize_database

    initialize_database()

    collector = MetricsCollector()

    await collector.start()

    try:

        await asyncio.Event().wait()

    finally:

        await collector.stop()


if __name__ == "__main__":

    try:

        asyncio.run(main())

    except KeyboardInterrupt:

        print("\nMetrics collector stopped.")