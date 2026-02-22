from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class Device(Base):
    __tablename__ = "devices"

    # String lengths required for MySQL indexing
    ip = Column(String(50), primary_key=True, index=True)
    mac = Column(String(50), unique=True, index=True)
    name = Column(String(100))
    type = Column(String(50), default="unknown")
    status = Column(String(50), default="active")
    is_malicious = Column(Boolean, default=False)
    is_compromised = Column(Boolean, default=False)
    
    cpu_usage = Column(Float, default=0.0)
    ram_usage = Column(Float, default=0.0)
    latency_ms = Column(Integer, default=0)
    uptime_s = Column(Integer, default=0)
    
    first_seen = Column(DateTime, server_default=func.now())
    last_seen = Column(DateTime, server_default=func.now(), onupdate=func.now())

class TrafficLog(Base):
    __tablename__ = "traffic_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, server_default=func.now(), index=True)
    src = Column(String(50), index=True)
    dst = Column(String(50), index=True)
    protocol = Column(String(20))
    size = Column(Integer)
    prediction = Column(String(50))
    confidence = Column(String(20))

class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, server_default=func.now())
    source_ip = Column(String(50), index=True)
    target_ip = Column(String(50), index=True)
    threat_type = Column(String(100))
    severity = Column(String(20))
    resolved = Column(Boolean, default=False)

class MitigationRule(Base):
    __tablename__ = "mitigation_rules"

    ip = Column(String(50), primary_key=True, index=True)
    reason = Column(String(255))
    blocked_at = Column(DateTime, server_default=func.now())
    blocked_by = Column(String(50), default="system")

class SimulationSession(Base):
    __tablename__ = "simulation_sessions"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    start_time = Column(DateTime, server_default=func.now())
    end_time = Column(DateTime, nullable=True)
    max_phase_reached = Column(String(50))
    total_packets = Column(Integer, default=0)
