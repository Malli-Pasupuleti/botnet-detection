import asyncio
import logging
import random
import math
import subprocess
import time
from datetime import datetime
import pandas as pd

from ml_engine.classifier import classifier
from repositories.traffic import traffic_repo
from services.mitigation import MitigationService

logger = logging.getLogger(__name__)

PHASES = ['IDLE', 'RECON', 'PROPAGATION', 'DDOS', 'CLEANUP']

class SimulationEngine:
    def __init__(self):
        self.phase_index = 0
        self.ticks_in_phase = 0
        self.is_manual_mode = False
        
        self.phase_durations = {
            'IDLE': 8,
            'RECON': 10,
            'PROPAGATION': 12,
            'DDOS': 15,
            'CLEANUP': 8
        }
        
        self.mal_chances = {
            'IDLE': 0.1,
            'RECON': 0.3,
            'PROPAGATION': 0.6,
            'DDOS': 0.9,
            'CLEANUP': 0.05
        }
        
        self.nodes = [
            {
                "id": "SYS-LOCALHOST", "ip": "127.0.0.1", "name": "My Laptop", "type": "server", 
                "traffic": 0, "status": "Active", "isMalicious": False, "isCompromised": False, 
                "cpu_usage": 15.0, "ram_usage": 32.0, "latency_ms": 1, "uptime_s": 3600, 
                "os": "Local OS", "region": "Local Network", "hardware": "Main Machine"
            },
            {
                "id": "SRV-WEB-01", "ip": "192.168.1.10", "name": "Web Server-01", "type": "server", 
                "traffic": 0, "status": "Active", "isMalicious": False, "isCompromised": False,
                "cpu_usage": 45.0, "ram_usage": 60.0, "latency_ms": 12
            },
            {
                "id": "DB-PROD", "ip": "192.168.1.50", "name": "MySQL-Prod", "type": "database", 
                "traffic": 0, "status": "Active", "isMalicious": False, "isCompromised": False,
                "cpu_usage": 20.0, "ram_usage": 85.0, "latency_ms": 5
            },
            {
                "id": "FW-GATEWAY", "ip": "192.168.1.1", "name": "Cisco Firewall", "type": "firewall", 
                "traffic": 0, "status": "Active", "isMalicious": False, "isCompromised": False,
                "cpu_usage": 10.0, "ram_usage": 15.0, "latency_ms": 2
            }
        ]
        
        self.connections = []
        self.traffic_counts = [0]
        self.logs = []
        self.alerts = []
        self.chart_data = [{"name": "SYS-LOCALHOST", "normal": 0, "malicious": 0}]
        self.packets = []
        
        self.total_packets = 0
        self.total_logs = 0
        self.tpm = 12
        self.packet_id = 0
        self.log_id = 100
        
        self.active_devices = {}
        self.network_connections = set()
        self.main_ws_connections = set()

    @property
    def phase(self):
        return PHASES[self.phase_index]
        
    def get_time_string(self):
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")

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

    async def run_tick(self):
        if not self.is_manual_mode:
            self.ticks_in_phase += 1
            if self.ticks_in_phase >= self.phase_durations[self.phase]:
                self.phase_index = (self.phase_index + 1) % len(PHASES)
                self.ticks_in_phase = 0

        mal_chance = self.mal_chances[self.phase]
        packets_per_tick = 2 if self.phase == 'IDLE' else (12 if self.phase == 'DDOS' else 6)
        
        blocked_ips = MitigationService.get_blocked_ips()

        for _ in range(packets_per_tick):
            self.packet_id += 1
            self.total_packets += 1
            
            is_mal_intent = random.random() < mal_chance
            src_node = random.choice(self.nodes)
            dst_node = random.choice(self.nodes)
            
            if src_node['ip'] in blocked_ips:
                continue # Blocked devices cannot transmit
                
            features = self._generate_flow_features(is_mal_intent).to_dict('records')[0]
            prediction, confidence = classifier.classify_packet(features)

            traffic_data = {
                "timestamp": datetime.now(),
                "src": src_node['ip'],
                "dst": dst_node['ip'],
                "protocol": "UDP" if features['protocol_udp'] else "TCP",
                "size": int(features['packet_size_mean']),
                "prediction": prediction,
                "confidence": confidence
            }

            # Asynchronously push to MySQL repo
            await traffic_repo.log_traffic(traffic_data)
            
            # Update local logs for live dashboard feed
            self.logs.append({
                "id": self.log_id,
                "timestamp": self.get_time_string(),
                "src": traffic_data['src'],
                "dst": traffic_data['dst'],
                "protocol": traffic_data['protocol'],
                "prediction": prediction,
                "confidence": confidence
            })
            if len(self.logs) > 100:
                self.logs.pop(0)

            # Update chart data (Aggregate per tick/timeframe)
            if self.chart_data:
                last_point = self.chart_data[-1]
                if prediction == "Normal":
                    last_point['normal'] += 1
                else:
                    last_point['malicious'] += 1
            
            if prediction != "Normal":
                self.alerts.append({
                    "id": f"ALT-{self.log_id}",
                    "timestamp": self.get_time_string(),
                    "source_ip": src_node['ip'],
                    "target_ip": dst_node['ip'],
                    "threat_type": prediction,
                    "severity": confidence
                })
                # Keep memory bounds low
                if len(self.alerts) > 50:
                    self.alerts.pop(0)

            self.log_id += 1

    def get_state(self):
        return {
            "phase": self.phase,
            "phaseIndex": self.phase_index,
            "ticksInPhase": self.ticks_in_phase,
            "phaseProgress": (self.ticks_in_phase / self.phase_durations[self.phase]) * 100,
            "isManualMode": self.is_manual_mode,
            "stats": {
                "totalPackets": self.total_packets,
                "totalLogs": self.total_logs,
                "tpm": self.tpm,
                "detectionRate": 99.2
            },
            "blockedIps": list(MitigationService.get_blocked_ips()),
            "nodes": self.nodes,
            "connections": self.connections,
            "logs": self.logs[-20:],  # Only send last 20 for performance
            "alerts": self.alerts[-10:],
            "chartData": self.chart_data[-20:],
            "packets": self.packets[-20:]
        }

