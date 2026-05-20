import asyncio
import json
import redis.asyncio as redis
from typing import Optional, Callable, Any
import logging

logger = logging.getLogger("intellisoc.messaging")

class MessagingBus:
    """
    IntelliSOC Messaging Bus v2.0
    Supports Redis Pub/Sub with a local Asyncio fallback (Lite Mode).
    """
    def __init__(self, redis_url: str = "redis://localhost:6379", use_redis: bool = False):
        self.redis_url = redis_url
        self.use_redis = use_redis
        self.redis_client: Optional[redis.Redis] = None
        self.local_subscribers: list[Callable] = []
        self.local_queue: asyncio.Queue = asyncio.Queue()
        self.is_connected = False
        self._processor_task: Optional[asyncio.Task] = None

    async def connect(self):
        if self.use_redis:
            try:
                self.redis_client = redis.from_url(self.redis_url, decode_responses=True)
                await self.redis_client.ping() # type: ignore
                self.is_connected = True
                logger.info("✅ Connected to Redis for Alert Bus")
            except Exception as e:
                logger.warning(f"⚠️ Redis connection failed: {e}. Falling back to Lite Mode.")
                self.use_redis = False
                self.is_connected = True
                self._start_local_processor()
        else:
            logger.info("🚀 Initializing Messaging Bus in Lite Mode")
            self.is_connected = True
            self._start_local_processor()

    def _start_local_processor(self):
        if not self._processor_task:
            self._processor_task = asyncio.create_task(self._process_local_queue())

    async def _process_local_queue(self):
        """Processes messages from the local queue and broadcasts to subscribers"""
        while True:
            channel, message = await self.local_queue.get()
            for callback in self.local_subscribers:
                try:
                    if asyncio.iscoroutinefunction(callback):
                        await callback(channel, message)
                    else:
                        callback(channel, message)
                except Exception as e:
                    logger.error(f"Error in subscriber callback: {e}")
            self.local_queue.task_done()

    async def publish(self, channel: str, message: Any):
        """Publish a message to a channel"""
        if not self.is_connected:
            await self.connect()

        if self.use_redis and self.redis_client:
            payload = json.dumps(message) if not isinstance(message, str) else message
            await self.redis_client.publish(channel, payload)
        else:
            # Queue for local processing
            await self.local_queue.put((channel, message))

    def subscribe(self, callback: Callable):
        """Subscribe to local messages"""
        if callback not in self.local_subscribers:
            self.local_subscribers.append(callback)

    async def get_redis_pubsub(self):
        """Returns a redis pubsub object if available"""
        if self.use_redis and self.redis_client:
            return self.redis_client.pubsub()
        return None

# Singleton instance
bus = MessagingBus(use_redis=False)
