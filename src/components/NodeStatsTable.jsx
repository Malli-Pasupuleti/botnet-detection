import { motion } from 'framer-motion';
import { useSimulationContext } from '../context/SimulationContext';
import { Server, Monitor, Skull, Database, Globe, Shield, Wifi, Cpu, AlertTriangle, Activity } from 'lucide-react';

const typeIcons = {
    server: Server,
    workstation: Monitor,
    malicious: Skull,
    database: Database,
    gateway: Globe,
    firewall: Shield,
    monitor: Monitor,
    client: Wifi,
};

export default function NodeStatsTable() {
    const { nodes, trafficCounts } = useSimulationContext();

    // Helper to determine risk level
    const getRiskLevel = (node) => {
        if (node.isMalicious) return { label: 'CRITICAL', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' };
        if (node.status === 'Overloaded') return { label: 'HIGH', color: 'text-red-300', bg: 'bg-red-500/20', border: 'border-red-500/50' };
        if (node.isCompromised) return { label: 'ELEVATED', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' };
        return { label: 'LOW', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' };
    };

    // Formatter for uptime
    const formatUptime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        return `${h}h ${m}m`;
    };

    return (
        <div className="glass rounded-2xl border border-indigo-500/20 overflow-hidden flex flex-col mt-6">
            <div className="p-4 border-b border-indigo-500/20 bg-main-accent/10 flex items-center gap-2">
                <Database className="text-indigo-400" size={18} />
                <h2 className="text-sm font-bold text-main-text tracking-wide">System Nodes High-Fidelity Telemetry</h2>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-indigo-500/10 bg-main-surface/50 text-xs text-main-muted uppercase tracking-widest">
                            <th className="p-4 font-semibold text-main-muted">Node Identity</th>
                            <th className="p-4 font-semibold text-main-muted">System Status</th>
                            <th className="p-4 font-semibold text-main-muted">Network I/O</th>
                            <th className="p-4 font-semibold text-main-muted">CPU</th>
                            <th className="p-4 font-semibold text-main-muted">RAM</th>
                            <th className="p-4 font-semibold text-main-muted">Latency</th>
                            <th className="p-4 font-semibold text-main-muted">Threat Risk</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm divide-y divide-indigo-500/10">
                        {nodes.map((node, i) => {
                            const trafficCount = trafficCounts[i];
                            const Icon = typeIcons[node.type] || Server;
                            const risk = getRiskLevel(node);

                            const isOverloaded = node.status === 'Overloaded';
                            const isMal = node.isMalicious;
                            const isCompromised = node.isCompromised || node.status === 'Compromised';

                            return (
                                <motion.tr
                                    key={node.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className={`transition-colors hover:bg-main-accent/5 ${isMal ? 'bg-red-500/5' : isCompromised ? 'bg-orange-500/5' : ''}`}
                                >
                                    {/* Identity */}
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isMal || isOverloaded ? 'bg-red-500/20 text-red-400' : isCompromised ? 'bg-orange-500/20 text-orange-400' : 'bg-indigo-500/20 text-indigo-400'}`}>
                                                <Icon size={16} />
                                            </div>
                                            <div>
                                                <div className={`font-bold ${isMal || isOverloaded ? 'text-red-300' : 'text-main-text'}`}>{node.name}</div>
                                                <div className="text-[10px] text-main-muted mono flex items-center gap-2">
                                                    <span className="text-indigo-400 font-bold">{node.id}</span>
                                                    {node.ip}
                                                    <span className="text-main-muted bg-main-surface px-1 rounded border border-indigo-500/10">{formatUptime(node.uptime_s)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </td>

                                    {/* Status */}
                                    <td className="p-4">
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${node.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                            node.status === 'Idle' ? 'bg-slate-500/10 text-slate-400 border-slate-500/20' :
                                                node.status === 'Compromised' ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' :
                                                    'bg-red-500/20 text-red-400 border-red-500/50 animate-pulse'
                                            }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${node.status === 'Active' ? 'bg-emerald-400 pulse' : node.status === 'Overloaded' ? 'bg-red-500' : node.status === 'Compromised' ? 'bg-orange-400' : 'bg-slate-400'}`}></span>
                                            {node.status}
                                        </span>
                                    </td>

                                    {/* Network I/O */}
                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            <Wifi size={14} className={isMal || isOverloaded ? 'text-red-400' : isCompromised ? 'text-orange-400' : 'text-indigo-400'} />
                                            <span className={`mono font-bold ${isMal || isOverloaded ? 'text-red-300' : isCompromised ? 'text-orange-300' : 'text-indigo-300'}`}>
                                                {trafficCount?.toLocaleString()}
                                            </span>
                                            <span className="text-[10px] text-slate-500">pkt/s</span>
                                        </div>
                                    </td>

                                    {/* CPU Usage */}
                                    <td className="p-4">
                                        <div className="flex flex-col gap-1 w-20">
                                            <div className="flex items-center justify-between text-[10px] mono">
                                                <span className={`${node.cpu_usage > 80 ? 'text-red-400' : 'text-slate-300'}`}>{node.cpu_usage}%</span>
                                            </div>
                                            <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                                                <motion.div
                                                    className={`h-full ${node.cpu_usage > 80 ? 'bg-red-500' : node.cpu_usage > 50 ? 'bg-orange-500' : 'bg-indigo-500'}`}
                                                    animate={{ width: `${node.cpu_usage}%` }}
                                                />
                                            </div>
                                        </div>
                                    </td>

                                    {/* RAM Usage */}
                                    <td className="p-4">
                                        <div className="flex flex-col gap-1 w-20">
                                            <div className="flex items-center justify-between text-[10px] mono">
                                                <span className={`${node.ram_usage > 80 ? 'text-red-400' : 'text-slate-300'}`}>{node.ram_usage}%</span>
                                            </div>
                                            <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                                                <motion.div
                                                    className={`h-full ${node.ram_usage > 80 ? 'bg-red-500' : node.ram_usage > 50 ? 'bg-orange-500' : 'bg-cyan-500'}`}
                                                    animate={{ width: `${node.ram_usage}%` }}
                                                />
                                            </div>
                                        </div>
                                    </td>

                                    {/* Latency */}
                                    <td className="p-4">
                                        <div className="flex items-center gap-1.5 mono text-[11px]">
                                            <Activity size={10} className={node.latency_ms > 100 ? 'text-red-400' : 'text-indigo-400'} />
                                            <span className={node.latency_ms > 100 ? 'text-red-300' : 'text-slate-300'}>
                                                {node.latency_ms}ms
                                            </span>
                                        </div>
                                    </td>

                                    {/* Risk */}
                                    <td className="p-4 text-right">
                                        <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded bg-black/40 border ${risk.border}`}>
                                            {risk.label === 'CRITICAL' || risk.label === 'HIGH' ? <AlertTriangle size={12} className={risk.color} /> : <Shield size={12} className={risk.color} />}
                                            <span className={`text-[10px] font-bold tracking-widest ${risk.color}`}>{risk.label}</span>
                                        </div>
                                    </td>
                                </motion.tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
