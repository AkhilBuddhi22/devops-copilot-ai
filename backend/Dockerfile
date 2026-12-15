# Base Python image
FROM python:3.12-slim

# Python runtime configuration
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# Set application working directory
WORKDIR /app

# Install Python dependencies
COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

# Create a non-root application user
RUN groupadd --system appuser && \
    useradd --system --gid appuser --create-home appuser

# Copy backend application
COPY --chown=appuser:appuser . .

# Create persistent storage directories
RUN mkdir -p /app/data /app/logs && \
    chown -R appuser:appuser /app/data /app/logs

# Application environment configuration
ENV APP_ENV=docker \
    MONITORING_SCOPE=linux-container-environment \
    DB_PATH=/app/data/devops_copilot.db \
    LOG_DIR=/app/logs \
    APP_HEALTH_URL=http://127.0.0.1:8000/health

# Run application as non-root user
USER appuser

# Expose FastAPI port
EXPOSE 8000

# Container health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3).close()"

# Start FastAPI application
CMD ["python", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]