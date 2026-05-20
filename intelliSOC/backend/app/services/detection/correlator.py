"""
Cross-Layer Correlation Engine
Correlates events across network, endpoint, and application layers
to produce high-confidence incidents
"""
from typing import Dict, List, Any
from datetime import datetime
from collections import defaultdict


class CorrelationEngine:
    """
    Tracks events per source IP per attack type.
    When the same suspicious IP appears in 2+ layers,
    confidence is boosted and a correlated incident is fired.
    """

    def __init__(self):
        # ip -> {layer -> [events]}
        self._ip_layer_map: Dict[str, Dict[str, List[Dict]]] = defaultdict(lambda: defaultdict(list))
        # attack_type -> [events across layers]
        self._attack_events: Dict[str, List[Dict]] = defaultdict(list)

    def ingest(self, event: Dict[str, Any], attack_type: str) -> Dict[str, Any] | None:
        """
        Ingest a normalized event. Returns a correlated incident dict
        if cross-layer correlation is detected, else None.
        """
        src_ip = event.get("source_ip") or event.get("src_ip")
        layer = event.get("layer", "unknown")

        if src_ip:
            self._ip_layer_map[src_ip][layer].append(event)
            layers_seen = set(self._ip_layer_map[src_ip].keys())

            # Cross-layer correlation: same IP in 2+ layers
            if len(layers_seen) >= 2:
                return self._build_incident(src_ip, layers_seen, attack_type, event)

        self._attack_events[attack_type].append(event)
        return None

    def _build_incident(
        self,
        src_ip: str,
        layers: set,
        attack_type: str,
        triggering_event: Dict
    ) -> Dict[str, Any]:
        """Build a correlated incident from multi-layer evidence"""
        
        # Confidence boost: more layers = higher confidence
        base_confidence = triggering_event.get("confidence", 0.75)
        layer_bonus = (len(layers) - 1) * 0.08
        final_confidence = min(0.99, base_confidence + layer_bonus)

        layer_list = sorted(layers)
        
        return {
            "incident_id": f"INC-{attack_type[:3].upper()}-{src_ip.replace('.', '')}",
            "timestamp": datetime.utcnow().isoformat(),
            "attack_type": attack_type,
            "source_ip": src_ip,
            "layers_involved": layer_list,
            "confidence": round(final_confidence, 2),
            "severity": self._escalate_severity(triggering_event.get("severity", "medium"), len(layers)),
            "description": (
                f"Cross-layer correlation detected: {attack_type.replace('_', ' ').title()} "
                f"from {src_ip} observed across {', '.join(layer_list)} layers simultaneously"
            ),
            "is_correlated": True,
            "triggering_event": triggering_event
        }

    def _escalate_severity(self, base: str, num_layers: int) -> str:
        """Escalate severity when multiple layers confirm the same threat"""
        order = ["info", "low", "medium", "high", "critical"]
        idx = order.index(base.lower()) if base.lower() in order else 2
        escalated_idx = min(len(order) - 1, idx + (num_layers - 1))
        return order[escalated_idx].capitalize()

    def reset(self):
        self._ip_layer_map.clear()
        self._attack_events.clear()


# Singleton
correlator = CorrelationEngine()