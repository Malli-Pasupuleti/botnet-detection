import sys
from database import SessionLocal
from models import TrafficLog
import traceback

db = SessionLocal()
try:
    total = db.query(TrafficLog).count()
    print(f"Total logs: {total}")
    logs = db.query(TrafficLog).order_by(TrafficLog.timestamp.desc()).limit(1).all()
    print(f"Sample log: {logs[0].id if logs else 'None'}")
    print("ALL GOOD!")
except Exception as e:
    with open("raw_err.txt", "w") as f:
        traceback.print_exc(file=f)
finally:
    db.close()
