import asyncio
import logging
import math
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import engine as db_engine, Base, get_db
from models import TrafficLog
from repositories.traffic import traffic_repo
from services.mitigation import MitigationService
from services.auth import limiter, get_api_key
from simulation_engine.core import sim_engine, simulation_loop, network_scanner_task

# Initialize the SQL schemas if Alembic was skipped (failsafe)
try:
    Base.metadata.create_all(bind=db_engine)
except Exception:
    pass

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Botnet Detection API - Production Mode")
app.state.limiter = limiter

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    # 1. Start DB Async Writer
    traffic_repo.start()
    
    # 2. Start ML Bottnet Simulation Loop
    logger.info("Starting simulation loop...")
    asyncio.create_task(simulation_loop())
    
    # 3. Start OS ARP network scanner
    logger.info("Starting background real-time local network scanner...")
    asyncio.create_task(network_scanner_task())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    sim_engine.main_ws_connections.add(websocket)
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("action") == "trigger_attack":
                # Only allow triggering attack if manual mode
                sim_engine.is_manual_mode = True
                sim_engine.phase_index = 3 # jump to DDOS
    except WebSocketDisconnect:
        sim_engine.main_ws_connections.discard(websocket)

@app.websocket("/ws/network")
async def websocket_network_endpoint(websocket: WebSocket):
    await websocket.accept()
    sim_engine.network_connections.add(websocket)
    
    # Send all currently known devices initially
    for ip, data in list(sim_engine.active_devices.items()):
        await websocket.send_json({
            "type": "NEW_DEVICE",
            "ip": ip,
            "mac": data["mac"],
            "isMalicious": data.get("isMalicious", False),
            "timestamp": data["last_seen"]
        })
        
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("action") == "trigger_live_attack":
                import time
                import random
                candidates = [ip for ip, d in sim_engine.active_devices.items() if not d.get("isMalicious")]
                if candidates:
                    target_ip = random.choice(candidates)
                    sim_engine.active_devices[target_ip]["isMalicious"] = True
                    
                    event = {
                        "type": "DEVICE_UPDATE",
                        "ip": target_ip,
                        "mac": sim_engine.active_devices[target_ip]["mac"],
                        "isMalicious": True,
                        "timestamp": time.time()
                    }
                    
                    dead_conns = set()
                    for conn in sim_engine.network_connections:
                        try:
                            await conn.send_json(event)
                        except Exception:
                            dead_conns.add(conn)
                    sim_engine.network_connections.difference_update(dead_conns)
    except WebSocketDisconnect:
        sim_engine.network_connections.discard(websocket)

# Secure API Endpoints
@app.post("/api/mitigate", dependencies=[Depends(get_api_key)])
async def mitigate_ip(ip: str):
    success = MitigationService.block_ip(ip)
    return {"status": "blocked" if success else "error"}

@app.delete("/api/mitigate/{ip}", dependencies=[Depends(get_api_key)])
async def unmitigate_ip(ip: str):
    success = MitigationService.unblock_ip(ip)
    return {"status": "unblocked" if success else "error"}

@app.get("/api/logs", dependencies=[Depends(get_api_key)])
def get_logs(
    page: int = 1, 
    prediction: str = "All", 
    date: str = Query(None), 
    ip: str = Query(None), 
    protocol: str = "All",
    db: Session = Depends(get_db)
):
    limit = 15  # Matches frontend LIMIT
    offset = (page - 1) * limit
    
    query = db.query(TrafficLog)
    
    if prediction != "All":
        query = query.filter(TrafficLog.prediction == prediction)
    
    if date:
        # Assuming timestamp is a DateTime column
        from sqlalchemy import func
        query = query.filter(func.date(TrafficLog.timestamp) == date)
        
    if ip:
        from sqlalchemy import or_
        query = query.filter(or_(TrafficLog.src.contains(ip), TrafficLog.dst.contains(ip)))
        
    if protocol != "All":
        query = query.filter(TrafficLog.protocol == protocol)
        
    total = query.count()
    logs = query.order_by(TrafficLog.timestamp.desc()).offset(offset).limit(limit).all()
    
    return {
        "logs": [
            {
                "id": l.id,
                "timestamp": l.timestamp.strftime("%Y-%m-%d %H:%M:%S") if hasattr(l.timestamp, 'strftime') else str(l.timestamp),
                "src": l.src,
                "dst": l.dst,
                "protocol": l.protocol,
                "size": l.size,
                "prediction": l.prediction,
                "confidence": l.confidence
            } for l in logs
        ],
        "total": total,
        "page": page,
        "pages": math.ceil(total / limit) if total > 0 else 1
    }

@app.get("/api/stats/summary", dependencies=[Depends(get_api_key)])
def get_stats_summary(db: Session = Depends(get_db)):
    total = db.query(TrafficLog).count()
    malicious = db.query(TrafficLog).filter(TrafficLog.prediction == 'Malicious').count()
    
    # Very basic top target query
    from sqlalchemy import func
    top_target = db.query(TrafficLog.dst, func.count(TrafficLog.dst).label('total')) \
                   .filter(TrafficLog.prediction == 'Malicious') \
                   .group_by(TrafficLog.dst) \
                   .order_by(func.count(TrafficLog.dst).desc()) \
                   .first()
                   
    return {
        "malicious_total": malicious,
        "normal_total": total - malicious,
        "top_target": top_target[0] if top_target else 'N/A',
        "top_target_count": top_target[1] if top_target else 0
    }

@app.get("/api/stats/hourly", dependencies=[Depends(get_api_key)])
def get_hourly_stats(date: str = Query(None), db: Session = Depends(get_db)):
    from sqlalchemy import func
    
    # If no date, use today
    if not date:
        from datetime import datetime
        date = datetime.now().strftime("%Y-%m-%d")

    # Query to group by hour and prediction
    results = db.query(
        func.hour(TrafficLog.timestamp).label('hour'),
        TrafficLog.prediction,
        func.count(TrafficLog.id).label('count')
    ).filter(func.date(TrafficLog.timestamp) == date)\
     .group_by(func.hour(TrafficLog.timestamp), TrafficLog.prediction)\
     .all()

    # Initialize 24 hours
    stats = {i: {"hour": i, "total": 0, "malicious": 0} for i in range(24)}
    
    for hour, prediction, count in results:
        stats[hour]["total"] += count
        if prediction == 'Malicious':
            stats[hour]["malicious"] += count

    return sorted(list(stats.values()), key=lambda x: x["hour"])

@app.get("/api/nodes/{node_id}/telemetry", dependencies=[Depends(get_api_key)])
def get_node_telemetry(node_id: str):
    # Retrieve current active device usage from memory
    node = sim_engine.active_devices.get(node_id)
    if not node:
        return []
        
    return [{
        "timestamp": sim_engine.get_time_string(),
        "cpu": node.get('cpu_usage', random.randint(5, 15)),
        "ram": node.get('ram_usage', random.randint(20, 40))
    }]

@app.patch("/api/config", dependencies=[Depends(get_api_key)])
def update_config(config: dict):
    if "phaseDurations" in config:
        sim_engine.phase_durations.update(config["phaseDurations"])
    if "malChances" in config:
        sim_engine.mal_chances.update(config["malChances"])
    return {"status": "success", "config": config}

@app.post("/api/scan-network", dependencies=[Depends(get_api_key)])
def trigger_scan():
    # Because scan runs automatically every 5 seconds now, this is a no-op that just returns success
    return {"status": "scanning", "nodes_found": len(sim_engine.active_devices)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
