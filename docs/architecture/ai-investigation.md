# DevOps Copilot AI - AI Incident Investigation

## Overview

The AI investigation engine combines infrastructure monitoring,
historical metrics, process information, and log-derived evidence
to generate structured incident investigation reports.

Unlike a generic chatbot, the investigation workflow provides
operational context to the AI model before requesting potential
root causes and troubleshooting recommendations.

## AI Investigation Sequence Diagram

```mermaid
sequenceDiagram
    autonumber

    actor User as Developer / DevOps Engineer
    participant UI as React Dashboard
    participant API as FastAPI
    participant DB as SQLite
    participant AI as AI Investigation Engine
    participant EC as Evidence Collector
    participant SM as Infrastructure Monitor
    participant PM as Process Monitor
    participant TA as Trend Analyzer
    participant LA as Log Analyzer
    participant G as Google Gemini API
    participant AR as AI Analysis Repository

    User->>UI: Select an incident
    UI->>API: GET /incidents/{incident_id}
    API->>DB: Retrieve incident details
    DB-->>API: Incident record
    API-->>UI: Incident information

    User->>UI: Request AI investigation
    UI->>User: Display data sharing and quota notice

    alt User confirms investigation
        UI->>API: POST /incidents/{incident_id}/analyze
        API->>DB: Retrieve incident record

        alt Incident exists
            DB-->>API: Incident details
            API->>AI: Initiate investigation

            AI->>EC: Collect available evidence

            EC->>SM: Collect current resource metrics
            SM-->>EC: CPU, memory and disk utilization

            EC->>PM: Collect process information
            PM-->>EC: Resource-intensive processes

            EC->>TA: Analyze historical metrics
            TA->>DB: Retrieve historical observations
            DB-->>TA: Historical metrics
            TA-->>EC: Resource utilization trends

            EC->>LA: Analyze available application logs
            LA-->>EC: Log-derived evidence

            EC-->>AI: Structured evidence package

            alt AI service configured
                AI->>G: Submit incident and selected evidence
                G-->>AI: Structured investigation response

                AI->>AI: Validate response structure

                alt Valid investigation response
                    AI-->>API: Validated investigation
                    API->>AR: Save investigation report
                    AR->>DB: Persist report
                    DB-->>AR: Saved report
                    AR-->>API: Investigation record
                    API-->>UI: Investigation result
                    UI-->>User: Display investigation report
                else Invalid response
                    AI-->>API: Response validation error
                    API-->>UI: HTTP 502
                    UI-->>User: Display investigation error
                end

            else AI service unavailable or not configured
                AI-->>API: AI service error
                API-->>UI: HTTP 503
                UI-->>User: Display service unavailable message
            end

        else Incident not found
            DB-->>API: No matching incident
            API-->>UI: HTTP 404
            UI-->>User: Display incident not found
        end

    else User cancels investigation
        UI-->>User: No AI request submitted
    end

    Note over User,UI: Troubleshooting remains human-controlled
    Note over AI,G: AI-generated root causes are hypotheses
    Note over AR,DB: Saved reports can be retrieved without new AI requests
```

## Evidence Sources

| Evidence Source | Information Collected |
|---|---|
| Incident record | Incident ID, affected resource, severity and threshold |
| Infrastructure metrics | Current CPU, memory and disk utilization |
| Historical metrics | Previous resource utilization observations |
| Process information | Resource-intensive processes and process IDs |
| Application logs | Log-derived evidence and severity information |
| Evidence metadata | Availability and limitations of collected evidence |

## Structured Investigation Output

The AI investigation report includes:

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

## Investigation Lifecycle

1. The user selects an existing incident.
2. The user explicitly requests and confirms an investigation.
3. The backend retrieves the incident.
4. Available operational evidence is collected.
5. Selected evidence is submitted to the configured Gemini model.
6. The response is validated against a structured schema.
7. The investigation report is persisted in SQLite.
8. The frontend displays the saved report.
9. The user reviews the recommendations and decides what action to take.

## Error Handling

| Condition | Handling |
|---|---|
| Incident does not exist | HTTP 404 |
| Gemini credentials not configured | HTTP 503 |
| AI provider temporarily unavailable | HTTP 503 |
| Invalid AI response | HTTP 502 |
| Evidence collection failure | HTTP 500 |
| Unexpected investigation failure | HTTP 500 |

The AI engine includes bounded retry handling for selected
temporary provider errors.

## AI Investigation History

Previously generated investigations are stored in SQLite and
can be retrieved through dedicated REST endpoints.

| Method | Endpoint |
|---|---|
| POST | `/incidents/{incident_id}/analyze` |
| GET | `/incidents/{incident_id}/analyses` |
| GET | `/incidents/{incident_id}/analyses/latest` |
| GET | `/analyses` |
| GET | `/analyses/stats` |
| GET | `/analyses/{analysis_id}` |

Retrieving previously saved reports does not require another
Gemini API request.

## Responsible AI and Security Boundaries

- AI investigations are initiated explicitly by the user.
- Gemini credentials are excluded from version control.
- Selected process names, process IDs, metrics and evidence
  metadata may be transmitted to the AI provider.
- Raw application logs are not submitted to Gemini.
- AI-generated root causes are potential explanations,
  not independently verified diagnoses.
- Evidence coverage does not represent model confidence.
- AI recommendations are not executed automatically.
- Users remain responsible for evaluating recommendations.
- Gemini usage is subject to provider quotas and billing settings.
- Authentication and role-based access control are not
  implemented in this release.

## Design Benefits

- Context-aware incident investigation
- Structured and validated AI responses
- Evidence-driven troubleshooting recommendations
- Persistent investigation history
- Reduced repeated AI requests through saved reports
- Separation of observed facts and potential root causes
- Human-controlled operational decisions

---

DevOps Copilot AI v1.0.0