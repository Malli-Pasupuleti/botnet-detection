import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSimulationContext } from '../context/SimulationContext';
import NetworkNode from '../components/NetworkNode';
import AttackPhasePanel from '../components/AttackPhasePanel';
import LiveFeed from '../components/LiveFeed';
import AlertPanel from '../components/AlertPanel';
import NodeStatsTable from '../components/NodeStatsTable';
import { Activity, Wifi, AlertTriangle, Cpu, ShieldAlert } from 'lucide-react';

const RADIUS = 230;
const CENTER_X = 310;
const CENTER_Y = 310;
const SVG_SIZE = 620;

function getNodePos(index, total) {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
    return {
        x: CENTER_X + RADIUS * Math.cos(angle),
        y: CENTER_Y + RADIUS * Math.sin(angle),
    };
}

// Animated packet along an SVG path
function DataPacket({ x1, y1, x2, y2, color, delay }) {
    return (
        <motion.circle
            cx={x1} cy={y1} r={4}
            fill={color}
            initial={{ offsetDistance: '0%', opacity: 1, x: x1, y: y1 }}
            animate={{ x: x2, y: y2, opacity: [1, 1, 0] }}
            transition={{ duration: 1.2 + Math.random(), delay: delay / 1000, ease: "easeInOut" }}
            style={{ filter: `drop-shadow(0 0 4px ${color})` }}
        />
    );
}

