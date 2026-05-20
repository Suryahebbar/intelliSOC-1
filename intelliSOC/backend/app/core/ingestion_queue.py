import queue
import asyncio
from app.core.messaging import bus

class IngestionQueue:
    """
    Thread-safe queue to bridge sync ingestion threads with the async messaging bus.
    """
    def __init__(self):
        self.queue = queue.Queue()
        self.running = False

    def put(self, layer: str, data: dict):
        self.queue.put((layer, data))

    async def start_processing(self):
        self.running = True
        print("📥 Ingestion Queue Processor started.")
        while self.running:
            try:
                # Use run_in_executor to not block the event loop while waiting for the queue
                layer, data = await asyncio.get_event_loop().run_in_executor(
                    None, self.queue.get, True, 1.0
                )
                
                # 1. Publish raw log to bus (for Live Dashboard display)
                await bus.publish(f"raw_logs/{layer}", data)
                
                # 2. Normalize and pass to Detection Pipeline
                try:
                    from app.services.detection.normalizer import normalize
                    from app.services.detection.correlator import correlator
                    
                    normalized = normalize(data, layer)
                    # For live traffic, we might not have an attack_type yet unless it's suspicious
                    # But we can still ingest it for correlation tracking
                    incident = correlator.ingest(normalized.to_dict(), data.get("attack_type", "monitoring"))
                    
                    if incident:
                        # 3. If correlated, publish to alerts channel
                        await bus.publish("alerts", incident)
                except Exception as detect_err:
                    print(f"⚠️ Detection Pipeline Error: {detect_err}")

                self.queue.task_done()
            except queue.Empty:
                continue
            except Exception as e:
                print(f"❌ Error in Ingestion Queue: {e}")

    def stop(self):
        self.running = False

ingestion_queue = IngestionQueue()
