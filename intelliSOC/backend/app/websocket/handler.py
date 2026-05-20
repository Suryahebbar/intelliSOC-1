import asyncio
from fastapi import WebSocket, WebSocketDisconnect
from app.core.messaging import bus
import json

class AlertWebSocketHandler:
    """
    Handles WebSocket connections for real-time alerts.
    Subscribes to the MessagingBus and pushes to connected clients.
    """
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        self.active_connections.append(websocket)
        print(f"📡 New SOC Analyst connected. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)

    async def broadcast(self, message: dict):
        """Broadcasts to all connected WebSockets"""
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection)

    async def bus_callback(self, channel: str, message: any):
        """Callback for the MessagingBus (Lite Mode)"""
        if channel.startswith("raw_logs"):
            await self.broadcast({"type": "log", "data": message})
        else:
            # Assume it's an alert or incident
            await self.broadcast({"type": "alert", "data": message})

    async def listen_to_bus(self):
        """
        Background task to listen to Redis/Local bus and broadcast alerts.
        """
        # For Lite Mode, we register a callback
        bus.subscribe(self.bus_callback)
        
        # For Redis Mode, we would have a loop here
        if bus.use_redis:
            ps = await bus.get_redis_pubsub()
            if ps:
                await ps.psubscribe("alerts", "raw_logs/*")
                async for message in ps.listen():
                    if message["type"] in ("message", "pmessage"):
                        channel = message.get("channel", "")
                        data = json.loads(message["data"])
                        if channel.startswith("raw_logs"):
                            await self.broadcast({"type": "log", "data": data})
                        else:
                            await self.broadcast({"type": "alert", "data": data})

alert_handler = AlertWebSocketHandler()
