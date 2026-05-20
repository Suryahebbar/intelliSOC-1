from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import json
import asyncio
from app.config import settings
from app.core.manager import sim_manager
from app.core.messaging import bus
from app.websocket.handler import alert_handler
from app.routers import simulation, ingestion, alerts, dashboard

# Ingestion Services
from app.services.ingestion.packet_sniffer import PacketSniffer
from app.services.ingestion.event_log_monitor import EventLogMonitor

from app.core.ingestion_queue import ingestion_queue

async def validate_dependencies():
    """Verify that all native dependencies are available"""
    print("🔍 Validating Native Dependencies...")
    
    # 1. Check MongoDB
    try:
        from pymongo import MongoClient
        client = MongoClient(settings.MONGO_URL, serverSelectionTimeoutMS=2000)
        client.admin.command('ping')
        print("  ✅ MongoDB: Connected")
    except Exception as e:
        print(f"  ❌ MongoDB: Failed ({e})")

    # 2. Check Redis / Lite Mode Fallback
    try:
        import redis.asyncio as redis
        r = redis.from_url(settings.REDIS_URL)
        await r.ping()  # type: ignore
        print("  ✅ Redis: Connected (Full Mode)")
        bus.use_redis = True
    except Exception:
        print("  ℹ️  Redis: Unavailable. Using Lite Mode (Local Queue)")
        bus.use_redis = False

    # 3. Check Npcap (for Scapy)
    if settings.MODE == "real-time":
        try:
            from scapy.all import conf # type: ignore
            # On Windows, Scapy needs Npcap/WinPcap
            import scapy.arch.windows # type: ignore
            if len(scapy.arch.windows.get_windows_if_list()) > 0:
                print("  ✅ Npcap: Detected (Live Sniffing Ready)")
            else:
                print("  ⚠️  Npcap: Not found or no interfaces. Live Sniffing may fail.")
        except Exception as e:
            print(f"  ❌ Npcap/Scapy Check: Failed ({e})")

    print("-" * 50)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    print("=" * 50)
    print(f"🚀 {settings.APP_NAME} v{settings.VERSION} - NATIVE STARTUP")
    print("=" * 50)
    
    # Validate dependencies
    await validate_dependencies()
    
    # Connect to the messaging bus
    await bus.connect()
    
    # Start the background listener for alerts
    asyncio.create_task(alert_handler.listen_to_bus())

    # Start the ingestion queue processor
    asyncio.create_task(ingestion_queue.start_processing())

    # Start Real-Time Ingestion if enabled
    if settings.MODE == "real-time":
        # Start Packet Sniffer
        try:
            sniffer = PacketSniffer()
            sniffer.start()
            app.state.sniffer = sniffer
        except Exception as e:
            print(f"⚠️ Could not start Packet Sniffer: {e}")

        # Start Event Log Monitor
        try:
            event_monitor = EventLogMonitor()
            event_monitor.start()
            app.state.event_monitor = event_monitor
        except Exception as e:
            print(f"⚠️ Could not start Event Log Monitor: {e}")

    yield
    
    # Cleanup
    print("🛑 Shutting down...")
    if hasattr(app.state, "sniffer"):
        app.state.sniffer.stop()
    if hasattr(app.state, "event_monitor"):
        app.state.event_monitor.stop()


app = FastAPI(
    title=settings.APP_NAME,
    description="Real-time threat detection with Native Windows 11 Support",
    version=settings.VERSION,
    lifespan=lifespan
)

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # More permissive for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(simulation.router, prefix="/simulate", tags=["Simulation"])
app.include_router(ingestion.router, prefix="/ingest", tags=["Ingestion"])
app.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])
app.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "version": "2.0.0",
        "mode": "Lite" if not bus.use_redis else "Redis",
        "timestamp": datetime.utcnow().isoformat()
    }


@app.websocket("/ws/simulation")
async def combined_websocket(websocket: WebSocket):
    """Unified WebSocket for Simulation status, Alerts, and Live Logs"""
    await websocket.accept() # Accept once here
    await sim_manager.connect(websocket)
    await alert_handler.connect(websocket)
    
    try:
        while True:
            # Handle incoming messages
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_json({"type": "pong"})
                continue
                
            msg = json.loads(data)
            if msg.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
            elif msg.get("type") == "set_speed":
                speed = msg.get("speed", 1.0)
                sim_manager.set_speed(speed)
                await sim_manager.send_status("speed_changed")

    except WebSocketDisconnect:
        sim_manager.disconnect(websocket)
        alert_handler.disconnect(websocket)
    except Exception as e:
        print(f"Combined WS error: {e}")
        sim_manager.disconnect(websocket)
        alert_handler.disconnect(websocket)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)