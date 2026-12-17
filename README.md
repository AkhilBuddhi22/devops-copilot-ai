# DevOps Copilot AI

### AI-Assisted Infrastructure Monitoring, Observability & Incident Investigation Platform

![Version](https://img.shields.io/badge/Version-1.0.0-blue)
![Python](https://img.shields.io/badge/Python-3.12-3776AB)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688)
![React](https://img.shields.io/badge/React-Frontend-61DAFB)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2)
![Prometheus](https://img.shields.io/badge/Prometheus-Monitoring-E6522C)
![Grafana](https://img.shields.io/badge/Grafana-Observability-F46800)
[![CI Pipeline](https://github.com/AkhilBuddhi22/devops-copilot-ai/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/AkhilBuddhi22/devops-copilot-ai/actions/workflows/ci.yml)
![Tests](https://img.shields.io/badge/Local%20Tests-851%20Passed-brightgreen)
![Backend Coverage](https://img.shields.io/badge/Backend%20Coverage-91%25-brightgreen)
![Frontend Coverage](https://img.shields.io/badge/Frontend%20Coverage-93.55%25-brightgreen)


## Live Cloud Demo

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Dashboard-00C7B7?style=for-the-badge&logo=vercel)](https://devops-copilot-ai.vercel.app)

**Explore DevOps Copilot AI online. No login required.**

- [Live Dashboard](https://devops-copilot-ai.vercel.app)
- [Backend API](https://devops-copilot-ai.onrender.com)
- [Backend Health Check](https://devops-copilot-ai.onrender.com/health)

### Cloud Deployment

| Component | Technology |
| --- | --- |
| Frontend | React, Vite, Vercel |
| Backend | FastAPI, Render |
| Database | Temporary SQLite |
| Dashboard Modules | 7 |
| Automated Tests | 861 passed |
| Cloud Security Checks | 6 passed |
| Base Hosting Cost | $0 within free-tier limits |

The public demo uses synthetic metrics, incidents, logs and sample investigation reports. Live monitoring, incident detection and Gemini generation are disabled.

The full local application supports real monitoring and Gemini-assisted investigation.

> Note: The free Render backend may take 50 seconds or longer to wake up after inactivity.

---

## Application Screenshots

The following screenshots showcase DevOps Copilot AI v1.0.0 running in local Windows and Docker environments.

### 1. Infrastructure Overview

Real-time resource utilization, infrastructure status and operational insights.

![Infrastructure Overview](docs/screenshots/01-overview.png)

### 2. Infrastructure Monitoring

Historical CPU, memory and disk utilization with resource thresholds.

![Infrastructure Monitoring](docs/screenshots/02-monitoring.png)

### 3. Incident Management

Centralized incident tracking, severity classification and investigation workflows.

![Incident Management](docs/screenshots/03-incidents.png)

### 4. AI Investigation Center

Persistent AI investigation history, priority distribution and investigation filtering.

![AI Investigation Center](docs/screenshots/04-ai-investigation.png)

<details>
<summary>View detailed AI investigation report</summary>

#### Evidence-Based Incident Analysis

![AI Investigation Report](docs/screenshots/04b-ai-investigation-report.png)

#### Troubleshooting and Preventive Recommendations

![AI Recommendations](docs/screenshots/04c-ai-recommendations.png)

AI-generated root causes are hypotheses rather than confirmed diagnoses.
Evidence coverage does not represent root cause confidence.
All remediation actions remain under human control.

</details>

### 5. Application Health Monitoring

HTTP health checks, response latency and session-based availability statistics.

![Application Health](docs/screenshots/05-application-health.png)

### 6. Structured System Logs

Application log monitoring, severity classification and operational visibility.

![System Logs](docs/screenshots/06-system-logs.png)

### 7. Application Settings

Read-only configuration, runtime information and monitoring settings.

![Application Settings](docs/screenshots/07-settings.png)

### 8. Grafana Observability Dashboard

Prometheus-powered infrastructure metrics, availability indicators and API monitoring.

![Grafana Dashboard](docs/screenshots/08-grafana.png)

> Screenshots represent local demonstration environments.
> Docker resource metrics describe the Linux container environment rather than direct Windows host monitoring.
> Availability and resource values are point-in-time observations, not production service guarantees.

---


## Overview

DevOps Copilot AI is a full-stack, AI-assisted infrastructure
monitoring and incident investigation platform that combines
system monitoring, application health checks, historical
analytics, incident detection, generative AI and observability
within a unified operational dashboard.

The platform collects infrastructure metrics, identifies
threshold violations through user-initiated incident detection,
and generates evidence-based AI investigation reports to
support human-controlled troubleshooting.

Unlike a generic AI chatbot, DevOps Copilot AI gathers
operational evidence before requesting AI-generated potential
root causes and troubleshooting recommendations.

## Project Highlights

| Metric | Achievement |
|---|---:|
| Application Version | 1.0.0 |
| Passing Automated Tests | 851 |
| Backend Tests | 374 |
| Frontend Tests | 477 |
| Backend Statement Coverage | 91% |
| Frontend Statement Coverage | 93.55% |
| Dashboard Modules | 7 |
| Docker Services | 4 |
| Prometheus Alerting Rules | 8 |
| Configured CI Jobs | 5 |
| Architecture Diagrams | 3 |

Test and coverage results are based on completed local
regression runs for version 1.0.0.

## Problem Statement

Infrastructure troubleshooting often requires engineers
to inspect resource metrics, application health, process
information, historical trends and application logs across
multiple tools.

This fragmented workflow can make it difficult to identify
potential causes of infrastructure incidents efficiently.

DevOps Copilot AI addresses this problem by consolidating
operational information into a unified interface and providing
AI-assisted investigations grounded in available evidence.

## Key Features

### Infrastructure Monitoring

- Live CPU, memory and disk utilization
- Configurable monitoring thresholds through backend constants
- Healthy, warning and critical resource classification
- Background metrics collection
- Persistent historical monitoring data
- Interactive resource utilization charts
- Monitoring environment identification

### Intelligent Incident Management

- Threshold-based incident detection
- CPU, memory, disk and application health incidents
- Incident severity classification
- Persistent incident records
- Incident filtering and search
- Incident summary dashboard
- Detailed incident investigation interface

### Evidence-Based AI Investigations

- Google Gemini integration
- Live infrastructure evidence collection
- Resource-intensive process identification
- Historical resource trend analysis
- Log-derived evidence analysis
- Structured AI response validation
- Potential root cause identification
- Impact assessment
- Troubleshooting recommendations
- Preventive recommendations
- Evidence coverage and limitations
- Persistent AI investigation history

### Application Health Monitoring

- HTTP endpoint availability checks
- Response time measurement
- HTTP status monitoring
- Session-based availability statistics
- Historical response time visualization
- Slow response detection
- Application health error handling

### System Log Monitoring

- Structured application logging
- Rotating log files
- Log severity classification
- Search and severity filtering
- Log distribution statistics
- Automatic dashboard refresh
- Recent application log visualization

### Observability

- Prometheus metrics instrumentation
- HTTP request monitoring
- Infrastructure metrics exposure
- Incident statistics
- Application health metrics
- Eight Prometheus alerting rules
- Provisioned Grafana dashboard

### Software Engineering

- Modular backend architecture
- Reusable React components
- REST API integration
- Persistent SQLite storage
- Automated regression testing
- Coverage requirements
- Dependency security auditing
- Docker Compose deployment
- GitHub Actions continuous integration

## Dashboard Modules

| Module | Description |
|---|---|
| Overview | Infrastructure and operational status summary |
| Monitoring | Historical resource utilization and charts |
| Incidents | Incident detection, filtering and investigation |
| AI Analysis | Saved AI investigation reports |
| Application Health | HTTP availability and response time |
| System Logs | Recent application logs and severity statistics |
| Settings | Read-only application configuration and statistics |

## System Architecture

```mermaid
flowchart LR
    USER["Developer / DevOps Engineer"]
    UI["React Dashboard"]
    NGINX["Nginx"]
    API["FastAPI"]
    MON["Monitoring Engine"]
    INC["Incident Engine"]
    AI["Evidence-Based AI Engine"]
    DB[("SQLite")]
    LOGS[("Application Logs")]
    GEMINI["Google Gemini API"]
    PROM["Prometheus"]
    GRAFANA["Grafana"]

    USER --> UI
    UI --> NGINX
    NGINX --> API

    API --> MON
    API --> INC
    API --> AI

    MON --> DB
    INC --> DB
    AI --> DB

    AI --> MON
    AI --> LOGS
    AI <-->|"Optional AI Requests"| GEMINI

    API --> LOGS

    PROM -->|"Metrics Scraping"| API
    GRAFANA -->|"PromQL Queries"| PROM
```

### Detailed Architecture Documentation

- [System Architecture](docs/architecture/system-architecture.md)
- [AI Incident Investigation Workflow](docs/architecture/ai-investigation.md)
- [Continuous Integration Pipeline](docs/architecture/ci-pipeline.md)

## Technology Stack

| Category | Technologies |
|---|---|
| Programming Languages | Python, JavaScript |
| Backend | FastAPI, Uvicorn |
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Data Visualization | Recharts |
| HTTP Communication | Axios, Requests |
| Infrastructure Monitoring | psutil |
| Artificial Intelligence | Google Gemini API |
| Response Validation | Pydantic |
| Database | SQLite |
| Logging | Python Logging |
| Metrics Collection | Prometheus |
| Observability | Grafana |
| Web Server | Nginx |
| Containerization | Docker, Docker Compose |
| Backend Testing | unittest, coverage.py |
| Frontend Testing | Vitest, React Testing Library |
| Code Quality | ESLint |
| Dependency Security | pip-audit, npm audit |
| Continuous Integration | GitHub Actions |
| Version Control | Git |

## AI Investigation Workflow

```mermaid
flowchart TD
    A["Select Existing Incident"]
    B["Request AI Investigation"]
    C["Confirm Data Sharing and Quota Notice"]
    D["Collect Available Operational Evidence"]
    E["Submit Selected Evidence to Gemini"]
    F["Validate Structured AI Response"]
    G["Persist Investigation in SQLite"]
    H["Display Investigation Report"]
    I["Human Review and Troubleshooting"]

    A --> B --> C --> D --> E --> F --> G --> H --> I
```

### Evidence Sources

| Source | Information |
|---|---|
| Incident Record | Affected resource, severity and threshold |
| Infrastructure Metrics | Current CPU, memory and disk usage |
| Historical Metrics | Previous resource utilization |
| Process Information | Resource-intensive processes |
| Application Logs | Log-derived evidence |
| Evidence Metadata | Availability and limitations |

### Investigation Report

Each validated investigation can include:

- Executive summary
- Observed facts
- Potential root causes
- Impact assessment
- Recommended troubleshooting steps
- Preventive recommendations
- Missing evidence
- Investigation priority
- Evidence coverage and limitations
- Model and investigation metadata

Previously generated investigations are stored in SQLite
and can be retrieved without making another Gemini API request.

AI-generated potential root causes are hypotheses rather
than independently verified diagnoses.

## Monitoring Thresholds

| Resource | Warning | Critical |
|---|---:|---:|
| CPU Utilization | 70% | 90% |
| Memory Utilization | 75% | 90% |
| Disk Utilization | 80% | 95% |

Application health checks use a five-second request timeout
and a 500-millisecond slow response threshold.

## Getting Started

### Prerequisites

For Docker deployment:

- Git
- Docker Desktop or Docker Engine
- Docker Compose

For native development:

- Python 3.12
- Node.js 24 recommended
- npm
- Git

A Gemini API key is optional and is only required for
generating new AI investigations.

### Clone the Repository

```bash
git clone https://github.com/AkhilBuddhi22/devops-copilot-ai.git
cd devops-copilot-ai
```

### Option 1: Docker Compose Deployment

Start Docker Desktop or the Docker Engine.

From the project root, execute:

```bash
docker compose up -d --build
```

Verify the running services:

```bash
docker compose ps
```

### Application URLs

| Service | URL |
|---|---|
| React Dashboard | http://localhost:8080 |
| FastAPI Backend | http://localhost:8001 |
| Swagger API Documentation | http://localhost:8001/docs |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3000 |

The Docker Compose configuration binds published ports
to the local loopback interface.

The default Docker deployment does not configure Gemini
credentials. Monitoring, incident management, observability
and saved investigation retrieval remain available.

### Stop Docker Services

```bash
docker compose stop
```

Docker named volumes preserve application data across
normal container recreation.

Avoid deleting volumes unless you intentionally want to
remove persisted application and monitoring data.

### Option 2: Native Development on Windows

Open a PowerShell terminal from the project root.

#### Backend Setup

```powershell
cd backend

py -3.12 -m venv venv

.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

Create a local environment configuration:

```powershell
Copy-Item .env.example .env
```

If AI investigations are required, edit the local `.env`
file and configure your own Gemini API key and model.

Do not commit or share your `.env` file.

Start the backend:

```powershell
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Backend documentation:

`http://127.0.0.1:8000/docs`

#### Frontend Setup

Open a second PowerShell terminal from the project root.

```powershell
cd frontend

npm.cmd ci

npm.cmd run dev
```

Open the frontend URL displayed by Vite, normally:

`http://localhost:5173`

## Environment Configuration

### Backend

The backend environment configuration template is available
at `backend/.env.example`.

| Variable | Purpose |
|---|---|
| GEMINI_API_KEY | Optional Gemini API credential |
| GEMINI_MODEL | Configured Gemini model |
| APP_ENV | Application environment |
| MONITORING_SCOPE | Monitoring environment description |
| DB_PATH | SQLite database location |
| LOG_DIR | Application log directory |
| APP_HEALTH_URL | Monitored HTTP endpoint |
| CORS_ORIGINS | Allowed frontend origins |

### Frontend

| Variable | Purpose |
|---|---|
| VITE_API_BASE_URL | Backend API base URL |

The Docker frontend communicates with the backend through
the Nginx `/api` reverse proxy.

## REST API Reference

### System Monitoring

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Application information |
| GET | `/health` | Backend health status |
| GET | `/metrics` | Current infrastructure metrics |
| POST | `/metrics/collect` | Collect and persist metrics |
| GET | `/metrics/history` | Historical metrics |
| GET | `/metrics/prometheus` | Prometheus metrics |

### Application Health and Logs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/applications/health` | Application health check |
| GET | `/logs` | Recent application logs |

### Incident Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/incidents/detect` | Run incident detection |
| GET | `/incidents` | Retrieve incidents |
| GET | `/incidents/summary` | Incident statistics |
| GET | `/incidents/{incident_id}` | Incident details |

### AI Investigation

| Method | Endpoint | Description |
|---|---|---|
| POST | `/incidents/{incident_id}/analyze` | Generate investigation |
| GET | `/incidents/{incident_id}/analyses` | Investigation history |
| GET | `/incidents/{incident_id}/analyses/latest` | Latest investigation |
| GET | `/analyses` | Saved investigations |
| GET | `/analyses/stats` | Investigation statistics |
| GET | `/analyses/{analysis_id}` | Investigation details |

### Application Configuration

| Method | Endpoint | Description |
|---|---|---|
| GET | `/database/stats` | Database statistics |
| GET | `/settings` | Read-only application settings |

Interactive API documentation is available through FastAPI
Swagger UI at `/docs`.

## Observability

### Prometheus

Prometheus periodically scrapes application metrics exposed
by the backend.

The monitoring configuration includes eight alerting rules
covering conditions such as:

- High CPU utilization
- Critical CPU utilization
- High memory utilization
- Critical memory utilization
- High disk utilization
- Backend unavailability
- Elevated HTTP server error rate
- Stale metrics collection

Prometheus alert evaluation is separate from the
application's user-initiated incident detection workflow.

External alert notification delivery through Alertmanager
is not implemented in this release.

### Grafana

Grafana provides a provisioned operational dashboard
using Prometheus as its data source.

Dashboard visualizations include infrastructure utilization,
backend availability, application health and incident metrics.

## Database and Persistence

SQLite stores:

- Infrastructure metrics history
- Incident records
- AI investigation reports

Docker named volumes preserve:

- SQLite database data
- Application log files
- Prometheus time-series data
- Grafana application data

## Automated Testing

The project includes comprehensive automated regression
tests for backend and frontend functionality.

### Local Regression Results

| Component | Tests Passed | Failed |
|---|---:|---:|
| Backend | 374 | 0 |
| Frontend | 477 | 0 |
| Total | 851 | 0 |

### Code Coverage

| Metric | Required | Local Result |
|---|---:|---:|
| Backend Statements | 80% | 91% |
| Frontend Statements | 85% | 93.55% |
| Frontend Branches | 70% | 82.09% |
| Frontend Functions | 85% | 94.76% |
| Frontend Lines | 85% | 93.81% |

### Run Backend Tests

From the backend directory:

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements-dev.txt

.\venv\Scripts\python.exe -m unittest discover -v
```

### Run Frontend Tests

From the frontend directory:

```powershell
npm.cmd run test
```

### Generate Frontend Coverage

```powershell
npm.cmd run test:coverage
```

### Run Frontend Code Quality Checks

```powershell
npm.cmd run lint
```

### Build the Frontend

```powershell
npm.cmd run build
```

## Continuous Integration

GitHub Actions is configured to automate five validation jobs.

```mermaid
flowchart TD
    A["Push / Pull Request / Manual Trigger"]

    A --> B["Backend Quality"]
    A --> C["Frontend Quality"]
    A --> D["Dependency Security"]
    A --> E["Observability Validation"]

    B --> F{"All Quality Jobs Passed?"}
    C --> F
    D --> F
    E --> F

    F -->|Yes| G["Docker Integration Validation"]
    F -->|No| H["CI Failure"]

    G --> I{"Integration Checks Passed?"}
    I -->|Yes| J["CI Success"]
    I -->|No| H
```

The configured pipeline includes:

- Python dependency validation
- Backend automated testing
- Backend coverage enforcement
- Frontend linting
- Frontend automated testing
- Frontend coverage enforcement
- Frontend production build
- Python and JavaScript dependency auditing
- Prometheus configuration validation
- Docker image builds
- Container integration checks
- Application health validation
- Temporary CI resource cleanup

Workflow configuration:

[GitHub Actions CI Pipeline](.github/workflows/ci.yml)

Hosted GitHub Actions execution is pending verification.

This release implements continuous integration rather than
automated production cloud deployment.

## Project Structure

```text
devops-copilot-ai/
|
|-- .github/
|   `-- workflows/
|       `-- ci.yml
|
|-- backend/
|   |-- main.py
|   |-- config.py
|   |-- monitor.py
|   |-- metrics_collector.py
|   |-- application_monitor.py
|   |-- incident_engine.py
|   |-- database.py
|   |-- evidence_collector.py
|   |-- process_monitor.py
|   |-- trend_analyzer.py
|   |-- log_analyzer.py
|   |-- ai_engine.py
|   |-- ai_repository.py
|   |-- logger.py
|   |-- prometheus_metrics.py
|   |-- prometheus_middleware.py
|   |-- settings_service.py
|   |-- requirements.txt
|   |-- requirements-dev.txt
|   `-- Dockerfile
|
|-- frontend/
|   |-- src/
|   |   |-- components/
|   |   |-- hooks/
|   |   |-- layouts/
|   |   |-- pages/
|   |   |-- services/
|   |   `-- test/
|   |-- public/
|   |-- nginx.conf
|   |-- package.json
|   `-- Dockerfile
|
|-- monitoring/
|   |-- prometheus/
|   |   |-- prometheus.yml
|   |   `-- alert_rules.yml
|   `-- grafana/
|       |-- dashboards/
|       `-- provisioning/
|
|-- docs/
|   |-- architecture/
|   |   |-- system-architecture.md
|   |   |-- ai-investigation.md
|   |   `-- ci-pipeline.md
|   `-- screenshots/
|
|-- docker-compose.yml
|-- .gitignore
`-- README.md
```

## Security and Responsible AI

The project incorporates the following design measures:

- Environment-based credential configuration
- Git exclusions for local secrets
- Local-only published Docker ports
- Non-root backend container execution
- Read-only configuration interface
- Explicit AI investigation confirmation
- Structured AI response validation
- Dependency vulnerability auditing
- Human-controlled troubleshooting

Selected infrastructure metrics, process names, process IDs
and evidence metadata may be transmitted to Gemini when
the user requests an AI investigation.

Raw application logs are not submitted to Gemini.

AI recommendations are advisory and are not executed
automatically.

## Current Limitations

- Authentication and role-based access control are not
  implemented.
- The platform is designed for local demonstration and
  development.
- Docker resource monitoring reflects the Linux environment
  visible to the backend container, not necessarily the
  Windows host.
- Incident detection is initiated by the user.
- AI investigations require explicit user initiation.
- Gemini availability depends on credentials, model access,
  quotas and billing configuration.
- SQLite is used instead of a distributed database.
- Container image vulnerability scanning has not been
  performed.
- Hosted GitHub Actions execution is pending verification.
- Production cloud deployment is not implemented.

## Future Enhancements

- Authentication and role-based access control
- Multi-host infrastructure monitoring
- Cloud provider integrations
- Scheduled incident detection
- Alertmanager notification integration
- PostgreSQL persistence
- Container image vulnerability scanning
- Kubernetes deployment
- Distributed tracing with OpenTelemetry
- Secured cloud staging environment
- Continuous deployment pipeline
- Human-approved remediation workflows

## Learning Outcomes

This project demonstrates practical experience in:

- Full-stack application development
- REST API design
- Infrastructure monitoring
- Incident management
- Generative AI integration
- Evidence-based troubleshooting
- Database persistence
- Containerization
- Observability engineering
- Automated software testing
- Continuous integration
- Dependency security auditing
- Technical architecture documentation

## Author

**Akhil Buddhi**

GitHub: [AkhilBuddhi22](https://github.com/AkhilBuddhi22)

## Acknowledgements

This project uses open-source technologies including
FastAPI, React, psutil, SQLite, Prometheus, Grafana,
Docker and associated testing frameworks.

Google Gemini is used as the optional AI investigation
provider.

---

**DevOps Copilot AI v1.0.0**

Monitor. Detect. Investigate. Understand.