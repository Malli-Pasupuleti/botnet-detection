import asyncio
import json
import logging
import math
import os
import pickle
import random
import csv
import io
from datetime import datetime

import pandas as pd
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, case
from pydantic import BaseModel
from typing import List, Dict, Optional

from database import SessionLocal, engine as db_engine, Base
from models import Node, TrafficLog, Mitigation, NodeTelemetry

# Create tables
Base.metadata.create_all(bind=db_engine)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the trained model
MODEL_PATH = "models/botnet_rf_model.pkl"
try:
    with open(MODEL_PATH, "rb") as f:
        model = pickle.load(f)
    logger.info(f"Loaded ML model from {MODEL_PATH}")
except Exception as e:
    logger.error(f"Failed to load ML model: {e}")
    model = None

# Base State (Equivalent to mockData initial state)
PHASES = ['IDLE', 'RECON', 'PROPAGATION', 'DDOS', 'CLEANUP']
DEFAULT_PHASE_DURATIONS = {
    'IDLE': 8,
    'RECON': 10,
    'PROPAGATION': 12,
    'DDOS': 15,
    'CLEANUP': 8
}

class ConfigUpdate(BaseModel):
    phase_durations: Optional[Dict[str, int]] = None
    mal_chance_recon: Optional[float] = None
    mal_chance_propagation: Optional[float] = None
    mal_chance_ddos: Optional[float] = None

initial_nodes_config = [
    {
        "id": "SYS-LOCALHOST", "ip": "127.0.0.1", "name": "My Laptop", "type": "server", 
        "traffic": 0, "status": "Active", "isMalicious": False, "isCompromised": False, 
        "cpu_usage": 15.0, "ram_usage": 32.0, "latency_ms": 1, "uptime_s": 3600, 
        "os": "Local OS", "region": "Local Network", "hardware": "Main Machine"
    }
]

initial_connections = []

