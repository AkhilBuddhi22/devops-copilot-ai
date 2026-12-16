# DevOps Copilot AI — System Architecture

## Overview

DevOps Copilot AI is an AI-assisted infrastructure monitoring,
observability, and incident investigation platform designed to
help engineers identify infrastructure issues, investigate
potential root causes, and evaluate troubleshooting recommendations.

The application uses a modular architecture that separates
presentation, API services, monitoring, incident management,
AI intelligence, persistence, and observability.

## High-Level System Architecture

```mermaid
flowchart TB

    USER["Developer / DevOps Engineer"]

    subgraph FRONTEND["Presentation Layer"]
        NGINX["Nginx Web Server"]
        REACT["React Dashboard"]
        UI["Tailwind CSS + Recharts"]
        AXIOS["Axios API Client"]

        NGINX --> REACT
        REACT --> UI
        REACT --> AXIOS
    end

    subgraph BACKEND["Backend Service Layer"]
        API["FastAPI REST API"]
        CONFIG["Configuration Service"]

        subgraph MONITORING["Monitoring Engine"]
            SYSTEM["Infrastructure Monitor - psutil"]
            HEALTH["HTTP Application Health Monitor"]
            COLLECTOR["Background Metrics Collector"]
        end

        subgraph INCIDENTS["Incident Management"]
            DETECTOR["Threshold-Based Incident Engine"]
            EVIDENCE["Evidence Collector"]
            PROCESS["Process Monitor"]
            TREND["Historical Trend Analyzer"]
            LOGANALYZER["Log Analyzer"]
        end

        subgraph INTELLIGENCE["AI Intelligence Layer"]
            AI["AI Investigation Engine"]
            VALIDATOR["Structured Response Validation"]
            REPOSITORY["AI Analysis Repository"]
        end

        LOGGER["Structured Rotating Logger"]
        EXPORTER["Prometheus Metrics Exporter"]
    end

    subgraph STORAGE["Persistence Layer"]
        SQLITE[("SQLite Database")]
        LOGFILES[("Application Log Files")]
    end

    subgraph OBSERVABILITY["Observability Layer"]
        PROMETHEUS["Prometheus"]
        ALERTS["Alerting Rules"]
        GRAFANA["Grafana Dashboards"]
    end

    subgraph ENVIRONMENT["Monitored Environment"]
        RESOURCES["CPU / Memory / Disk"]
        PROCESSES["Running Processes"]
        APPLICATION["Monitored HTTP Endpoint"]
    end

    GEMINI["Google Gemini API - Optional"]

    USER --> NGINX
    AXIOS -->|"REST API via /api"| NGINX
    NGINX -->|"Reverse Proxy"| API

    API --> CONFIG
    API --> SYSTEM
    API --> HEALTH
    API -->|"Manual Detection Request"| DETECTOR
    API -->|"On-Demand Investigation"| EVIDENCE
    API --> REPOSITORY
    API --> SQLITE
    API --> LOGGER

    COLLECTOR --> SYSTEM
    COLLECTOR --> SQLITE
    COLLECTOR --> EXPORTER

    SYSTEM --> RESOURCES
    HEALTH --> APPLICATION
    HEALTH --> EXPORTER

    DETECTOR --> SYSTEM
    DETECTOR --> HEALTH
    DETECTOR --> SQLITE

    EVIDENCE --> PROCESS
    EVIDENCE --> TREND
    EVIDENCE --> LOGANALYZER
    EVIDENCE --> SYSTEM

    PROCESS --> PROCESSES
    TREND --> SQLITE
    LOGANALYZER --> LOGFILES

    EVIDENCE --> AI
    AI <-->|"Structured AI Request and Response"| GEMINI
    AI --> VALIDATOR
    VALIDATOR --> REPOSITORY
    REPOSITORY --> SQLITE

    LOGGER --> LOGFILES

    PROMETHEUS -->|"Scrape /metrics/prometheus"| EXPORTER
    PROMETHEUS --> ALERTS
    GRAFANA -->|"PromQL Queries"| PROMETHEUS

    classDef frontend fill:#1e3a5f,stroke:#38bdf8,color:#ffffff
    classDef backend fill:#172554,stroke:#60a5fa,color:#ffffff
    classDef monitoring fill:#064e3b,stroke:#34d399,color:#ffffff
    classDef ai fill:#4c1d95,stroke:#a78bfa,color:#ffffff
    classDef storage fill:#78350f,stroke:#fbbf24,color:#ffffff
    classDef observability fill:#7c2d12,stroke:#fb923c,color:#ffffff

    class NGINX,REACT,UI,AXIOS frontend
    class API,CONFIG,DETECTOR,EVIDENCE,LOGGER backend
    class SYSTEM,HEALTH,COLLECTOR,PROCESS,TREND,LOGANALYZER monitoring
    class AI,VALIDATOR,REPOSITORY,GEMINI ai
    class SQLITE,LOGFILES storage
    class EXPORTER,PROMETHEUS,ALERTS,GRAFANA observability
```

