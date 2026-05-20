# IntelliSOC - Project Overview & Status

This document provides a comprehensive overview of the **IntelliSOC** project, its current state, architecture, and technology stack.

## 📌 Project Overview
**IntelliSOC** is an AI-driven Threat Detection & Simulation Engine. It is designed to ingest high volumes of security logs (network, endpoint, application), normalize them, correlate threats across multiple layers in real-time, and present alerts via an interactive Security Operations Center (SOC) dashboard.

The system also includes a robust **Simulation Engine** capable of generating synthetic attack scenarios (like SSH Brute Force, Lateral Movement, C2 Beaconing, and Data Exfiltration) to test the detection capabilities.

---

## 🛠️ Technology Stack
- **Backend:** Python 3.11+, FastAPI (for high-performance async APIs)
- **Frontend:** React.js, Vite, Recharts (for real-time dashboarding)
- **Database:** MongoDB (handles flexible schemas for heterogeneous logs)
- **Streaming & Real-time:** WebSockets (FastAPI + React Integration)
- **ML & Correlation:** Scikit-learn, Custom Rule-based Correlators, SHAP for explainability
- **Deployment:** Docker & Docker Compose

---

## 🚀 What is Working Now (Current Status)

The core architecture is fully scaffolded and many of the critical layers are operational:

1. **Backend Infrastructure:**
   - The FastAPI application is fully set up with routers for ingestion, alerts, simulation, and dashboard metrics.
   - Real-time WebSocket connection is active (`/ws/simulation` and `/ws/alerts`).
   - A newly added `main.py` at the root directory makes it easy to spin up the local server seamlessly.

2. **Simulation Engine (`app/services/simulation/`):**
   - The engine is capable of simulating distinct attack profiles.
   - Attack generators and profiles are set up (`engine.py`, `profiles.py`, `generators/`).

3. **Detection & Correlation Pipeline (`app/services/detection/`):**
   - **Normalizer:** Ingests raw logs from different layers and maps them to a unified schema.
   - **Correlator:** Evaluates cross-layer activities to boost confidence scores (e.g., matching a network flow with a suspicious application log).
   - **Reasoning Engine:** Maps detections to MITRE ATT&CK techniques and generates human-readable explanations.

4. **Frontend Dashboard:**
   - The Vite-based React app is active, equipped with various UI components to visualize Threat Graphs, Alert Feeds, and execute Playbooks dynamically.

5. **Containerization:**
   - `docker-compose.yml` is correctly configured to run MongoDB, the Backend, and the Frontend in unified containers for a one-click setup.

---

## ✨ Core Features

| Feature | Description | Status |
| :--- | :--- | :--- |
| **High-Speed Ingestion** | Handles 500+ events/sec via FastAPI async queues. | Active |
| **3-Layer Correlation** | Analyzes correlations between Network, Endpoint, and App layers. | Active |
| **Simulated Attacks** | Generates realistic synthetic threat data like Brute Force, Lateral Movement, and C2 beacons. | Active |
| **MITRE Mapping** | Maps identified threats directly to MITRE ATT&CK tactics (e.g., T1110, T1041). | Active |
| **Real-Time SOC Dashboard** | Pushes live alerts and incident feeds directly to the React frontend via WebSockets. | Active |
| **Dynamic Playbooks** | Generates automated response steps and containment actions based on threat type. | Active |

---

## 📂 Project Structure

```text
intelliSOC/
├── backend/                   # Python FastAPI Backend
│   ├── app/
│   │   ├── routers/           # API endpoints (ingestion, alerts, simulation)
│   │   ├── services/
│   │   │   ├── detection/     # Correlator, Normalizer, Reasoning logic
│   │   │   ├── simulation/    # Attack engine and profiles
│   │   ├── models/            # MongoDB Schemas
│   │   └── main.py            # FastAPI Entry Point
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                  # React & Vite Frontend
│   ├── src/
│   │   ├── components/        # React UI components (Dashboard, Feed)
│   │   └── services/          # API & WebSocket client
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml         # Container Orchestration
├── main.py                    # Root wrapper script to start the Backend
└── README.md                  # Detailed Setup Guide
```

## 🔍 Recent Actions & Next Steps
- **Recent Action:** Created a root-level `main.py` wrapper script to easily start the backend using the virtual environment without needing manual activation.
- *(Note: Ensure you are in the root `intelliSOC` directory, not the `backend/` directory, when running `python main.py`).*
- **Next Steps:** You can now run `python main.py` from the main project root to start the backend, and view the frontend at `http://localhost:5173`. You can also test the system by initiating attack simulations via the frontend dashboard.
