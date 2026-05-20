"""
Simulation Engine - Multi-simulation with cross-layer correlation,
normalized events, throughput handling, and AI reasoning
"""
from app.routers.alerts import alerts_buffer
from app.services.detection.normalizer import normalize
from app.services.detection.correlator import correlator
from app.services.detection.reasoning import generate_reasoning
import asyncio
from typing import Optional, Dict, Any, List
from datetime import datetime
from collections import deque
import random

from app.services.simulation.profiles import ATTACK_PROFILES
from app.services.simulation.generators.brute_force_gen import BruteForceGenerator
from app.services.simulation.generators.c2_beacon_gen import C2BeaconGenerator
from app.services.simulation.generators.lateral_movement_gen import LateralMovementGenerator
from app.services.simulation.generators.data_exfil_gen import DataExfilGenerator
from app.services.simulation.generators.false_positive_gen import FalsePositiveGenerator


# Throughput limiter — max events per second broadcast to frontend
MAX_EVENTS_PER_SECOND = 50


class SimulationEngine:
    """Manages single and multi-attack simulations"""

    def __init__(self, sim_manager):
        self.sim_manager = sim_manager
        self.is_running = False
        self.is_paused = False
        self.current_attack: Optional[str] = None
        self.active_attacks: List[str] = []
        self.progress = 0.0
        self.speed = 1.0
        self._pause_event = asyncio.Event()
        self._pause_event.set()

        self.generators = {
            "brute_force": BruteForceGenerator(),
            "c2_beacon": C2BeaconGenerator(),
            "lateral_movement": LateralMovementGenerator(),
            "data_exfiltration": DataExfilGenerator(),
            "false_positive": FalsePositiveGenerator()
        }

    async def run_simulation(self, attack_type: str):
        """Run a single attack simulation"""
        await self._execute([attack_type])

    async def run_combo(self, attack_types: List[str]):
        """Run multiple attacks simultaneously"""
        await self._execute(attack_types)

    async def _execute(self, attack_types: List[str]):
        """Core execution engine for one or more attacks"""
        self.is_running = True
        self.is_paused = False
        self.active_attacks = attack_types
        self.current_attack = attack_types[0]
        self.progress = 0.0
        self._pause_event.set()
        correlator.reset()

        await self.sim_manager.send_status("starting", progress=0)

        # Merge and interleave events from all attack types
        all_events = []
        
        # 1. Generate normal noise first
        num_normal = 5
        normal_msgs = [
            ("network", "Allowed traffic on port 443", "info"),
            ("application", "Successful user login (standard user)", "info"),
            ("endpoint", "Routine system scan completed", "info"),
            ("network", "DNS query for windowsupdate.com resolved", "info"),
            ("endpoint", "Service 'wuauserv' running normally", "info"),
            ("application", "Routine background job finished", "info"),
        ]
        
        for i in range(num_normal):
            layer, msg, sev = random.choice(normal_msgs)
            event = {
                "timestamp": float(i),
                "layer": layer,
                "type": "normal_activity",
                "src_ip": f"10.0.1.{random.randint(10, 50)}",
                "dst_ip": "8.8.8.8",
                "message": msg,
                "severity": sev,
                "delay": 1.0,
            }
            all_events.append((event, "normal"))

        for at in attack_types:
            generator = self.generators.get(at)
            if not generator:
                continue
            profile_key = at if at != "false_positive" else "data_exfiltration"
            base_duration = ATTACK_PROFILES.get(profile_key, {}).get("duration_seconds", 90)
            events = generator.generate_events(base_duration)
            for e in events:
                # Shift attack logs to happen after normal logs
                e["timestamp"] = e.get("timestamp", 0) + num_normal
                all_events.append((e, at))

        # Sort by timestamp for realistic interleaving
        all_events.sort(key=lambda x: x[0].get("timestamp", 0))
        total = len(all_events)

        await self.sim_manager.send_status("running", progress=0)

        # Throughput bucket — rate limiter
        event_bucket = deque()

        try:
            for i, (event, attack_type) in enumerate(all_events):
                if not self.is_running:
                    break

                await self._pause_event.wait()

                # Rate limiting: track events in last second
                now = asyncio.get_event_loop().time()
                event_bucket.append(now)
                while event_bucket and event_bucket[0] < now - 1.0:
                    event_bucket.popleft()

                if len(event_bucket) > MAX_EVENTS_PER_SECOND:
                    # Throttle: batch remaining events this second
                    await asyncio.sleep(0.02)

                # Delay handling
                if event.get("delay", 0) > 0:
                    adjusted_delay = event["delay"] / self.speed
                    await asyncio.sleep(adjusted_delay)

                # Normalize event
                normalized = normalize(event, event.get("layer", "network"), attack_type)
                norm_dict = normalized.to_dict()

                # Send normalized log
                await self.sim_manager.send_log(norm_dict)

                # Cross-layer correlation check
                correlated_incident = correlator.ingest(norm_dict, attack_type)
                if correlated_incident:
                    await self.sim_manager.send_alert({
                        **correlated_incident,
                        "alert_type": "correlated_incident"
                    })

                # Direct alert trigger
                if event.get("trigger_alert"):
                    profile_key = attack_type if attack_type in ATTACK_PROFILES else "data_exfiltration"
                    profile = ATTACK_PROFILES[profile_key]

                    # Generate reasoning context
                    reasoning_context = self._build_reasoning_context(event, attack_type)
                    reasoning = generate_reasoning(
                        "false_positive_exfil" if event.get("is_false_positive") else attack_type,
                        reasoning_context
                    )

                    alert = {
                        "alert_id": f"ALT-{attack_type[:3].upper()}-{i:04d}",
                        "timestamp": datetime.utcnow().isoformat(),
                        "threat_category": attack_type,
                        "severity": profile["severity"],
                        "confidence": event.get("confidence", 0.85),
                        "description": event["message"],
                        "mitre": profile["mitre"],
                        "evidence": [norm_dict],
                        "playbook": profile["playbook"],
                        "reasoning": reasoning["reasoning"],
                        "false_positive_check": reasoning["false_positive_check"],
                        "is_false_positive": reasoning.get("is_false_positive", False),
                        "is_simulated": True
                    }
                    await self.sim_manager.send_alert(alert)
                    alerts_buffer.append(alert)

                # Progress update
                self.progress = (i + 1) / total * 100
                if i % 5 == 0:
                    await self.sim_manager.send_status("running", progress=self.progress)

            await self.sim_manager.send_status("completed", progress=100)

        except Exception as e:
            await self.sim_manager.send_status("error", progress=self.progress)
            print(f"Simulation error: {e}")

        finally:
            self.is_running = False
            self.is_paused = False
            self.current_attack = None
            self.active_attacks = []

    def _build_reasoning_context(self, event: Dict, attack_type: str) -> Dict:
        """Extract context values for reasoning templates"""
        details = event.get("details", {})
        return {
            "src_ip": event.get("src_ip", "unknown"),
            "dst_ip": event.get("dst_ip", "unknown"),
            "dst_domain": details.get("destination", details.get("query", "unknown-domain.xyz")),
            "attempt_count": details.get("attempt_number", 25),
            "interval": 30,
            "data_volume": 150,
            "files_accessed": details.get("files_accessed", 127),
            "rows": details.get("rows_returned", 50000),
            "num_chunks": 15,
            "num_targets": 3,
            "timespan": 30,
            "user": details.get("user", event.get("user", "unknown")),
        }

    def pause(self):
        if self.is_running and not self.is_paused:
            self.is_paused = True
            self._pause_event.clear()

    def resume(self):
        if self.is_running and self.is_paused:
            self.is_paused = False
            self._pause_event.set()

    def stop(self):
        self.is_running = False
        self.is_paused = False
        self._pause_event.set()
        self.progress = 0