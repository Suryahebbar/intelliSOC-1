"""
Ingestion Router - For live monitoring mode (Stage 2)
"""
from fastapi import APIRouter, Body
from typing import Dict, Any
from datetime import datetime

router = APIRouter()


@router.post("/network")
async def ingest_network_log(log: Dict[str, Any] = Body(...)):
    """Ingest network flow log"""
    return {"status": "received", "layer": "network", "timestamp": datetime.utcnow().isoformat()}


@router.post("/endpoint")
async def ingest_endpoint_log(log: Dict[str, Any] = Body(...)):
    """Ingest endpoint/process log"""
    return {"status": "received", "layer": "endpoint", "timestamp": datetime.utcnow().isoformat()}


@router.post("/application")
async def ingest_application_log(log: Dict[str, Any] = Body(...)):
    """Ingest HTTP/API log"""
    return {"status": "received", "layer": "application", "timestamp": datetime.utcnow().isoformat()}