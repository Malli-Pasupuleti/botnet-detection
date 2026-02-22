import { useState, useEffect, useCallback, useRef } from 'react';

// Basic initial state until WebSocket connects
const initialState = {
    phase: 'IDLE',
    phaseIndex: 0,
    ticksInPhase: 0,
    phaseProgress: 0,
    isManualMode: false,
    nodes: [],
    connections: [],
    trafficCounts: [],
    logs: [],
    alerts: [],
    chartData: [],
    packets: [],
    stats: {
        totalPackets: 0,
        totalLogs: 0,
        tpm: 0,
        detectionRate: 0
    },
    blockedIps: [],
    config: {
        phaseDurations: {},
        malChances: {}
    }
};

export default function useSimulation() {
    const [gameState, setGameState] = useState(initialState);
    const wsRef = useRef(null);

    // Command Dispatchers
    const toggleAttackMode = useCallback(() => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ action: "toggle_attack" }));
        }
    }, []);

    const blockIp = useCallback((ip) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ action: "block_ip", ip }));
        }
    }, []);

    const unblockIp = useCallback((ip) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ action: "unblock_ip", ip }));
        }
    }, []);

    const fetchLogs = useCallback(async (page = 1, prediction = 'All', date = '', ip = '', protocol = 'All') => {
        let url = `http://localhost:8001/api/logs?page=${page}&prediction=${prediction}`;
        if (date) url += `&date=${date}`;
        if (ip) url += `&ip=${encodeURIComponent(ip)}`;
        if (protocol && protocol !== 'All') url += `&protocol=${protocol}`;
        const res = await fetch(url, { headers: { "Authorization": "Bearer botnet-secret-token" } });
        return await res.json();
    }, []);

    const fetchHourlyTrend = useCallback(async (date) => {
        const res = await fetch(`http://localhost:8001/api/stats/hourly?date=${date}`, { headers: { "Authorization": "Bearer botnet-secret-token" } });
        return await res.json();
    }, []);

    const fetchNodeTelemetry = useCallback(async (nodeId) => {
        const res = await fetch(`http://localhost:8001/api/nodes/${nodeId}/telemetry`, { headers: { "Authorization": "Bearer botnet-secret-token" } });
        return await res.json();
    }, []);

    const fetchStatsSummary = useCallback(async () => {
        const res = await fetch('http://localhost:8001/api/stats/summary', { headers: { "Authorization": "Bearer botnet-secret-token" } });
        return await res.json();
    }, []);

    const updateConfig = useCallback(async (config) => {
        const res = await fetch('http://localhost:8001/api/config', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer botnet-secret-token'
            },
            body: JSON.stringify(config)
        });
        return await res.json();
    }, []);

    useEffect(() => {
        // Connect to FastAPI WebSocket Backend
        const connectWs = () => {
            const ws = new WebSocket('ws://localhost:8001/ws');

            ws.onopen = () => {
                console.log('Connected to ML Backend WebSocket');
            };

            ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    setGameState(prev => ({ ...prev, ...data }));
                } catch (err) {
                    console.error("Failed to parse websocket message", err);
                }
            };

            ws.onerror = (error) => {
                console.error("WebSocket Error:", error);
            };

            ws.onclose = () => {
                console.log("WebSocket Disconnected. Reconnecting in 3s...");
                setTimeout(connectWs, 3000);
            };

            wsRef.current = ws;
        };

        connectWs();

        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, []);

    const scanLocalNetwork = useCallback(async () => {
        const res = await fetch('http://localhost:8001/api/scan-network', {
            method: 'POST',
            headers: { "Authorization": "Bearer botnet-secret-token" }
        });
        return await res.json();
    }, []);

    return {
        ...gameState,
        toggleAttackMode,
        blockIp,
        unblockIp,
        fetchLogs,
        fetchHourlyTrend,
        fetchNodeTelemetry,
        fetchStatsSummary,
        updateConfig,
        scanLocalNetwork
    };
}
