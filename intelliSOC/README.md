# IntelliSOC - AI-Driven Threat Detection & Simulation Engine

## Quick Start (Recommended)

### Option 1: Docker Compose (Everything at once)
```bash
# Start all services (MongoDB + Backend + Frontend)
docker-compose up -d

# View logs
docker-compose logs -f

# Stop everything
docker-compose down
```

**Access:**
- Frontend Dashboard: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

---

## Manual Setup (Development)

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB 7.0+

### 1. Start MongoDB
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=intellisoc123 \
  mongo:7.0

# Or use local MongoDB - update connection string in backend/.env
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate
# Activate (Linux/Mac)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Or run with production settings
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

**Backend URLs:**
- API: http://localhost:8000
- API Documentation: http://localhost:8000/docs
- WebSocket: ws://localhost:8000/ws/alerts

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

**Frontend URL:** http://localhost:5173

---

## Development Commands

### Backend
```bash
# Run tests
pytest

# Run tests with coverage
pytest --cov=app --cov-report=html

# Format code
black app/
ruff check app/ --fix

# Type checking
mypy app/

# Load testing (generates 500+ events/sec)
locust -f tests/locustfile.py --host=http://localhost:8000
```

### Frontend
```bash
# Lint
npm run lint

# Build
npm run build
```

---

## Environment Variables

### Backend (.env file in backend/)
```env
MONGODB_URL=mongodb://admin:intellisoc123@localhost:27017/intellisoc?authSource=admin
DEBUG=true
SECRET_KEY=your-secret-key-here
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
MAX_EVENTS_PER_SECOND=1000
```

### Frontend (.env file in frontend/)
```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ingest/network` | Ingest network log |
| POST | `/ingest/endpoint` | Ingest endpoint log |
| POST | `/ingest/application` | Ingest application log |
| POST | `/ingest/batch` | Batch ingest (all layers) |
| GET | `/alerts` | List all alerts |
| GET | `/alerts/{id}` | Get alert details |
| WebSocket | `/ws/alerts` | Real-time alert stream |
| POST | `/simulation/start` | Start attack simulation |
| POST | `/simulation/stop` | Stop simulation |
| GET | `/dashboard/stats` | Dashboard metrics |
| GET | `/dashboard/timeline` | Threat timeline data |

---

## Project Structure

```
intelliSOC/
├── backend/              # FastAPI + MongoDB
│   ├── app/
│   │   ├── main.py      # API entry
│   │   ├── routers/     # API endpoints
│   │   ├── services/    # Detection logic
│   │   └── models/      # Database schemas
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/            # React + Vite
│   ├── src/
│   │   ├── components/  # Dashboard UI
│   │   └── services/    # API client
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml   # One-command startup
└── README.md           # This file
```

---

## Troubleshooting

### Port Already in Use
```bash
# Find and kill process on port 8000
lsof -i :8000  # Mac/Linux
netstat -ano | findstr :8000  # Windows
```

### MongoDB Connection Failed
```bash
# Check MongoDB is running
docker ps | grep mongodb

# Check logs
docker logs mongodb
```

### WebSocket Not Connecting
- Check backend is running: `curl http://localhost:8000/health`
- Check CORS settings in backend `.env`
- Open browser dev tools → Network → WS tab

---

## Features

- [x] 500+ events/sec ingestion
- [x] 3-layer correlation (network, endpoint, application)
- [x] 4 threat category detection
- [x] MITRE ATT&CK mapping
- [x] Real-time WebSocket alerts
- [x] Dynamic playbook generation
- [x] Interactive SOC dashboard
