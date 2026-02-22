import logging
from sqlalchemy.orm import Session
from models import MitigationRule
from database import SessionLocal

logger = logging.getLogger(__name__)

class MitigationService:
    @staticmethod
    def block_ip(ip: str, reason: str = "Manual Block"):
        db = SessionLocal()
        try:
            if not db.query(MitigationRule).filter(MitigationRule.ip == ip).first():
                db.add(MitigationRule(ip=ip, reason=reason))
                db.commit()
                logger.info(f"Successfully blocked IP: {ip} in MySQL.")
            return True
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to block IP: {e}")
            return False
        finally:
            db.close()

    @staticmethod
    def unblock_ip(ip: str):
        db = SessionLocal()
        try:
            db.query(MitigationRule).filter(MitigationRule.ip == ip).delete()
            db.commit()
            logger.info(f"Successfully unblocked IP: {ip} in MySQL.")
            return True
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to unblock IP: {e}")
            return False
        finally:
            db.close()

    @staticmethod
    def get_blocked_ips() -> set:
        db = SessionLocal()
        try:
            rules = db.query(MitigationRule).all()
            return {r.ip for r in rules}
        finally:
            db.close()
