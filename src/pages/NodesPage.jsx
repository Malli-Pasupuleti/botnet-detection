import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSimulationContext } from '../context/SimulationContext';
import { Server, Search, Cpu, Database, Activity, Globe, Monitor, Wifi, Shield, ArrowUpRight, X, Clock, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const typeIcons = {
    server: Server,
    workstation: Monitor,
    malicious: Monitor,
    database: Database,
    gateway: Globe,
    firewall: Shield,
    monitor: Monitor,
    client: Wifi,
};

function NodeDetailModal({ node, onClose, fetchTelemetry }) {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            const data = await fetchTelemetry(node.id);
            setHistory(data);
            setLoading(false);
        };
        load();
        const interval = setInterval(load, 5000);
        return () => clearInterval(interval);
    }, [node.id, fetchTelemetry]);

    const Icon = typeIcons[node.type] || Server;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="glass w-full max-w-2xl rounded-3xl border border-indigo-500/20 overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="p-6 border-b border-indigo-500/10 flex items-center justify-between bg-indigo-500/5">
                    <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.2)]`}>
                            <Icon size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-white uppercase tracking-tight">{node.name}</h2>
                            <p className="text-xs text-main-muted mono">{node.ip} • TYPE: {node.type.toUpperCase()}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors text-slate-500 hover:text-white">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                            { label: 'CPU LOAD', val: `${node.cpu_usage}%`, color: 'text-indigo-400', icon: Cpu },
                            { label: 'RAM USAGE', val: `${node.ram_usage}%`, color: 'text-cyan-400', icon: Database },
                            { label: 'LATENCY', val: `${node.latency_ms}ms`, color: 'text-emerald-400', icon: Zap },
                            { label: 'UPTIME', val: `${Math.floor(node.uptime_s / 60)}m`, color: 'text-amber-400', icon: Clock },
                        ].map(m => (
                            <div key={m.label} className="bg-black/40 border border-white/5 p-3 rounded-2xl">
                                <div className="text-[10px] text-main-muted font-bold uppercase mb-1 flex items-center gap-1">
                                    <m.icon size={10} />
                                    {m.label}
                                </div>
                                <div className={`text-lg font-black ${m.color} mono`}>{m.val}</div>
                            </div>
                        ))}
                    </div>

                    {/* Chart Section */}
                    <div className="bg-black/40 border border-white/5 p-5 rounded-3xl">
                        <h3 className="text-xs font-black text-white mb-6 uppercase tracking-widest flex items-center gap-2">
                            <Activity size={14} className="text-indigo-400" />
                            Resource Consumption History
                        </h3>
                        <div className="h-48 w-full">
                            {loading ? (
                                <div className="h-full flex items-center justify-center text-slate-600 text-[10px] uppercase mono">Syncing Telemetry...</div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={history} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                            </linearGradient>
                                            <linearGradient id="colorRam" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                        <XAxis dataKey="timestamp" hide />
                                        <YAxis tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '10px' }}
                                        />
                                        <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#6366f1" fillOpacity={1} fill="url(#colorCpu)" strokeWidth={2} />
                                        <Area type="monotone" dataKey="ram" name="RAM %" stroke="#06b6d4" fillOpacity={1} fill="url(#colorRam)" strokeWidth={2} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    {/* Footer Info */}
                    <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase font-black mono border-t border-white/5 pt-4">
                        <span>REGION: {node.region}</span>
                        <span>OS: {node.os}</span>
                        <span>HARDWARE: {node.hardware}</span>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
}

export default function NodesPage() {
    const { nodes, trafficCounts, blockedIps, fetchNodeTelemetry } = useSimulationContext();
    const [search, setSearch] = useState('');
    const [selectedNode, setSelectedNode] = useState(null);

    const filteredNodes = nodes.filter(n =>
        n.name.toLowerCase().includes(search.toLowerCase()) ||
        n.ip.includes(search) ||
        n.id.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="min-h-screen pt-16 cyber-grid bg-main-bg transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-main-text flex items-center gap-2">
                            <Server className="text-indigo-400" size={20} />
                            Infrastructure Inventory
                        </h1>
                        <p className="text-main-muted text-sm mt-0.5">High-fidelity analysis of network assets & hardware health</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="glass px-4 py-2 rounded-xl border border-indigo-500/20 flex items-center gap-3">
                            <div className="text-center pr-3 border-r border-indigo-500/10">
                                <div className="text-[10px] text-main-muted uppercase mb-1">Total Nodes</div>
                                <div className="text-lg font-black text-main-text">{nodes.length}</div>
                            </div>
                            <div className="text-center pl-1">
                                <div className="text-[10px] text-main-muted uppercase mb-1">Critical</div>
                                <div className="text-lg font-black text-red-500">{nodes.filter(n => n.status === 'Overloaded' || n.isMalicious).length}</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filter & Search Bar */}
                <div className="glass rounded-2xl p-4 mb-8 border border-indigo-500/10 flex flex-col md:flex-row gap-4 items-center">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-main-muted" size={16} />
                        <input
                            type="text"
                            placeholder="Search by Node Name, IP Address, or System ID..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-main-bg/50 border border-indigo-500/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-main-text focus:outline-none focus:border-indigo-500/40"
                        />
                    </div>
                    <div className="flex gap-2">
                        <span className="px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-bold text-indigo-400 uppercase tracking-widest cursor-default">
                            Filter: All Nodes
                        </span>
                    </div>
                </div>

                {/* Nodes Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredNodes.map((node, i) => {
                        const Icon = typeIcons[node.type] || Server;
                        const isBlocked = blockedIps.includes(node.ip);
                        const isHighLoad = node.cpu_usage > 75 || node.ram_usage > 80;
                        const traffic = trafficCounts[i] || 0;

                        return (
                            <motion.div
                                key={node.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: i * 0.05 }}
                                onClick={() => setSelectedNode(node)}
                                className={`glass rounded-2xl border ${isBlocked ? 'border-main-muted/30 opacity-70 grayscale' : isHighLoad ? 'border-red-500/30' : 'border-indigo-500/10'} p-5 hover:border-indigo-500/40 transition-all group cursor-pointer active:scale-95`}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isHighLoad ? 'bg-red-500/10 text-red-400' : 'bg-indigo-500/10 text-indigo-400'}`}>
                                        <Icon size={20} />
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${node.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                                            {isBlocked ? 'MITIGATED' : node.status}
                                        </span>
                                        <span className="text-[10px] text-main-muted mt-1 font-mono uppercase tracking-tighter">{node.id}</span>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <h3 className="text-sm font-black text-main-text group-hover:text-indigo-400 transition-colors uppercase tracking-tight">{node.name}</h3>
                                    <div className="text-[11px] text-main-muted mono mt-0.5">{node.ip}</div>
                                </div>

                                {/* Extended Metadata */}
                                <div className="space-y-2 mb-4 bg-main-accent/5 p-3 rounded-xl border border-indigo-500/5">
                                    <div className="flex items-center justify-between text-[10px]">
                                        <span className="text-main-muted font-bold uppercase tracking-tighter">Operating System</span>
                                        <span className="text-main-text font-mono">{node.os || 'Linux Kernel 5.x'}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-[10px]">
                                        <span className="text-main-muted font-bold uppercase tracking-tighter">Deployment Region</span>
                                        <span className="text-main-text font-mono">{node.region || 'US-East'}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-[10px]">
                                        <span className="text-main-muted font-bold uppercase tracking-tighter">Hardware Profile</span>
                                        <span className="text-main-text font-mono truncate max-w-[120px]" title={node.hardware}>{node.hardware || 'Generic x86_64'}</span>
                                    </div>
                                </div>

                                {/* Resource Metrics */}
                                <div className="grid grid-cols-2 gap-4 mb-5">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-main-muted">
                                            <span>CPU Load</span>
                                            <span className={node.cpu_usage > 80 ? 'text-red-400' : 'text-main-text'}>{node.cpu_usage}%</span>
                                        </div>
                                        <div className="h-1 w-full bg-indigo-500/5 rounded-full overflow-hidden">
                                            <div className={`h-full ${node.cpu_usage > 80 ? 'bg-red-500' : 'bg-indigo-600'}`} style={{ width: `${node.cpu_usage}%` }} />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-main-muted">
                                            <span>RAM Alloc</span>
                                            <span className={node.ram_usage > 80 ? 'text-red-400' : 'text-main-text'}>{node.ram_usage}%</span>
                                        </div>
                                        <div className="h-1 w-full bg-indigo-500/5 rounded-full overflow-hidden">
                                            <div className={`h-full ${node.ram_usage > 80 ? 'bg-red-500' : 'bg-cyan-500'}`} style={{ width: `${node.ram_usage}%` }} />
                                        </div>
                                    </div>
                                </div>

                                {/* Quick Stats & Actions */}
                                <div className="pt-4 border-t border-indigo-500/5 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-1">
                                            <Activity size={10} className="text-main-muted" />
                                            <span className="text-[10px] font-bold text-main-text mono">{traffic.toLocaleString()} <span className="text-main-muted font-normal">pk/s</span></span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Globe size={10} className="text-main-muted" />
                                            <span className="text-[10px] font-bold text-main-text mono">{node.latency_ms}ms</span>
                                        </div>
                                    </div>
                                    <Link
                                        to="/network"
                                        className="p-1.5 rounded-lg bg-main-accent/5 border border-indigo-500/10 text-indigo-400 hover:bg-indigo-600/20 transition-all opacity-0 group-hover:opacity-100"
                                        title="Jump to Network Graph"
                                    >
                                        <ArrowUpRight size={14} />
                                    </Link>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>

                <AnimatePresence>
                    {selectedNode && (
                        <NodeDetailModal
                            node={selectedNode}
                            onClose={() => setSelectedNode(null)}
                            fetchTelemetry={fetchNodeTelemetry}
                        />
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