class SimulationEngine:
    def __init__(self):
        self.phase_index = 0
        self.ticks_in_phase = 0
        self.is_manual_mode = False
        
        # Dynamic Config
        self.phase_durations = dict(DEFAULT_PHASE_DURATIONS)
        self.mal_chances = {
            'IDLE': 0.1,
            'RECON': 0.3,
            'PROPAGATION': 0.6,
            'DDOS': 0.9,
            'CLEANUP': 0.05
        }
        
        # Load state from DB
        db = SessionLocal()
        try:
            self.load_nodes_from_db(db)
            self.load_mitigations_from_db(db)
        finally:
            db.close()

        self.connections = list(initial_connections)
        self.traffic_counts = [n['traffic'] for n in self.nodes]
        self.logs = []
        self.alerts = []
        self.chart_data = [{"name": n['id'], "normal": n['traffic'], "malicious": 0} for n in self.nodes]
        self.packets = []
        
        self.total_packets = 0
        self.total_logs = 0
        self.tpm = 12
        self.detection_rate = 99.2
        
        self.packet_id = 0
        self.log_id = 100
        
        # Automatically scan for physical local network devices right away
        self.scan_local_network()

    def load_nodes_from_db(self, db: Session):
        db.query(TrafficLog).delete()
        db.query(NodeTelemetry).delete()
        db.query(Node).delete()
        db.query(Mitigation).delete()
        db.commit()

        db_nodes = db.query(Node).all()
        if not db_nodes:
            logger.info("Initializing nodes in database...")
            for nc in initial_nodes_config:
                node = Node(
                    id=nc['id'], ip=nc['ip'], name=nc['name'], type=nc['type'],
                    status=nc['status'], is_malicious=nc['isMalicious'],
                    is_compromised=nc['isCompromised'], cpu_usage=nc['cpu_usage'],
                    ram_usage=nc['ram_usage'], latency_ms=nc['latency_ms'],
                    uptime_s=nc['uptime_s'], os=nc.get('os'), region=nc.get('region'),
                    hardware=nc.get('hardware')
                )
                db.add(node)
            db.commit()
            db_nodes = db.query(Node).all()
        
        # Sync in-memory representation
        self.nodes = []
        for n in db_nodes:
            self.nodes.append({
                "id": n.id, "ip": n.ip, "name": n.name, "type": n.type,
                "status": n.status, "isMalicious": n.is_malicious,
                "isCompromised": n.is_compromised, "cpu_usage": n.cpu_usage,
                "ram_usage": n.ram_usage, "latency_ms": n.latency_ms,
                "uptime_s": n.uptime_s, "os": n.os, "region": n.region,
                "hardware": n.hardware, "traffic": 0 # Traffic reset on start
            })

    def load_mitigations_from_db(self, db: Session):
        db_mitigations = db.query(Mitigation).all()
        self.blocked_ips = {m.ip for m in db_mitigations}

    def save_node_telemetry(self, db: Session):
        for n_mem in self.nodes:
            db.query(Node).filter(Node.id == n_mem['id']).update({
                "cpu_usage": n_mem['cpu_usage'],
                "ram_usage": n_mem['ram_usage'],
                "latency_ms": n_mem['latency_ms'],
                "uptime_s": n_mem['uptime_s'],
                "status": n_mem['status'],
                "is_compromised": n_mem['isCompromised']
            })
        db.commit()

    def persist_log(self, db: Session, log_data):
        db_log = TrafficLog(
            timestamp=log_data['timestamp'],
            src=log_data['src'],
            dst=log_data['dst'],
            protocol=log_data['protocol'],
            size=log_data['size'],
            prediction=log_data['prediction'],
            confidence=log_data['confidence']
        )
        db.add(db_log)
        db.commit()

    def persist_telemetry(self, db: Session):
        timestamp = self.get_time_string()
        for node in self.nodes:
            db_tel = NodeTelemetry(
                node_id=node['id'],
                timestamp=timestamp,
                cpu_usage=node['cpu_usage'],
                ram_usage=node['ram_usage']
            )
            db.add(db_tel)
        db.commit()

    @property
    def phase(self):
        return PHASES[self.phase_index]

    def set_manual_mode(self, enabled: bool):
        self.is_manual_mode = enabled

    def trigger_attack_mode(self):
        self.is_manual_mode = True
        
        # If currently in attack, reset to idle
        if self.phase_index in [1, 2, 3]:
            self.phase_index = 0
            for node in self.nodes:
                node['isCompromised'] = False
                node['status'] = 'Active'
        else:
            self.phase_index = 3 # Jump to DDOS
            
        self.ticks_in_phase = 0

    def get_time_string(self):
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    def scan_local_network(self):
        import subprocess
        try:
            out = subprocess.check_output(['arp', '-a']).decode('utf-8', errors='ignore')
            found_ips = []
            for line in out.splitlines():
                if 'dynamic' in line.lower():
                    parts = line.split()
                    if len(parts) >= 2:
                        ip = parts[0]
                        mac = parts[1]
                        found_ips.append((ip, mac))
            
            new_nodes_added = 0
            existing_ips = {n['ip'] for n in self.nodes}
            
            for ip, mac in found_ips:
                if ip not in existing_ips:
                    # add as real client
                    new_node = {
                        "id": f"REAL-{mac.replace('-', '')[:6].upper()}",
                        "ip": ip,
                        "name": f"Local-Device-{mac[-5:]}",
                        "type": "client",
                        "status": "Active",
                        "isMalicious": False,
                        "isCompromised": False,
                        "cpu_usage": random.uniform(5.0, 15.0),
                        "ram_usage": random.uniform(20.0, 40.0),
                        "latency_ms": random.randint(1, 10),
                        "uptime_s": random.randint(1000, 50000),
                        "os": "Unknown Real OS",
                        "region": "Local Network",
                        "hardware": "Physical Device",
                        "traffic": 0,
                        "isReal": True
                    }
                    self.nodes.append(new_node)
                    existing_ips.add(ip)
                    new_nodes_added += 1
                    
                    # Connect to local gateway My Laptop
                    my_idx = next((i for i, n in enumerate(self.nodes) if n['ip'] == "127.0.0.1"), 0)
                    new_idx = len(self.nodes) - 1
                    self.connections.append([new_idx, my_idx])
                    self.connections.append([my_idx, new_idx])

            # Update traffic and chart arrays
            while len(self.traffic_counts) < len(self.nodes):
                self.traffic_counts.append(0)
            while len(self.chart_data) < len(self.nodes):
                n = self.nodes[len(self.chart_data)]
                self.chart_data.append({"name": n['id'], "normal": n['traffic'], "malicious": 0})
                
            return new_nodes_added
        except Exception as e:
            logger.error(f"Failed to scan network: {e}")
            return 0

    def _generate_flow_features(self, is_malicious):
        """Generates synthetic Pandas dataframe row for the ML model based on traffic intent"""
        if is_malicious and self.phase == 'DDOS':
            # High rate UDP
            row = {
                'packet_size_mean': random.gauss(1200, 200),
                'packet_size_var': max(0, random.gauss(100, 50)),
                'flow_duration': max(0, random.expovariate(1/1000)),
                'flow_pkts_s': math.exp(random.gauss(6, 1)),
                'flow_bytes_s': math.exp(random.gauss(10, 1)),
                'fwd_pkts_per_sec': math.exp(random.gauss(5, 1)),
                'bwd_pkts_per_sec': math.exp(random.gauss(2, 1)),
                'protocol_tcp': 0,
                'protocol_udp': 1
            }
        elif is_malicious:
            # Recon / smaller SYN
            row = {
                'packet_size_mean': random.gauss(64, 10),
                'packet_size_var': max(0, random.gauss(50, 20)),
                'flow_duration': max(0, random.expovariate(1/1000)),
                'flow_pkts_s': math.exp(random.gauss(5, 1)),
                'flow_bytes_s': math.exp(random.gauss(8, 1)),
                'fwd_pkts_per_sec': math.exp(random.gauss(4, 1)),
                'bwd_pkts_per_sec': math.exp(random.gauss(2, 1)),
                'protocol_tcp': 1,
                'protocol_udp': 0
            }
        else:
            # Normal HTTP/TLS
            row = {
                'packet_size_mean': random.gauss(500, 150),
                'packet_size_var': max(0, random.gauss(10000, 5000)),
                'flow_duration': max(0, random.expovariate(1/5000)),
                'flow_pkts_s': math.exp(random.gauss(2, 1)),
                'flow_bytes_s': math.exp(random.gauss(8, 2)),
                'fwd_pkts_per_sec': math.exp(random.gauss(1, 1)),
                'bwd_pkts_per_sec': math.exp(random.gauss(1, 1)),
                'protocol_tcp': random.choice([0, 1]),
                'protocol_udp': random.choice([0, 1])
            }
        
        # ensure no negative values
        for k in row:
            if row[k] < 0: row[k] = 0
            
        return pd.DataFrame([row])


    def run_tick(self):
        if not self.is_manual_mode:
            self.ticks_in_phase += 1
            if self.ticks_in_phase >= self.phase_durations[self.phase]:
                self.phase_index = (self.phase_index + 1) % len(PHASES)
                self.ticks_in_phase = 0

        # Phase logic
        traffic_multiplier = 1
        mal_chance = self.mal_chances[self.phase]
        packets_per_tick = 2
        current_tpm = random.randint(5, 15)

        if self.phase == 'RECON':
            traffic_multiplier = 1.5
            packets_per_tick = 4
            current_tpm = random.randint(20, 40)
        elif self.phase == 'PROPAGATION':
            traffic_multiplier = 3
            packets_per_tick = 6
            current_tpm = random.randint(50, 80)
            
            # Prevent the entire small local network from becoming instantly infected
            max_compromised = max(1, len(self.nodes) // 3)
            current_compromised = sum(1 for n in self.nodes if n['isCompromised'])
            
            if current_compromised < max_compromised and random.random() > 0.85:
                healthy = [n for n in self.nodes if not n['isMalicious'] and not n['isCompromised'] and n['status'] != 'Overloaded']
                # Prefer compromising external/other devices before localhost
                non_local_healthy = [n for n in healthy if n['ip'] != '127.0.0.1']
                targets = non_local_healthy if non_local_healthy else healthy
                
                if targets:
                    target = random.choice(targets)
                    target['isCompromised'] = True
                    target['status'] = 'Compromised'

        elif self.phase == 'DDOS':
            traffic_multiplier = 10
            packets_per_tick = 12
            current_tpm = random.randint(120, 160)

        elif self.phase == 'CLEANUP':
            traffic_multiplier = 0.5
            packets_per_tick = 1
            current_tpm = random.randint(0, 5)
            for n in self.nodes:
                if n['isCompromised'] or n['status'] == 'Overloaded':
                    n['isCompromised'] = False
                    n['status'] = 'Active'

        self.tpm = current_tpm
        self.detection_rate = round(98 + random.random() * 1.8, 1)

        # Update Node Traffic and Telemetry
        for i, node in enumerate(self.nodes):
            is_blocked = node['ip'] in self.blocked_ips
            
            if is_blocked:
                added_traffic = 0
            else:
                base = 200 if node['isMalicious'] else (800 if node['status'] == 'Overloaded' else 20)
                added_traffic = int((random.randint(base, base*2)) * traffic_multiplier)
            
            self.traffic_counts[i] += added_traffic
            
            # Simulated CPU logic: high on attack/overload
            if is_blocked:
                # If blocked, usage drops to idle levels
                node['cpu_usage'] = max(1.0, node['cpu_usage'] - random.uniform(2, 5))
                node['ram_usage'] = max(5.0, node['ram_usage'] - random.uniform(1, 2))
                node['latency_ms'] = 1 # Perfect latency when doing nothing
            elif self.phase == 'DDOS' and node['isCompromised']:
                # Intensive resource consumption during attack for compromised nodes
                node['cpu_usage'] = min(99.9, node['cpu_usage'] + random.uniform(5, 15))
                node['ram_usage'] = min(98.5, node['ram_usage'] + random.uniform(3, 8))
                node['latency_ms'] = min(500, node['latency_ms'] + random.randint(50, 100))
            elif node['isMalicious']:
                node['cpu_usage'] = random.uniform(70, 95)
                node['ram_usage'] = random.uniform(50, 75)
                node['latency_ms'] = random.randint(2, 8)
            elif node['isCompromised']:
                node['cpu_usage'] = random.uniform(40, 70)
                # Keep RAM below 85% so mere 'Compromised' doesn't accidentally trigger 'Overloaded' status
                node['ram_usage'] = random.uniform(55, 80)
                node['latency_ms'] = random.randint(15, 40)
            else: # Active / Idle
                node['cpu_usage'] = max(1.0, min(30, node['cpu_usage'] + random.uniform(-1, 1)))
                node['ram_usage'] = max(5.0, min(50, node['ram_usage'] + random.uniform(-0.5, 0.5)))
                node['latency_ms'] = max(1, min(25, node['latency_ms'] + random.randint(-2, 2)))

            # Dynamic Status Derivation
            if is_blocked:
                node['status'] = 'Active' # Or keep as is, but UI handles blocked status
            elif node['cpu_usage'] > 85 or node['ram_usage'] > 85:
                node['status'] = 'Overloaded'
            elif node['isCompromised']:
                node['status'] = 'Compromised'
            elif node['cpu_usage'] < 5 and node['ram_usage'] < 15:
                node['status'] = 'Idle'
            else:
                node['status'] = 'Active'
            
            node['uptime_s'] += 1 # 1 second tick approx
            node['cpu_usage'] = round(node['cpu_usage'], 1)
            node['ram_usage'] = round(node['ram_usage'], 1)

        # Generate Packets
        new_packets = []
        if self.connections:
            for _ in range(packets_per_tick):
                conn = random.choice(self.connections)
                from_idx, to_idx = conn
                from_node = self.nodes[from_idx]
                to_node = self.nodes[to_idx]
                
                # Skip if sender or target is blocked
                if from_node['ip'] in self.blocked_ips or to_node['ip'] in self.blocked_ips:
                    continue
                    
                from_mal = from_node['isMalicious'] or from_node['isCompromised']
                new_packets.append({
                    "id": self.packet_id,
                    "from": from_idx,
                    "to": to_idx,
                    "color": '#ef4444' if from_mal else '#6366f1',
                    "delay": random.randint(0, 400)
                })
                self.packet_id += 1
        
        self.packets = (self.packets + new_packets)[-40:] # keep last 40
        self.total_packets += int(packets_per_tick * random.randint(20, 70) * traffic_multiplier)

        # Generate Logs and Use ML Model
        new_logs = []
        for _ in range(math.ceil(packets_per_tick / 2)):
            is_mal = random.random() < mal_chance
            
            # Select realistic IPs from current nodes
            if len(self.nodes) >= 2:
                src_node = random.choice(self.nodes)
                dst_node = random.choice(self.nodes)
                while dst_node['id'] == src_node['id']:
                    dst_node = random.choice(self.nodes)
                src = src_node['ip']
                dst = dst_node['ip']
            else:
                src = f"192.168.1.{random.randint(100, 120)}"
                dst = f"10.0.0.{random.randint(1, 255)}"
            
            if is_mal and self.phase == 'DDOS':
                overloaded = [n for n in self.nodes if n['status'] == 'Overloaded']
                malicious_nodes = [n for n in self.nodes if n['isMalicious']]
                if overloaded: dst = random.choice(overloaded)['ip']
                if malicious_nodes: src = random.choice(malicious_nodes)['ip']

            # Run ML Prediction
            prediction = "Normal"
            confidence = f"{random.uniform(90, 99.9):.1f}%"
            protocol = 'UDP' if is_mal else random.choice(['TCP', 'HTTP', 'TLS'])

            if model is not None:
                features = self._generate_flow_features(is_mal)
                
                try:
                    pred_class = model.predict(features)[0]
                    proba = model.predict_proba(features)[0]
                    confidence = f"{max(proba) * 100:.1f}%"
                    prediction = "Malicious" if pred_class == 1 else "Normal"
                    
                    if features['protocol_udp'].iloc[0] == 1: protocol = 'UDP'
                    elif features['protocol_tcp'].iloc[0] == 1: protocol = 'TCP'

                except Exception as e:
                    logger.error(f"ML Prediction Error: {e}")

            new_logs.append({
                "id": self.log_id,
                "timestamp": self.get_time_string(),
                "src": src,
                "dst": dst,
                "protocol": protocol,
                "size": random.randint(500, 8500),
                "prediction": prediction,
                "confidence": confidence
            })
            self.log_id += 1
            
        self.logs = (new_logs + self.logs)[:50]
        self.total_logs += len(new_logs)

        # Generate Alerts
        if random.random() > 0.8 or (self.phase == 'DDOS' and random.random() > 0.4):
            time_str = self.get_time_string()
            msg, severity = "", "low"
            if self.phase == 'RECON':
                msg, severity = "Port scanning detected across subnet 192.168.1.0/24", "medium"
            elif self.phase == 'PROPAGATION':
                msg, severity = "Lateral movement detected—unknown executable transferred", "high"
            elif self.phase == 'DDOS':
                msg, severity = "CRITICAL: UDP Flood signature matched. Traffic > 10,000 pkt/s", "critical"
            elif self.phase == 'CLEANUP':
                msg, severity = "Threat mitigated. Terminating malicious connections.", "low"
            else:
                msg, severity = "Model flagged anomalous payload behavior", "low"
                
            self.alerts.insert(0, {
                "id": random.random(),
                "time": time_str,
                "msg": msg,
                "severity": severity
            })
            self.alerts = self.alerts[:14]

        # Update Chart Data
        if self.ticks_in_phase % 2 == 0:
            for i, node in enumerate(self.nodes):
                is_mal = node['isMalicious'] or node['isCompromised']
                self.chart_data[i]['normal'] = random.randint(200, 1000)
                self.chart_data[i]['malicious'] = random.randint(2000, 5000) * traffic_multiplier if is_mal else random.randint(0, 50)

        # Batch Persist to MySQL
        db = SessionLocal()
        try:
            # Save telemetry every 5 ticks to avoid DB thrashing
            if self.ticks_in_phase % 5 == 0:
                self.save_node_telemetry(db)
                self.persist_telemetry(db)
            
            # Persist new logs
            for log in new_logs:
                self.persist_log(db, log)
        finally:
            db.close()


    def get_state(self):
        return {
            "phase": self.phase,
            "phaseIndex": self.phase_index,
            "ticksInPhase": self.ticks_in_phase,
            "phaseProgress": (self.ticks_in_phase / self.phase_durations[self.phase]) * 100,
            "isManualMode": self.is_manual_mode,
            "config": {
                "phaseDurations": self.phase_durations,
                "malChances": self.mal_chances
            },
            "nodes": self.nodes,
            "connections": self.connections,
            "trafficCounts": self.traffic_counts,
            "logs": self.logs,
            "alerts": self.alerts,
            "chartData": self.chart_data,
            "packets": self.packets,
            "stats": {
                "totalPackets": self.total_packets,
                "totalLogs": self.total_logs,
                "tpm": self.tpm,
                "detectionRate": self.detection_rate
            },
            "blockedIps": list(self.blocked_ips)
        }


engine = SimulationEngine()
active_connections = set()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/api/logs")
async def get_logs(
    page: int = 1, 
    limit: int = 50, 
    prediction: str = None, 
    date: str = None, 
    ip: str = None,
    protocol: str = None,
    db: Session = Depends(get_db)
):
    query = db.query(TrafficLog)
    if prediction and prediction != 'All':
        query = query.filter(TrafficLog.prediction == prediction)
    
    if date:
        query = query.filter(TrafficLog.timestamp.like(f"{date}%"))
        
    if ip:
        query = query.filter((TrafficLog.src.like(f"%{ip}%")) | (TrafficLog.dst.like(f"%{ip}%")))
        
    if protocol and protocol != 'All':
        query = query.filter(TrafficLog.protocol == protocol)
    
    total = query.count()
    logs = query.order_by(TrafficLog.id.desc()).offset((page - 1) * limit).limit(limit).all()
    
    return {
        "logs": logs,
        "total": total,
        "page": page,
        "limit": limit
    }

@app.get("/api/stats/summary")
async def get_stats_summary(db: Session = Depends(get_db)):
    malicious_count = db.query(TrafficLog).filter(TrafficLog.prediction == 'Malicious').count()
    normal_count = db.query(TrafficLog).filter(TrafficLog.prediction == 'Normal').count()
    
    top_target_row = db.query(TrafficLog.dst, func.count(TrafficLog.dst)).group_by(TrafficLog.dst).order_by(func.count(TrafficLog.dst).desc()).first()
    
    return {
        "malicious_total": malicious_count,
        "normal_total": normal_count,
        "top_target": top_target_row[0] if top_target_row else "N/A",
        "top_target_count": top_target_row[1] if top_target_row else 0
    }

@app.get("/api/config")
async def get_config():
    return engine.get_state()["config"]

@app.get("/api/nodes/{node_id}/telemetry")
async def get_node_telemetry(node_id: str, limit: int = 20, db: Session = Depends(get_db)):
    telemetry = db.query(NodeTelemetry)\
        .filter(NodeTelemetry.node_id == node_id)\
        .order_by(NodeTelemetry.id.desc())\
        .limit(limit).all()
    
    # Return in chronological order for charting
    return [{"timestamp": t.timestamp, "cpu": t.cpu_usage, "ram": t.ram_usage} for t in reversed(telemetry)]

@app.patch("/api/config")
async def update_config(update: ConfigUpdate):
    if update.phase_durations:
        engine.phase_durations.update(update.phase_durations)
    
    if update.mal_chance_recon is not None:
        engine.mal_chances['RECON'] = update.mal_chance_recon
    if update.mal_chance_propagation is not None:
        engine.mal_chances['PROPAGATION'] = update.mal_chance_propagation
    if update.mal_chance_ddos is not None:
        engine.mal_chances['DDOS'] = update.mal_chance_ddos
        
    return {"status": "success", "config": engine.get_state()["config"]}

@app.post("/api/scan-network")
async def scan_network_endpoint():
    added = engine.scan_local_network()
    return {"status": "success", "nodes_added": added}

@app.get("/api/debug-logs")
async def debug_logs():
    return {"logs": engine.logs}

async def simulation_loop():
    while True:
        try:
            engine.run_tick()
            state = engine.get_state()
            state_json = json.dumps(state)
            
            # Broadcast to all connected clients
            disconnected = set()
            for connection in active_connections:
                try:
                    await connection.send_text(state_json)
                except WebSocketDisconnect:
                    disconnected.add(connection)
                except Exception as e:
                    logger.error(f"Error sending to websocket: {e}")
                    disconnected.add(connection)
                    
            active_connections.difference_update(disconnected)
        except Exception as e:
            logger.error(f"Critical error in simulation loop: {e}", exc_info=True)
            
        await asyncio.sleep(1.5) # 1.5 seconds per tick

async def network_scanner_task():
    import subprocess
    import time

    while True:
        try:
            # Run ARP table scan
            out = subprocess.check_output(['arp', '-a']).decode('utf-8', errors='ignore')
            found_this_cycle = set()
            now = time.time()

            # Parse ARP table output
            for line in out.splitlines():
                if 'dynamic' in line.lower():
                    parts = line.split()
                    if len(parts) >= 2:
                        ip = parts[0]
                        mac = parts[1]
                        
                        # Track this device
                        found_this_cycle.add(ip)
                        
                        if ip not in active_devices:
                            # New Device Discovered
                            active_devices[ip] = {
                                "mac": mac,
                                "last_seen": now,
                                "status": "active",
                                "isMalicious": False
                            }
                            event = {
                                "type": "NEW_DEVICE",
                                "ip": ip,
                                "mac": mac,
                                "isMalicious": False,
                                "timestamp": now
                            }
                            # Send broadcast
                            dead_conns = set()
                            for conn in network_connections:
                                try:
                                    await conn.send_json(event)
                                except Exception:
                                    dead_conns.add(conn)
                            network_connections.difference_update(dead_conns)
                        else:
                            # Update existing device timestamp
                            active_devices[ip]["last_seen"] = now

            # Check for devices that have disappeared (timeout after 15 seconds)
            removed = []
            for ip, data in list(active_devices.items()):
                if ip not in found_this_cycle:
                    if now - data["last_seen"] > 15:
                        removed.append(ip)
                        event = {
                            "type": "DEVICE_REMOVED",
                            "ip": ip,
                            "mac": data["mac"],
                            "timestamp": now
                        }
                        # Send removal broadcast
                        dead_conns = set()
                        for conn in network_connections:
                            try:
                                await conn.send_json(event)
                            except Exception:
                                dead_conns.add(conn)
                        network_connections.difference_update(dead_conns)

            # Cleanup removed devices from memory
            for ip in removed:
                del active_devices[ip]

        except Exception as e:
            logger.error(f"Error in network scanner task: {e}")
            
        await asyncio.sleep(5)  # Scan every 5 seconds

@app.on_event("startup")
async def startup_event():
    logger.info("Starting simulation loop...")
    asyncio.create_task(simulation_loop())
    
    logger.info("Starting background real-time local network scanner...")
    asyncio.create_task(network_scanner_task())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.add(websocket)
    logger.info(f"Client connected. Total clients: {len(active_connections)}")
    try:
        while True:
            # Wait for any messages from client (e.g., toggle attack)
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("action") == "toggle_attack":
                    engine.trigger_attack_mode()
                elif msg.get("action") == "block_ip":
                    ip = msg.get("ip")
                    if ip:
                        engine.blocked_ips.add(ip)
                        db = SessionLocal()
                        try:
                            if not db.query(Mitigation).filter(Mitigation.ip == ip).first():
                                db.add(Mitigation(ip=ip))
                                db.commit()
                        finally:
                            db.close()
                        logger.info(f"Blocked IP: {ip}")
                elif msg.get("action") == "unblock_ip":
                    ip = msg.get("ip")
                    if ip:
                        engine.blocked_ips.discard(ip)
                        db = SessionLocal()
                        try:
                            db.query(Mitigation).filter(Mitigation.ip == ip).delete()
                            db.commit()
                        finally:
                            db.close()
                        logger.info(f"Unblocked IP: {ip}")
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        logger.info("Client disconnected")
    finally:
        active_connections.discard(websocket)

network_connections = set()
active_devices = {}

@app.websocket("/ws/network")
async def websocket_network_endpoint(websocket: WebSocket):
    await websocket.accept()
    network_connections.add(websocket)
    logger.info(f"Network UI client connected. Total clients: {len(network_connections)}")
    
    # Send all currently known devices immediately upon connection
    for ip, data in list(active_devices.items()):
        try:
            await websocket.send_json({
                "type": "NEW_DEVICE",
                "ip": ip,
                "mac": data["mac"],
                "isMalicious": data.get("isMalicious", False),
                "timestamp": data["last_seen"]
            })
        except Exception:
            pass

    try:
        while True:
            # Keep connection alive, listen for triggers
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("action") == "trigger_live_attack":
                    import random
                    import time
                    candidates = [ip for ip, d in active_devices.items() if not d.get("isMalicious")]
                    if candidates:
                        target_ip = random.choice(candidates)
                        active_devices[target_ip]["isMalicious"] = True
                        
                        event = {
                            "type": "DEVICE_UPDATE",
                            "ip": target_ip,
                            "mac": active_devices[target_ip]["mac"],
                            "isMalicious": True,
                            "timestamp": time.time()
                        }
                        dead_conns = set()
                        for conn in network_connections:
                            try:
                                await conn.send_json(event)
                            except Exception:
                                dead_conns.add(conn)
                        network_connections.difference_update(dead_conns)
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        logger.info("Network UI client disconnected")
    finally:
        network_connections.discard(websocket)

@app.get("/api/logs/export")
async def export_logs(
    prediction: str = None, 
    date: str = None, 
    ip: str = None, 
    protocol: str = None, 
    db: Session = Depends(get_db)
):
    query = db.query(TrafficLog)
    if prediction and prediction != 'All':
        query = query.filter(TrafficLog.prediction == prediction)
    if date:
        query = query.filter(TrafficLog.timestamp.like(f"{date}%"))
    if ip:
        query = query.filter((TrafficLog.src.like(f"%{ip}%")) | (TrafficLog.dst.like(f"%{ip}%")))
    if protocol and protocol != 'All':
        query = query.filter(TrafficLog.protocol == protocol)

    logs = query.order_by(TrafficLog.timestamp.asc()).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Timestamp", "Source", "Destination", "Protocol", "Size", "Prediction", "Confidence"])
    
    for log in logs:
        writer.writerow([log.id, log.timestamp, log.src, log.dst, log.protocol, log.size, log.prediction, log.confidence])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=netflow_export_{date or 'all'}.csv"}
    )

@app.get("/api/stats/hourly")
async def get_hourly_stats(date: str = Query(...), db: Session = Depends(get_db)):
    # Group by the hour part of the timestamp
    # SQLite/MySQL compatible extraction
    hourly_counts = db.query(
        func.substr(TrafficLog.timestamp, 12, 2).label('hour'),
        func.count(TrafficLog.id).label('total'),
        func.sum(case((TrafficLog.prediction == 'Malicious', 1), else_=0)).label('malicious')
    ).filter(TrafficLog.timestamp.like(f"{date}%")).group_by('hour').all()
    
    # Initialize all 24 hours
    result = {f"{h:02d}": {"total": 0, "malicious": 0} for h in range(24)}
    for hour, total, malicious in hourly_counts:
        if hour in result:
            result[hour] = {"total": int(total), "malicious": int(malicious or 0)}
            
    return [{"hour": h, **data} for h, data in sorted(result.items())]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)
