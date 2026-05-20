import win32evtlog
import win32evtlogutil
import threading
import time
from datetime import datetime
from app.core.ingestion_queue import ingestion_queue
import logging

logger = logging.getLogger("intellisoc.eventlog")

class EventLogMonitor(threading.Thread):
    """
    Windows Event Log Ingestion v2.0
    Tails System, Application, and Security logs in real-time.
    Uses record counts to only fetch new events.
    """
    def __init__(self, log_types=["System", "Application", "Security"]):
        super().__init__()
        self.log_types = log_types
        self.running = False
        self.daemon = True
        self.last_records = {} # log_type -> last_record_number

    def _get_last_record_number(self, handle):
        """Get the latest record number in the log"""
        try:
            return win32evtlog.GetOldestEventLogRecord(handle) + win32evtlog.GetEventLogRecordCount(handle)
        except:
            return 0

    def run(self):
        print(f"🕵️ Starting Windows Event Log Monitor...")
        self.running = True
        
        handles = {}
        for lt in self.log_types:
            try:
                handle = win32evtlog.OpenEventLog(None, lt)
                handles[lt] = handle
                self.last_records[lt] = self._get_last_record_number(handle)
                print(f"  ✅ Monitoring {lt} logs (starting from record {self.last_records[lt]})")
            except Exception as e:
                if lt == "Security":
                    print(f"  ⚠️ Security logs require Administrator privileges. Skipping...")
                    continue
                print(f"  ⚠️ Could not access {lt} logs: {e}")

        while self.running:
            for lt in self.log_types:
                try:
                    handle = win32evtlog.OpenEventLog(None, lt)
                    flags = win32evtlog.EVENTLOG_BACKWARDS_READ | win32evtlog.EVENTLOG_SEQUENTIAL_READ
                    events = win32evtlog.ReadEventLog(handle, flags, 0)
                    
                    new_events = []
                    if events:
                        for event in events:
                            if event.RecordNumber <= self.last_records.get(lt, 0):
                                break # Stop when we hit older records
                            new_events.append(event)
                    
                    win32evtlog.CloseEventLog(handle)
                    
                    if new_events:
                        self.last_records[lt] = new_events[0].RecordNumber
                        
                        # Process chronological
                        for event in reversed(new_events):
                            event_id = event.EventID & 0xFFFF
                            
                            # Extract message and strings
                            try:
                                msg = win32evtlogutil.SafeApplyEventLogFormat(event, lt)
                            except:
                                msg = " ".join(str(s) for s in (event.StringInserts or []))

                            # Extract Username (usually in StringInserts for login events)
                            username = "SYSTEM"
                            if event.StringInserts:
                                if event_id == 4625: # Failed Login
                                    username = event.StringInserts[5] if len(event.StringInserts) > 5 else "unknown"
                                elif event_id in [4103, 4104]: # PowerShell
                                    username = "n/a" # Usually in message body
                            
                            # Detection Logic
                            attack_type = None
                            severity = self._map_severity(event.EventType)
                            
                            if event_id == 4625:
                                attack_type = "brute_force_attempt"
                                severity = "high"
                            elif event_id in [4103, 4104] and ("EncodedCommand" in msg or "bypass" in msg.lower()):
                                attack_type = "suspicious_powershell"
                                severity = "critical"
                            elif event_id in [7034, 7036] and lt == "System":
                                # Service failures
                                if "terminated unexpectedly" in msg:
                                    attack_type = "service_failure"
                                    severity = "medium"

                            payload = {
                                "timestamp": event.TimeGenerated.Format(),
                                "layer": "endpoint",
                                "event_id": event_id,
                                "source": event.SourceName,
                                "user": username,
                                "event_type": str(event.EventType),
                                "type": "event_log",
                                "log_type": lt,
                                "message": msg[:1000],
                                "severity": severity,
                                "attack_type": attack_type,
                                "confidence": 0.8 if attack_type else 0.0
                            }
                            
                            # Put in queue
                            ingestion_queue.put("endpoint", payload)
                except Exception:
                    pass
            
            time.sleep(2) # Poll every 2 seconds as requested

    def _map_severity(self, event_type):
        """Map Windows Event types to IntelliSOC severities"""
        mapping = {
            win32evtlog.EVENTLOG_ERROR_TYPE: "high",
            win32evtlog.EVENTLOG_WARNING_TYPE: "medium",
            win32evtlog.EVENTLOG_INFORMATION_TYPE: "info",
            win32evtlog.EVENTLOG_AUDIT_SUCCESS: "info",
            win32evtlog.EVENTLOG_AUDIT_FAILURE: "high"
        }
        return mapping.get(event_type, "info")

    def stop(self):
        self.running = False
