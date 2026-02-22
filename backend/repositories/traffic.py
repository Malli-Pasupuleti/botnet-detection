import asyncio
import logging
from sqlalchemy.orm import Session
from models import TrafficLog
from database import SessionLocal

logger = logging.getLogger(__name__)

class TrafficRepository:
    def __init__(self, batch_size=100, flush_interval=1.0):
        self.queue = asyncio.Queue()
        self.batch_size = batch_size
        self.flush_interval = flush_interval
        self._task = None

    def start(self):
        """Starts the background worker to flush traffic logs to MySQL."""
        if self._task is None:
            self._task = asyncio.create_task(self._worker())
            logger.info("TrafficRepository async DB writer started.")

    async def log_traffic(self, traffic_data: dict):
        """Non-blocking queue push for a single packet."""
        await self.queue.put(traffic_data)

    async def _worker(self):
        """Background loop that executes high-performance batch inserts."""
        batch = []
        while True:
            try:
                # Wait for an item, or flush interval timeout
                item = await asyncio.wait_for(self.queue.get(), timeout=self.flush_interval)
                batch.append(item)
                self.queue.task_done()
                
                if len(batch) >= self.batch_size:
                    self._flush_batch(batch)
                    batch = []
            except asyncio.TimeoutError:
                if batch:
                    self._flush_batch(batch)
                    batch = []
            except asyncio.CancelledError:
                if batch:
                    self._flush_batch(batch)
                break
            except Exception as e:
                logger.error(f"TrafficRepository worker error: {e}")

    def _flush_batch(self, batch):
        db = SessionLocal()
        try:
            logs = [TrafficLog(**data) for data in batch]
            db.bulk_save_objects(logs)
            db.commit()
            logger.debug(f"Flushed {len(batch)} traffic logs to MySQL.")
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to flush DB batch: {e}")
        finally:
            db.close()

# Singleton instance for high-speed use
traffic_repo = TrafficRepository()
