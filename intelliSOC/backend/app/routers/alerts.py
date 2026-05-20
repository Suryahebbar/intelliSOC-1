"""
Alerts Router - Get and manage threat alerts
"""
from fastapi import APIRouter
from typing import List, Dict, Any, Optional
from datetime import datetime

router = APIRouter()

# In-memory storage for simulation alerts (Stage 1)
alerts_buffer: List[Dict[str, Any]] = []


@router.get("/")
async def get_alerts(limit: int = 50, category: Optional[str] = None):
    """Get recent alerts"""
    filtered = alerts_buffer
    if category:
        filtered = [a for a in filtered if a.get("threat_category") == category]
    
    return {"alerts": filtered[-limit:], "total": len(filtered)}


@router.get("/{alert_id}")
async def get_alert(alert_id: str):
    """Get specific alert details"""
    for alert in alerts_buffer:
        if alert.get("alert_id") == alert_id:
            return alert
    return {"error": "Alert not found"}


@router.post("/clear")
async def clear_alerts():
    """Clear all alerts (for simulation reset)"""
    alerts_buffer.clear()
    return {"status": "cleared"}
