"""
Event Normalizer - Converts heterogeneous logs into unified schema
"""
from datetime import datetime
from typing import Dict, Any, Optional
import uuid


class NormalizedEvent:
    """Unified event schema across all layers"""
    
    def __init__(self, raw: Dict[str, Any], layer: str, attack_type: str = None):
        self.event_id = str(uuid.uuid4())[:8]
        self.timestamp = datetime.utcnow().isoformat()
        self.layer = layer  # network | endpoint | application
        self.attack_type = attack_type
        
        # Normalize IP fields
        self.source_ip = raw.get("src_ip") or raw.get("source_ip") or raw.get("srcip")
        self.dest_ip = raw.get("dst_ip") or raw.get("dest_ip") or raw.get("dstip")
        
        # Normalize port fields
        self.source_port = raw.get("src_port") or raw.get("sport")
        self.dest_port = raw.get("dst_port") or raw.get("dport") or raw.get("dst_port")
        
        # Normalize user fields
        self.user = raw.get("user") or raw.get("username") or raw.get("user_id")
        
        # Normalize action/type
        self.event_type = raw.get("type") or raw.get("event_type") or "unknown"
        
        # Message
        self.message = raw.get("message", "")
        self.severity = raw.get("severity", "info")
        
        # Raw details preserved
        self.details = raw.get("details", {})
        
        # Correlation tags — set by correlator
        self.tags: list = []
        self.correlated = False
        self.trigger_alert = raw.get("trigger_alert", False)
        self.confidence = raw.get("confidence", 0.0)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "event_id": self.event_id,
            "timestamp": self.timestamp,
            "layer": self.layer,
            "attack_type": self.attack_type,
            "source_ip": self.source_ip,
            "dest_ip": self.dest_ip,
            "source_port": self.source_port,
            "dest_port": self.dest_port,
            "user": self.user,
            "event_type": self.event_type,
            "message": self.message,
            "severity": self.severity,
            "details": self.details,
            "tags": self.tags,
            "correlated": self.correlated,
            "confidence": self.confidence
        }


def normalize(raw: Dict[str, Any], layer: str, attack_type: str = None) -> NormalizedEvent:
    return NormalizedEvent(raw, layer, attack_type)