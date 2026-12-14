import logging
from pathlib import Path
from logging.handlers import RotatingFileHandler


# Create logs directory automatically
LOG_DIR = Path(__file__).resolve().parent / "logs"
LOG_DIR.mkdir(parents=True, exist_ok=True)

LOG_FILE = LOG_DIR / "app.log"


# Create application logger
logger = logging.getLogger("devops-copilot-ai")
logger.setLevel(logging.INFO)
logger.propagate = False


# Configure log format
formatter = logging.Formatter(
    "%(asctime)s | %(levelname)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)


# Prevent duplicate log handlers
if not logger.handlers:

    # Save logs to a file
    file_handler = RotatingFileHandler(
        LOG_FILE,
        maxBytes=5 * 1024 * 1024,
        backupCount=3,
        encoding="utf-8"
    )

    file_handler.setFormatter(formatter)

    # Display logs in terminal
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)

    # Register handlers
    logger.addHandler(file_handler)
    logger.addHandler(console_handler)


# Test logging functionality
if __name__ == "__main__":
    logger.info("DevOps Copilot AI started successfully")
    logger.warning("High memory utilization detected - test")
    logger.error("Application connection failed - test")
    logger.critical("Service unavailable - test")