export default function NetworkPage() {
    const {
        phase, phaseProgress, stats, blockedIps,
        trafficCounts, logs, alerts,
        blockIp, unblockIp,
        nodes: simNodes
    } = useSimulationContext();
    const [liveDevices, setLiveDevices] = useState({});
    const [wsConnected, setWsConnected] = useState(false);
    const wsRef = useRef(null);

    useEffect(() => {
        let reconnectTimeout;

        const connect = () => {
            const ws = new WebSocket('ws://localhost:8001/ws/network');
            wsRef.current = ws;

            ws.onopen = () => {
                setWsConnected(true);
            };

            ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.type === 'NEW_DEVICE') {
                        setLiveDevices(prev => ({
                            ...prev,
                            [data.ip]: {
                                id: `REAL-${data.mac.replace(/[:-]/g, '').slice(0, 6).toUpperCase()}`,
                                ip: data.ip,
                                mac: data.mac,
                                name: `Device-${data.mac.slice(-5).toUpperCase()}`,
                                isMalicious: data.isMalicious || false
                            }
                        }));
                    } else if (data.type === 'DEVICE_REMOVED') {
                        setLiveDevices(prev => {
                            const updated = { ...prev };
                            delete updated[data.ip];
                            return updated;
                        });
                    } else if (data.type === 'DEVICE_UPDATE') {
                        setLiveDevices(prev => {
                            if (!prev[data.ip]) return prev;
                            return {
                                ...prev,
                                [data.ip]: { ...prev[data.ip], isMalicious: data.isMalicious }
                            };
                        });
                    }
                } catch (e) {
                    console.error("WebSocket message parse error:", e);
                }
            };

            ws.onclose = () => {
                setWsConnected(false);
                reconnectTimeout = setTimeout(connect, 3000);
            };
        };

        connect();

        return () => {
            clearTimeout(reconnectTimeout);
            if (wsRef.current) wsRef.current.close();
        };
    }, []);

    // Merge simulated nodes and discovered live devices
    const getUnifiedNodes = () => {
        // Start with simulated nodes
        const baseNodes = simNodes || [];
        const seenIps = new Set(baseNodes.map(n => n.ip));

        // Add discovered devices that aren't already represented
        const discovered = Object.values(liveDevices)
            .filter(dev => !seenIps.has(dev.ip))
            .map(dev => ({
                ...dev,
                status: 'Active',
                isReal: true
            }));

        const combined = [...baseNodes, ...discovered];

        // Ensure Local Host (127.0.0.1) is at index 0 for the center focus
        const hostIndex = combined.findIndex(n => n.ip === '127.0.0.1');
        if (hostIndex > 0) {
            const [host] = combined.splice(hostIndex, 1);
            combined.unshift(host);
        }

        return combined;
    };

    const nodes = getUnifiedNodes();

    // Radial layout: index 0 goes in center.
    // The rest form a circle around it.
    const positions = nodes.map((node, i) => {
        if (i === 0 || node.ip === '127.0.0.1') return { x: CENTER_X, y: CENTER_Y };
        const angle = ((i - 1) / (nodes.length - 1)) * 2 * Math.PI - Math.PI / 2;
        return {
            x: CENTER_X + RADIUS * Math.cos(angle),
            y: CENTER_Y + RADIUS * Math.sin(angle)
        };
    });

    const [selectedNode, setSelectedNode] = useState(null);
    const isDDoS = phase === 'DDOS';

    if (!wsConnected && nodes.length === 0) {
        return (
            <div className="min-h-screen pt-32 flex flex-col items-center justify-center bg-main-bg text-main-muted cyber-grid transition-colors duration-300">
                <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
                <p className="text-sm font-medium tracking-widest uppercase mono">Initializing Raw Socket Scanner...</p>
                <p className="text-[10px] text-main-muted/60 mt-2">Connecting to ws://localhost:8001/ws/network</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-16 cyber-grid overflow-hidden bg-main-bg text-main-text transition-colors duration-300">
            <div className="max-w-[1400px] mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-main-text flex items-center gap-2">
                            <Wifi className="text-indigo-400" size={20} />
                            Network Simulation
                        </h1>
                        <p className="text-slate-500 text-sm mt-0.5">Live botnet propagation visualization</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => {
                                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                                    wsRef.current.send(JSON.stringify({ action: "trigger_live_attack" }));
                                }
                            }}
                            className="glass px-3 py-2 rounded-lg flex items-center gap-2 text-xs hover:bg-orange-500/20 transition-all border border-orange-500/30 group"
                        >
                            <AlertTriangle size={14} className="text-orange-400 group-hover:animate-pulse" />
                            <span className="font-bold text-orange-300 tracking-wider">SIMULATE LIVE ATTACK</span>
                        </button>
                        <div className="glass px-3 py-2 rounded-lg flex items-center gap-2 text-xs border border-emerald-500/30">
                            <Wifi size={14} className="text-emerald-400 animate-pulse" />
                            <span className="font-bold text-emerald-300 tracking-wider">LIVE SCAN ACTIVE</span>
                        </div>
                        <div className="glass px-3 py-2 rounded-lg flex items-center gap-2 text-xs">
                            <Activity size={12} className="text-emerald-400" />
                            <span className="text-slate-400">Total Packets:</span>
                            <span className="mono font-bold text-white tracking-widest">{stats.totalPackets.toLocaleString()}</span>
                        </div>
                        {isDDoS && (
                            <div className="glass-danger px-4 py-2 rounded-lg flex items-center gap-2 text-xs border border-red-500/50 glow-red">
                                <AlertTriangle size={14} className="text-red-400 animate-pulse" />
                                <span className="text-red-300 font-bold tracking-widest uppercase">CRITICAL: Active Attack</span>
                            </div>
                        )}
                        {phase === 'CLEANUP' && (
                            <div className="glass px-3 py-2 rounded-lg flex items-center gap-2 text-xs border border-indigo-500/30">
                                <ShieldAlert size={12} className="text-indigo-400 animate-pulse" />
                                <span className="text-indigo-300 font-bold uppercase">Mitigation Active</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Attack Phase Banner */}
                <div className="mb-6">
                    <AttackPhasePanel phase={phase} progress={phaseProgress} />
                </div>

                {/* Main layout */}
                <div className="flex flex-col xl:flex-row gap-6">
                    {/* Network visualization */}
                    <div className="flex-1">
                        <div className={`glass rounded-2xl p-4 relative overflow-hidden border ${isDDoS ? 'border-red-500/20' : 'border-indigo-500/10'}`}>
                            {/* Background glow for malicious node */}
                            <div className="absolute inset-0 pointer-events-none">
                                <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 ${isDDoS ? 'bg-red-600/15 animate-ping' : 'bg-red-600/5 pulse'} rounded-full blur-3xl`} />
                            </div>

                            {/* SVG for connections and packets */}
                            <div className="relative flex items-center justify-center">
                                <svg
                                    width={SVG_SIZE} height={SVG_SIZE}
                                    className="max-w-full"
                                    viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
                                >
                                    <defs>
                                        <filter id="glow-indigo">
                                            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                                            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
                                        </filter>
                                        <filter id="glow-red">
                                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                                            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
                                        </filter>
                                        <filter id="glow-orange">
                                            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                                            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
                                        </filter>
                                    </defs>

                                    {/* Connection lines */}
                                    {/* Connection lines (Star Topology from Center Node) */}
                                    {nodes.map((node, i) => {
                                        if (i === 0) return null; // Center node

                                        const p1 = positions[0]; // Center
                                        const p2 = positions[i]; // Spoke
                                        const isBlocked = blockedIps && blockedIps.includes(node.ip);

                                        let strokeColor = 'rgba(99,102,241,0.2)';
                                        let filter = 'none';
                                        let dashArray = '';

                                        if (isBlocked) {
                                            strokeColor = 'rgba(71,85,105,0.2)'; // muted slate
                                            dashArray = '2 4';
                                        } else if (node.isMalicious) {
                                            strokeColor = 'rgba(239,68,68,0.3)';
                                            filter = 'url(#glow-red)';
                                            dashArray = '4 4';
                                        }

                                        return (
                                            <line
                                                key={`conn-0-${i}`}
                                                x1={p1.x} y1={p1.y}
                                                x2={p2.x} y2={p2.y}
                                                stroke={strokeColor}
                                                strokeWidth={!isBlocked && node.isMalicious ? 2 : 1}
                                                strokeDasharray={dashArray}
                                                filter={filter}
                                                className="transition-all duration-500"
                                            />
                                        );
                                    })}

                                    {/* Data packets (Hidden in Live Scanner Mode) */}
                                </svg>

                                {/* Nodes absolutely positioned over SVG */}
                                {nodes.map((node, i) => {
                                    const pos = positions[i];
                                    return (
                                        <NetworkNode
                                            key={node.id}
                                            node={node}
                                            trafficCount={trafficCounts[i]}
                                            isSelected={selectedNode?.id === node.id}
                                            onClick={setSelectedNode}
                                            style={{
                                                left: `calc(${(pos.x / SVG_SIZE) * 100}% - 65px)`,
                                                top: `calc(${(pos.y / SVG_SIZE) * 100}% - 54px)`,
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        {/* Node info panel when selected */}
                        <AnimatePresence>
                            {selectedNode && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 10 }}
                                    className={`mt-4 p-4 rounded-xl ${selectedNode.status === 'Overloaded' ? 'glass-danger glow-red' : selectedNode.isCompromised ? 'bg-orange-500/10 border-orange-500/30' : selectedNode.isMalicious ? 'glass-danger' : 'glass'} border`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Cpu size={16} className={selectedNode.isMalicious ? 'text-red-400' : selectedNode.isCompromised ? 'text-orange-400' : 'text-indigo-400'} />
                                            <div>
                                                <span className="font-bold text-white text-lg">{selectedNode.name}</span>
                                                <span className="text-slate-500 text-xs ml-3 mono">{selectedNode.id} • {selectedNode.ip}</span>
                                                {selectedNode.isMalicious && (
                                                    <span className="ml-3 text-xs text-red-400 font-bold bg-red-500/20 px-2 py-0.5 rounded-full uppercase">Command & Control Server</span>
                                                )}
                                                {selectedNode.status === 'Overloaded' && (
                                                    <span className="ml-3 text-[10px] text-red-300 font-bold bg-red-600/40 px-2 py-0.5 rounded animate-pulse uppercase tracking-wider">CRITICAL OVERLOAD</span>
                                                )}
                                                {selectedNode.status === 'Compromised' && (
                                                    <span className="ml-3 text-[10px] text-orange-300 font-bold bg-orange-600/20 px-2 py-0.5 rounded uppercase tracking-wider">Infected</span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {blockedIps.includes(selectedNode.ip) ? (
                                                <button
                                                    onClick={() => unblockIp(selectedNode.ip)}
                                                    className="px-3 py-1 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 text-[10px] font-bold uppercase transition-all hover:bg-emerald-500/30"
                                                >
                                                    Restore Node
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => blockIp(selectedNode.ip)}
                                                    className="px-3 py-1 rounded bg-red-500/20 border border-red-500/50 text-red-400 text-[10px] font-bold uppercase transition-all hover:bg-red-500/30"
                                                >
                                                    Block IP
                                                </button>
                                            )}
                                            <button onClick={() => setSelectedNode(null)} className="text-slate-500 hover:text-white text-lg leading-none ml-2">×</button>
                                        </div>
                                    </div>

                                    {/* Stats grid for selected node */}
                                    <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div className="bg-black/20 rounded-lg p-2 border border-white/5">
                                            <div className="text-[10px] text-slate-500 uppercase mb-1">CPU Load</div>
                                            <div className="flex items-center gap-2">
                                                <div className="h-1.5 flex-1 bg-slate-800 rounded-full overflow-hidden">
                                                    <motion.div
                                                        className={`h-full ${selectedNode.cpu_usage > 80 ? 'bg-red-500' : 'bg-indigo-500'}`}
                                                        animate={{ width: `${selectedNode.cpu_usage}%` }}
                                                    />
                                                </div>
                                                <span className="mono text-xs font-bold text-white">{selectedNode.cpu_usage}%</span>
                                            </div>
                                        </div>
                                        <div className="bg-black/20 rounded-lg p-2 border border-white/5">
                                            <div className="text-[10px] text-slate-500 uppercase mb-1">RAM Usage</div>
                                            <div className="flex items-center gap-2">
                                                <div className="h-1.5 flex-1 bg-slate-800 rounded-full overflow-hidden">
                                                    <motion.div
                                                        className={`h-full ${selectedNode.ram_usage > 80 ? 'bg-red-500' : 'bg-cyan-500'}`}
                                                        animate={{ width: `${selectedNode.ram_usage}%` }}
                                                    />
                                                </div>
                                                <span className="mono text-xs font-bold text-white">{selectedNode.ram_usage}%</span>
                                            </div>
                                        </div>
                                        <div className="bg-black/20 rounded-lg p-2 border border-white/5">
                                            <div className="text-[10px] text-slate-500 uppercase mb-1">Latency</div>
                                            <div className="text-xs font-bold text-indigo-300 mono">{selectedNode.latency_ms}ms</div>
                                        </div>
                                        <div className="bg-black/20 rounded-lg p-2 border border-white/5">
                                            <div className="text-[10px] text-slate-500 uppercase mb-1">Traffic</div>
                                            <div className="text-xs font-bold text-white mono">{trafficCounts[nodes.findIndex(n => n.id === selectedNode.id)]?.toLocaleString()} <span className="text-[10px] font-normal text-slate-500">PKT/S</span></div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Right Column: Live Feed & Alerts */}
                    <div className="xl:w-[380px] flex flex-col gap-4 h-[700px]">
                        {/* Live Terminal */}
                        <div className="flex-[3] glass rounded-2xl p-4 overflow-hidden border-indigo-500/10">
                            <LiveFeed logs={logs.slice(0, 40)} />
                        </div>

                        {/* Interactive Alerts */}
                        <div className="flex-[2] glass rounded-2xl p-4 overflow-hidden border-red-500/10">
                            <AlertPanel alerts={alerts} />
                        </div>
                    </div>
                </div>

                {/* Comprehensive Node Stats Table */}
                <NodeStatsTable />
            </div>
        </div >
    );
}
