from database import SessionLocal
from models import Node

name_map = {
    "SYS-001": "Web-Server-Primary",
    "SYS-002": "Accounting-PC-01",
    "SYS-003": "Unknown-External-Host",
    "SYS-004": "Prod-DB-Cluster",
    "SYS-005": "Core-Router-Main",
    "SYS-006": "Perimeter-FW",
    "SYS-007": "SOC-Monitor-01",
    "SYS-008": "HR-Laptop-Wireless",
}

def update_names():
    db = SessionLocal()
    try:
        nodes = db.query(Node).all()
        for node in nodes:
            if node.id in name_map:
                print(f"Updating {node.id}: {node.name} -> {name_map[node.id]}")
                node.name = name_map[node.id]
        db.commit()
        print("Successfully updated node names in database.")
    except Exception as e:
        print(f"Error updating database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    update_names()