## Architecture Components

| Layer | Technology | Responsibility |
|---|---|---|
| Presentation | React, Tailwind CSS, Recharts | Interactive monitoring dashboards |
| Web Server | Nginx | Static asset delivery and API reverse proxy |
| API | FastAPI, Uvicorn | REST endpoints and application orchestration |
| Infrastructure Monitoring | Python, psutil | CPU, memory, and disk monitoring |
| Application Monitoring | Requests | HTTP availability and latency checks |
| Incident Management | Python | Threshold-based incident detection |
| Evidence Collection | Python, psutil | Process, trend, resource, and log evidence |
| AI Intelligence | Google Gemini | Evidence-based investigation recommendations |
| Persistence | SQLite | Metrics, incidents, and AI investigation history |
| Logging | Python Logging | Structured rotating application logs |
| Observability | Prometheus | Metrics collection and alert evaluation |
| Visualization | Grafana | Operational monitoring dashboards |
| Containerization | Docker Compose | Multi-service local deployment |
| Continuous Integration | GitHub Actions | Automated quality and build validation |

## Docker Deployment Architecture

| Service | Host Port | Internal Port |
|---|---:|---:|
| React / Nginx Frontend | 8080 | 80 |
| FastAPI Backend | 8001 | 8000 |
| Prometheus | 9090 | 9090 |
| Grafana | 3000 | 3000 |

All published service ports are bound to the local loopback
interface for local development and demonstration.

## Persistent Storage

Docker named volumes preserve application data across
container recreation.

- SQLite database records
- Application log files
- Prometheus time-series data
- Grafana configuration and application data

## Data Flow

1. The background metrics collector periodically samples
   infrastructure resource utilization.

2. Metrics are stored in SQLite and exposed through REST APIs.

3. The React dashboard retrieves monitoring data and displays
   infrastructure status and historical trends.

4. Application health checks measure HTTP availability and
   response latency when requested.

5. Users can initiate incident detection to identify
   threshold violations.

6. Users can request an AI investigation for an incident.

7. The evidence collector gathers available resource,
   process, historical trend, and log-derived information.

8. The AI engine sends selected evidence to Gemini when
   credentials are configured and the user requests analysis.

9. Structured AI responses are validated and saved in SQLite.

10. Prometheus scrapes exported application metrics and
    evaluates configured alerting rules.

11. Grafana queries Prometheus to visualize operational metrics.

## Design Principles

- Modular architecture
- Separation of concerns
- Evidence-based AI investigations
- Persistent monitoring history
- Human-controlled troubleshooting
- Read-only configuration visibility
- Automated testing and continuous integration
- Reproducible containerized deployment

## Security and Operational Boundaries

- Gemini credentials are excluded from version control.
- AI investigations require explicit user initiation.
- Raw application logs are not included in Gemini requests.
- Selected process information and evidence metadata may be
  transmitted to the configured AI provider.
- AI-generated root causes are hypotheses, not verified diagnoses.
- Troubleshooting recommendations are not executed automatically.
- Application settings are exposed through a read-only interface.
- Docker monitoring reflects the Linux environment visible
  to the backend container, not necessarily the Windows host.
- The application is intended for local demonstration and
  development rather than unrestricted public deployment.
- Authentication and role-based access control are not
  implemented in this release.

## Release Information

| Property | Value |
|---|---|
| Application | DevOps Copilot AI |
| Version | 1.0.0 |
| Backend Automated Tests | 295 |
| Frontend Automated Tests | 477 |
| Total Passing Automated Tests | 772 |
| Backend Statement Coverage | 87% |
| Frontend Statement Coverage | 93.55% |
| Dashboard Modules | 7 |
| Docker Services | 4 |
| Prometheus Alerting Rules | 8 |
| Configured CI Jobs | 5 |

---

DevOps Copilot AI v1.0.0