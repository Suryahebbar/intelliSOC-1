import threading
import time
from scapy.all import sniff, IP, TCP, UDP, ICMP # type: ignore
from app.core.ingestion_queue import ingestion_queue
from datetime import datetime
import logging

logger = logging.getLogger("intellisoc.sniffer")

class PacketSniffer(threading.Thread):
    """
    Live Network Ingestion v2.0
    Uses Scapy to sniff traffic, normalize it, and push to the ingestion queue.
    """
    def __init__(self, interface=None):
        super().__init__()
        self.interface = interface
        self.running = False
        self.daemon = True
        
        # Statistics
        self.stats = {
            "total_packets": 0,
            "total_bytes": 0,
            "tcp_count": 0,
            "udp_count": 0,
            "icmp_count": 0,
            "other_count": 0
        }
        self.last_stat_log = time.time()

    def packet_callback(self, packet):
        if not self.running:
            return

        if IP in packet:
            self.stats["total_packets"] += 1
            self.stats["total_bytes"] += len(packet)
            
            protocol = "Other"
            src_port = None
            dst_port = None
            
            if TCP in packet:
                protocol = "TCP"
                src_port = packet[TCP].sport
                dst_port = packet[TCP].dport
                self.stats["tcp_count"] += 1
            elif UDP in packet:
                protocol = "UDP"
                src_port = packet[UDP].sport
                dst_port = packet[UDP].dport
                self.stats["udp_count"] += 1
            elif ICMP in packet:
                protocol = "ICMP"
                self.stats["icmp_count"] += 1
            else:
                self.stats["other_count"] += 1

            payload = {
                "timestamp": datetime.now().isoformat(),
                "layer": "network",
                "src_ip": packet[IP].src,
                "dst_ip": packet[IP].dst,
                "src_port": src_port,
                "dst_port": dst_port,
                "protocol": protocol,
                "length": len(packet),
                "type": "live_traffic",
                "message": f"Live {protocol} packet: {packet[IP].src} -> {packet[IP].dst}"
            }
            
            # Put in queue (thread-safe)
            ingestion_queue.put("network", payload)
            
            # Periodic stats logging
            if time.time() - self.last_stat_log > 10:
                self._log_stats()

    def _log_stats(self):
        logger.info(f"📊 Packet Stats: {self.stats['total_packets']} pkts, {self.stats['total_bytes']} bytes "
                    f"(TCP: {self.stats['tcp_count']}, UDP: {self.stats['udp_count']}, ICMP: {self.stats['icmp_count']})")
        self.last_stat_log = time.time()

    def run(self):
        print(f"📡 Starting Live Packet Sniffer on {self.interface or 'default interface'}...")
        self.running = True
        try:
            sniff(iface=self.interface, prn=self.packet_callback, store=0, stop_filter=lambda x: not self.running)
        except Exception as e:
            print(f"❌ Sniffer Error: {e}")
            self.running = False

    def stop(self):
        self.running = False
