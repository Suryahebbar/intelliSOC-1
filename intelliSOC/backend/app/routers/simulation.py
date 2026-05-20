"""
Simulation Router - Start, stop, and control attack simulations
"""
from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel
from typing import List
from datetime import datetime

from app.core.manager import sim_manager
from app.services.simulation.engine import SimulationEngine
from app.services.simulation.profiles import ATTACK_PROFILES

router = APIRouter()
sim_engine = SimulationEngine(sim_manager)


class StartSimulationRequest(BaseModel):
    attack_type: str
    speed: float = 1.0


class SpeedUpdateRequest(BaseModel):
    speed: float


class ComboSimulationRequest(BaseModel):
    attack_types: List[str]
    speed: float = 1.0


@router.get("/profiles")
async def get_attack_profiles():
    """Get all available attack simulation profiles"""
    return {
        "profiles": [
            {
                "id": key,
                "name": profile["name"],
                "description": profile["description"],
                "duration_seconds": profile["duration_seconds"],
                "mitre": profile["mitre"],
                "icon": profile.get("icon", "🎯"),
                "indicators": profile.get("indicators", [])
            }
            for key, profile in ATTACK_PROFILES.items()
        ]
    }


@router.post("/start")
async def start_simulation(request: StartSimulationRequest, background_tasks: BackgroundTasks):
    """Start a new attack simulation"""
    if request.attack_type not in ATTACK_PROFILES:
        raise HTTPException(status_code=400, detail=f"Unknown attack type: {request.attack_type}")

    if sim_engine.is_running:
        raise HTTPException(status_code=409, detail="Simulation already running. Stop it first.")

    sim_manager.set_speed(request.speed)
    background_tasks.add_task(sim_engine.run_simulation, request.attack_type)

    return {
        "status": "started",
        "attack_type": request.attack_type,
        "speed": request.speed,
        "timestamp": datetime.utcnow().isoformat()
    }


@router.post("/start-combo")
async def start_combo_simulation(request: ComboSimulationRequest, background_tasks: BackgroundTasks):
    """Start multiple simultaneous attack simulations"""
    valid = list(ATTACK_PROFILES.keys()) + ["false_positive"]
    for at in request.attack_types:
        if at not in valid:
            raise HTTPException(status_code=400, detail=f"Unknown attack type: {at}")

    if sim_engine.is_running:
        raise HTTPException(status_code=409, detail="Simulation already running.")

    sim_manager.set_speed(request.speed)
    background_tasks.add_task(sim_engine.run_combo, request.attack_types)

    return {
        "status": "started",
        "attack_types": request.attack_types,
        "speed": request.speed,
        "timestamp": datetime.utcnow().isoformat()
    }


@router.post("/stop")
async def stop_simulation():
    """Stop the current simulation"""
    if not sim_engine.is_running:
        return {"status": "not_running"}

    sim_engine.stop()
    await sim_manager.send_status("stopped")

    return {"status": "stopped", "timestamp": datetime.utcnow().isoformat()}


@router.post("/pause")
async def pause_simulation():
    """Pause the current simulation"""
    if not sim_engine.is_running:
        raise HTTPException(status_code=400, detail="No simulation running")

    sim_engine.pause()
    await sim_manager.send_status("paused")

    return {"status": "paused"}


@router.post("/resume")
async def resume_simulation():
    """Resume a paused simulation"""
    if not sim_engine.is_paused:
        raise HTTPException(status_code=400, detail="Simulation not paused")

    sim_engine.resume()
    await sim_manager.send_status("running")

    return {"status": "resumed"}


@router.post("/speed")
async def update_speed(request: SpeedUpdateRequest):
    """Update simulation speed"""
    sim_manager.set_speed(request.speed)
    sim_engine.speed = request.speed
    await sim_manager.send_status("speed_changed", speed=request.speed)

    return {"status": "updated", "speed": request.speed}


@router.get("/status")
async def get_simulation_status():
    """Get current simulation status"""
    return {
        "is_running": sim_engine.is_running,
        "is_paused": sim_engine.is_paused,
        "current_attack": sim_engine.current_attack,
        "progress": sim_engine.progress,
        "speed": sim_manager.speed_multiplier,
        "timestamp": datetime.utcnow().isoformat()
    }