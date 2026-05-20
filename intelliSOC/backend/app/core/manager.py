from typing import List, Dict, Any
from fastapi import WebSocket

class SimulationManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.simulation_task = None
        self.current_simulation = None
        self.speed_multiplier = 1.0
    
    async def connect(self, websocket: WebSocket):
        self.active_connections.append(websocket)
    
    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
    
    async def broadcast(self, message: Dict[str, Any]):
        disconnected = []
        for conn in self.active_connections:
            try:
                await conn.send_json(message)
            except:
                disconnected.append(conn)
        for conn in disconnected:
            self.disconnect(conn)
    
    def set_speed(self, speed: float):
        self.speed_multiplier = speed
    
    async def send_log(self, log: Dict[str, Any]):
        await self.broadcast({"type": "log", "data": log})
    
    async def send_alert(self, alert: Dict[str, Any]):
        await self.broadcast({"type": "alert", "data": alert})
    
    async def send_status(self, status: str, progress: float = 0, **kwargs):
        await self.broadcast({
            "type": "status",
            "data": {"status": status, "progress": progress, "speed": self.speed_multiplier, **kwargs}
        })

sim_manager = SimulationManager()