# Global Engine instance
sim_engine = SimulationEngine()

async def simulation_loop():
    logger.info("Starting isolated simulation background loop.")
    while True:
        try:
            await sim_engine.run_tick()
            
            state = sim_engine.get_state()
            dead_conns = set()
            for connection in sim_engine.main_ws_connections:
                try:
                    await connection.send_json(state)
                except Exception:
                    dead_conns.add(connection)
            sim_engine.main_ws_connections.difference_update(dead_conns)
            
        except Exception as e:
            logger.error(f"Error in Simulation Loop: {e}")
            
        await asyncio.sleep(1.0) # Throttled for performance

async def network_scanner_task():
    logger.info("Starting isolated local network scanner loop.")
    while True:
        try:
            out = subprocess.check_output(['arp', '-a']).decode('utf-8', errors='ignore')
            found_this_cycle = set()
            now = time.time()
            
            for line in out.splitlines():
                if 'dynamic' in line.lower():
                    parts = line.split()
                    if len(parts) >= 2:
                        ip = parts[0]
                        mac = parts[1]
                        
                        found_this_cycle.add(ip)
                        if ip not in sim_engine.active_devices:
                            sim_engine.active_devices[ip] = {
                                "mac": mac, "last_seen": now, "status": "active", "isMalicious": False
                            }
                            # Send broadcast
                            dead_conns = set()
                            for conn in sim_engine.network_connections:
                                try:
                                    await conn.send_json({
                                        "type": "NEW_DEVICE", "ip": ip, "mac": mac,
                                        "isMalicious": False, "timestamp": now
                                    })
                                except Exception:
                                    dead_conns.add(conn)
                            sim_engine.network_connections.difference_update(dead_conns)
                        else:
                            sim_engine.active_devices[ip]["last_seen"] = now

            # Check timeouts
            removed = []
            for ip, data in list(sim_engine.active_devices.items()):
                if ip not in found_this_cycle and now - data["last_seen"] > 15:
                    removed.append(ip)
                    dead_conns = set()
                    for conn in sim_engine.network_connections:
                        try:
                            await conn.send_json({
                                "type": "DEVICE_REMOVED", "ip": ip, "mac": data["mac"], "timestamp": now
                            })
                        except Exception:
                            dead_conns.add(conn)
                    sim_engine.network_connections.difference_update(dead_conns)

            for ip in removed:
                del sim_engine.active_devices[ip]

        except Exception as e:
            logger.error(f"Network scanner error: {e}")
            
        await asyncio.sleep(5)
