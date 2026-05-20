# AI-Driven Threat Detection & Simulation Engine
## Architecture Document

### System Overview
```
┌─────────────────────────────────────────────────────────────────────────┐
│                         THREAT DETECTION ENGINE                        │
├─────────────────────────────────────────────────────────────────────────┤
│  Layer 1: INGESTION & NORMALIZATION (500+ events/sec)                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                    │
│  │  Network    │  │  Endpoint   │  │ Application │                    │
│  │   Logs      │  │    Logs     │  │    Logs     │                    │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘                    │
│         │                │                │                             │
│         └────────────────┼────────────────┘                             │
│                          ▼                                             │
│              ┌─────────────────────┐                                   │
│              │  Stream Processor   │  ← Thread pool, backpressure      │
│              │   + Normalizer      │                                   │
│              └──────────┬──────────┘                                   │
│                         ▼                                              │
│              ┌─────────────────────┐                                   │
│              │  Unified Schema     │  ← Common event format            │
│              └─────────────────────┘                                   │
├─────────────────────────────────────────────────────────────────────────┤
│  Layer 2: DETECTION & CLASSIFICATION                                    │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │              Real-time Detection Pipeline                     │      │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌─────────┐│      │
│  │  │  Brute     │  │  Lateral   │  │  Data      │  │   C2    ││      │
│  │  │  Force     │  │  Movement  │  │  Exfil     │  │ Beacon  ││      │
│  │  │  Detector  │  │  Detector  │  │  Detector  │  │ Detector││      │
│  │  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └────┬────┘│      │
│  │        └────────────────┴───────────────┴──────────────┘     │      │
│  │                         │                                     │      │
│  │                         ▼                                     │      │
│  │              ┌─────────────────────┐                         │      │
│  │              │  Cross-Layer        │  ← Correlates signals    │      │
│  │              │  Correlator         │    across layers         │      │
│  │              └──────────┬──────────┘                         │      │
│  └─────────────────────────┼────────────────────────────────────┘      │
│                            ▼                                           │
│              ┌─────────────────────┐                                   │
│              │  Confidence Scoring │  ← ML + rule-based scoring         │
│              │  + Severity (L/M/H/C)│                                   │
│              └─────────────────────┘                                   │
├─────────────────────────────────────────────────────────────────────────┤
│  Layer 3: EXPLAINABILITY                                                │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  • MITRE ATT&CK Mapping (Tactic + Technique IDs)             │      │
│  │  • Natural Language Reasoning                                │      │
│  │  • Evidence Trail (which signals triggered detection)        │      │
│  │  • False Positive Indicators                                 │      │
│  └──────────────────────────────────────────────────────────────┘      │
├─────────────────────────────────────────────────────────────────────────┤
│  Layer 4: SIMULATION & PLAYBOOKS                                        │
│  ┌─────────────────┐    ┌─────────────────────────────────────────┐     │
│  │  Attack Sim     │    │  Dynamic Playbook Generator            │     │
│  │  Engine         │───→│  • Response steps based on threat type │     │
│  │  (self-test)    │    │  • Priority ordering                     │     │
│  │                 │    │  • Containment actions                   │     │
│  └─────────────────┘    └─────────────────────────────────────────┘     │
├─────────────────────────────────────────────────────────────────────────┤
│  Layer 5: SOC DASHBOARD                                                  │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  • Live incident feed with drill-down                        │      │
│  │  • Threat timeline visualization                             │      │
│  │  • Kill chain progression                                    │      │
│  │  • One-click playbook execution                              │      │
│  └──────────────────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Technology Stack

| Component | Technology | Reason |
|-----------|-----------|--------|
| **Backend** | FastAPI (Python 3.11) | Async native, automatic API docs, high performance |
| **Streaming** | Asyncio + FastAPI WebSockets | Handles 500+ events/sec, real-time push |
| **ML/AI** | Scikit-learn + SHAP | Explainable models, feature importance |
| **Detection** | Rule-based + Statistical + Isolation Forest | Hybrid approach for adversarial robustness |
| **Data Store** | MongoDB | Flexible schema for heterogeneous logs, fast queries |
| **Frontend** | React + Recharts + Socket.io-client | Modern SPA, live threat visualization |
| **Simulation** | Faker + Custom generators | Synthetic attack scenarios |

---

## Detection Methods by Threat Category

### 1. Brute Force / Credential Stuffing
**Signals:** Application logs (failed auth), Network (connection patterns)
```
Detection: >5 failed logins from same src_ip within 60 seconds
OR distributed attempts sharing user_agent pattern
Severity: Medium (single IP) → High (distributed)
MITRE: T1110 (Brute Force)
```

### 2. Lateral Movement
**Signals:** Network (internal flows), Endpoint (process parent/child)
```
Detection: New internal connections between previously non-communicating hosts
OR process spawning from network-facing service
Severity: High
MITRE: T1021 (Remote Services)
```

### 3. Data Exfiltration
**Signals:** Network (outbound bytes), Application (large payloads)
```
Detection: Outbound transfer >10MB to external IP with low historical baseline
OR burst of API requests with large responses to unusual geolocation
Severity: High (standard) → Critical (>100MB or sensitive file patterns)
FP Filter: Admin bulk transfers (known admin IPs, off-hours flag)
MITRE: T1041 (Exfiltration Over C2 Channel)
```

### 4. C2 Beaconing
**Signals:** Network (periodic small flows), Application (API polling)
```
Detection: Regular intervals (jitter < 5%) to same external IP
AND low byte count (<1KB) with long duration connections
Severity: High
MITRE: T1071 (Application Layer Protocol)
```

---

## Cross-Layer Correlation Rules

| Layer Combination | Correlation Logic | Confidence Boost |
|------------------|-------------------|------------------|
| Network + Endpoint | Network flow matches process owner | +30% |
| Application + Network | HTTP 401s → network connection to new IP | +40% |
| All 3 Layers | Failed auth → new process → network beacon | +50% |

---

## Data Generation Strategy

### Datasets
- **Benign baseline:** CICIDS2017 Thursday (normal traffic)
- **Attack scenarios:** Self-generated synthetic attacks

### Synthetic Attack Scenarios (Running Simultaneously)
1. **SSH Brute Force:** 50 attempts/min from 5 IPs, distributed
2. **C2 Beacon:** 5 min intervals, 200 bytes, external IP 185.220.101.45
3. **Data Exfil:** 50MB transfer via DNS tunneling simulation
4. **Lateral Movement:** SMB connections across internal /16 subnet

### False Positive Scenario
- **Legitimate Admin:** Bulk backup transfer (100MB) from known admin IP 10.0.0.5 during maintenance window

---

## File Structure

```
intelliSOC/
├── backend/                   # FastAPI Backend
│   ├── app/
│   │   ├── main.py            # FastAPI app entry
│   │   ├── config.py          # Settings & MongoDB connection
│   │   ├── routers/
│   │   │   ├── ingestion.py   # Event ingestion endpoints
│   │   │   ├── alerts.py      # Alert CRUD + WebSocket
│   │   │   ├── dashboard.py   # Stats & metrics
│   │   │   └── simulation.py  # Attack simulation control
│   │   ├── services/
│   │   │   ├── ingestion/
│   │   │   │   ├── normalizer.py
│   │   │   │   └── stream_processor.py
│   │   │   ├── detection/
│   │   │   │   ├── brute_force.py
│   │   │   │   ├── lateral_movement.py
│   │   │   │   ├── data_exfiltration.py
│   │   │   │   ├── c2_beacon.py
│   │   │   │   └── correlator.py
│   │   │   ├── explainability/
│   │   │   │   ├── mitre_mapper.py
│   │   │   │   └── reasoner.py
│   │   │   └── simulation/
│   │   │       ├── attack_generator.py
│   │   │       └── playbook_engine.py
│   │   └── models/
│   │       ├── event.py       # MongoDB event schema
│   │       └── alert.py       # MongoDB alert schema
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                  # React Frontend
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── AlertFeed.jsx
│   │   │   ├── ThreatGraph.jsx
│   │   │   └── PlaybookViewer.jsx
│   │   └── services/
│   │       └── api.js         # API + WebSocket client
│   ├── package.json
│   └── Dockerfile
├── data_generators/         # Standalone generators
│   ├── network_generator.py
│   ├── endpoint_generator.py
│   └── application_generator.py
└── docker-compose.yml       # MongoDB + Backend + Frontend
```

---

## Key Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| Ingestion throughput | 500+ events/sec | Load test with burst |
| Detection latency | <100ms | Time from event → alert |
| Cross-layer correlation | <500ms | Multi-signal correlation |
| Dashboard update | Real-time | WebSocket push |
| False positive rate | <5% | On synthetic FP scenario |

---

## Project Deliverables

1. **Working System:**
   - 3-layer ingestion (network, endpoint, application)
   - 4 threat category detectors
   - Cross-layer correlation
   - Real-time dashboard

2. **Demo Scenarios:**
   - 2+ simultaneous active attacks
   - 1 false positive (admin bulk transfer)
   - MITRE technique mapping display

3. **Documentation:**
   - Architecture diagram (this doc)
   - Detection methodology
   - Screenshot of dashboard

4. **Presentation:**
   - Problem → Solution → Demo flow
   - Technical differentiators
   - SOC analyst value proposition
