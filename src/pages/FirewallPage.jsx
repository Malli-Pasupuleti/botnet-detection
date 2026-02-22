import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSimulationContext } from '../context/SimulationContext';
import { ShieldCheck, ShieldAlert, X, Search, Filter, AlertTriangle, Activity, Lock, Unlock } from 'lucide-react';

export default function FirewallPage() {
    const { blockIp, unblockIp, blockedIps, stats, logs } = useSimulationContext();
    const [search, setSearch] = useState('');
    const [newIp, setNewIp] = useState('');

    const handleManualBlock = (e) => {
        e.preventDefault();
        if (newIp && !blockedIps.includes(newIp)) {
            blockIp(newIp);
            setNewIp('');
        }
    };

    const filteredBlocked = blockedIps.filter(ip => ip.includes(search));

    // Simulated mitigation events from logs
    const safeLogs = logs || [];
    const safeBlockedIps = blockedIps || [];

    const mitigationEvents = safeLogs
        .filter(l => l.prediction === 'Malicious')
        .slice(0, 10)
        .map(l => ({
            id: l.id,
            timestamp: l.timestamp,
            ip: l.src,
            action: 'RECOGNIZED',
            status: safeBlockedIps.includes(l.src) ? 'BLOCKED' : 'THREAT_ACTIVE'
        }));

    return (
        <div className="min-h-screen pt-16 cyber-grid bg-main-bg transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-main-text flex items-center gap-2">
                            <ShieldCheck className="text-indigo-400" size={20} />
                            Active Firewall Manager
                        </h1>
                        <p className="text-main-muted text-sm mt-0.5">Control mitigation policies and security boundaries</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="glass px-4 py-2 rounded-xl border border-indigo-500/20 text-center">
                            <div className="text-[10px] text-main-muted uppercase tracking-widest mb-1">Global Security Score</div>
                            <div className="text-xl font-black text-emerald-400">98.4%</div>
                        </div>
                    </div>
                </div>

                {/* Manual Management Section */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass rounded-2xl border border-indigo-500/20 p-6 mb-8 flex flex-col md:flex-row items-center justify-between gap-6"
                >
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                            <ShieldAlert size={24} />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Manual Rule Override</h3>
                            <p className="text-xs text-main-muted">Instantly block or unblock specific network endpoints</p>
                        </div>
                    </div>

                    <form onSubmit={handleManualBlock} className="flex-1 max-w-md w-full flex items-center gap-2">
                        <div className="relative flex-1">
                            <Activity className="absolute left-3 top-1/2 -translate-y-1/2 text-indigo-400/50" size={14} />
                            <input
                                type="text"
                                placeholder="Enter IPv4 Address... (e.g. 192.168.1.5)"
                                value={newIp}
                                onChange={(e) => setNewIp(e.target.value)}
                                className="w-full bg-black/40 border border-indigo-500/20 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-400/50 transition-all font-mono"
                            />
                        </div>
                        <button
                            type="submit"
                            className="bg-red-600/20 hover:bg-red-600/40 text-red-400 border border-red-500/30 px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all"
                        >
                            Block IP
                        </button>
                    </form>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left: Mitigation Policy & Blocked IPs */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="glass rounded-2xl border border-indigo-500/20 overflow-hidden flex flex-col">
                            <div className="p-4 border-b border-indigo-500/20 bg-main-accent/5 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Lock className="text-red-400" size={18} />
                                    <h2 className="text-sm font-bold text-main-text tracking-wide">Active Blocklist ({blockedIps.length})</h2>
                                </div>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-main-muted" size={12} />
                                    <input
                                        type="text"
                                        placeholder="Search IP..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="bg-main-bg/50 border border-indigo-500/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-main-text focus:outline-none focus:border-indigo-500/40"
                                    />
                                </div>
                            </div>

                            <div className="overflow-x-auto min-h-[400px]">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-main-surface/50 border-b border-indigo-500/10 text-[10px] text-main-muted uppercase tracking-widest">
                                            <th className="p-4 font-semibold">Mitigated Address</th>
                                            <th className="p-4 font-semibold">Policy Origin</th>
                                            <th className="p-4 font-semibold">Status</th>
                                            <th className="p-4 font-semibold text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-indigo-500/5">
                                        <AnimatePresence>
                                            {filteredBlocked.length === 0 ? (
                                                <tr>
                                                    <td colSpan="4" className="p-12 text-center text-main-muted italic text-sm">
                                                        No active IP blocks detected in the current policy.
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredBlocked.map((ip) => (
                                                    <motion.tr
                                                        key={ip}
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: 10 }}
                                                        className="hover:bg-main-accent/5 transition-colors group"
                                                    >
                                                        <td className="p-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                                                                    <ShieldAlert size={14} />
                                                                </div>
                                                                <span className="mono font-bold text-main-text">{ip}</span>
                                                            </div>
                                                        </td>
                                                        <td className="p-4 text-xs text-main-muted">MANUAL_OVERRIDE</td>
                                                        <td className="p-4">
                                                            <span className="px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] font-bold uppercase">Mitigated</span>
                                                        </td>
                                                        <td className="p-4 text-right">
                                                            <button
                                                                onClick={() => unblockIp(ip)}
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase hover:bg-emerald-500/20 transition-all opacity-0 group-hover:opacity-100"
                                                            >
                                                                <Unlock size={10} />
                                                                Restore Node
                                                            </button>
                                                        </td>
                                                    </motion.tr>
                                                ))
                                            )}
                                        </AnimatePresence>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Right: Security Events Log */}
                    <div className="space-y-6">
                        <div className="glass rounded-2xl border border-indigo-500/20 p-5">
                            <h2 className="text-sm font-bold text-main-text mb-4 flex items-center gap-2">
                                <Activity className="text-indigo-400" size={16} />
                                Mitigation Timeline
                            </h2>
                            <div className="space-y-4">
                                {mitigationEvents.map((ev, i) => (
                                    <div key={ev.id} className="relative pl-6 pb-4 border-l border-indigo-500/10 last:pb-0">
                                        <div className={`absolute left-[-5px] top-0 w-2.5 h-2.5 rounded-full ${ev.status === 'BLOCKED' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-red-500 animate-pulse'} `} />
                                        <div className="text-[10px] text-main-muted mb-1 mono">[{ev.timestamp}]</div>
                                        <div className="text-xs">
                                            <span className="text-main-text font-bold uppercase tracking-tighter mr-2">{ev.action}:</span>
                                            <span className="mono font-bold text-indigo-400">{ev.ip}</span>
                                        </div>
                                        <div className={`text-[10px] mt-1 font-bold ${ev.status === 'BLOCKED' ? 'text-emerald-400' : 'text-red-400'}`}>
                                            STATUS: {ev.status}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Mitigation Guidelines */}
                        <div className="glass rounded-2xl border border-indigo-500/20 p-5 bg-indigo-500/5">
                            <h3 className="text-xs font-bold text-white mb-2 uppercase tracking-widest flex items-center gap-2">
                                <AlertTriangle size={14} className="text-amber-400" />
                                Policy Advisor
                            </h3>
                            <p className="text-[11px] text-main-muted leading-relaxed">
                                Our ML model suggests immediate mitigation of nodes showing high-volume SYN flood patterns. Currently, {logs.filter(l => l.prediction === 'Malicious' && !blockedIps.includes(l.src)).length} identified threats remain active in the network.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
