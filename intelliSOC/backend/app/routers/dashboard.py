"""
Dashboard Router - Stats and metrics
"""
from fastapi import APIRouter
from typing import Dict, Any
from datetime import datetime, timedelta

router = APIRouter()


@router.get("/stats")
async def get_dashboard_stats():
    """Get dashboard statistics"""
    return {
        "events_per_second": 0,
        "total_events": 0,
        "active_threats": 0,
        "alerts_today": 0,
        "timestamp": datetime.utcnow().isoformat()
    }


@router.get("/timeline")
async def get_threat_timeline():
    """Get threat timeline data"""
    return {
        "timeline": [],
        "timestamp": datetime.utcnow().isoformat()
    }
