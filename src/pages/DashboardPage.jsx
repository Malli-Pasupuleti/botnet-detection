import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Filter, TrendingUp, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useSimulationContext } from '../context/SimulationContext';
import TrafficTable from '../components/TrafficTable';
import MetricsCard from '../components/MetricsCard';
import TrafficChart from '../components/TrafficChart';
import ThreatGauge from '../components/ThreatGauge';

export default function DashboardPage() {
    const { phase, stats, logs, chartData, tpm } = useSimulationContext();
    const [filter, setFilter] = useState('All');
    const [currentTime, setCurrentTime] = useState('');

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date();
            setCurrentTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const filters = ['All', 'Normal', 'Malicious'];
    const filtered = filter === 'All' ? logs : logs.filter(l => l.prediction === filter);
    const malCount = logs.filter(l => l.prediction === 'Malicious').length;
    const normCount = logs.filter(l => l.prediction === 'Normal').length;

    const isAttack = phase === 'DDOS' || phase === 'PROPAGATION';

    return (
        <div className="min-h-screen pt-16 cyber-grid bg-main-bg transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-main-text flex items-center gap-2">
                            <LayoutDashboard className="text-indigo-400" size={20} />
                            Detection Dashboard
                        </h1>
                        <p className="text-main-muted text-sm mt-0.5">ML model predictions &amp; traffic analysis</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                        <span className="text-main-muted">Live feed:</span>
                        <span className="mono text-indigo-400 font-bold">{currentTime || '00:00:00'} IST</span>
                        <span className={`w-1.5 h-1.5 rounded-full ${isAttack ? 'bg-red-500' : 'bg-emerald-400'} animate-pulse ml-1`}></span>
                    </div>
                </div>

                {/* Top Section: Quick Stats + Threat Gauge */}
                <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-8">
                    {/* Left stats */}
                    <div className="md:col-span-2 lg:col-span-3 grid grid-cols-2 gap-4">
                        {[
                            { label: 'Logs Analyzed', val: stats.totalLogs.toLocaleString(), color: 'text-white', icon: TrendingUp, bg: 'bg-indigo-600/20', border: 'border-indigo-500/30' },
                            { label: 'Threats Blocked', val: isAttack ? 'Active' : 'Safe', valText: isAttack ? 'text-red-400 font-bold animate-pulse uppercase' : 'text-emerald-400', color: isAttack ? 'text-red-400' : 'text-emerald-400', icon: isAttack ? AlertTriangle : ShieldCheck, bg: isAttack ? 'bg-red-600/10' : 'bg-emerald-600/10', border: isAttack ? 'border-red-500/20' : 'border-emerald-500/20' },
                            { label: 'Current Filter', val: filter, color: 'text-cyan-400', icon: Filter, bg: 'bg-cyan-600/10', border: 'border-cyan-500/20' },
                            { label: 'ML Confidence', val: `${stats.detectionRate}%`, color: 'text-indigo-300', icon: LayoutDashboard, bg: 'bg-indigo-600/10', border: 'border-indigo-500/20' },
                        ].map((s, i) => {
                            const Icon = s.icon;
                            return (
                                <motion.div
                                    key={s.label}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.08 }}
                                    className={`glass rounded-xl p-4 border ${s.border}`}
                                >
                                    <div className={`w-8 h-8 rounded-lg ${s.bg} border ${s.border} flex items-center justify-center mb-3`}>
                                        <Icon size={14} className={s.color} />
                                    </div>
                                    <div className={`text-2xl font-black ${s.valText || s.color}`}>{s.val}</div>
                                    <div className="text-slate-500 text-xs mt-1 uppercase tracking-wider">{s.label}</div>
                                </motion.div>
                            );
                        })}
                    </div>

                    {/* Right gauge */}
                    <div className="md:col-span-2">
                        <ThreatGauge tpm={stats.tpm} phase={phase} />
                    </div>
                </div>

                {/* Content Sections */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column */}
                    <div className="lg:col-span-1 space-y-8">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.3 }}
                            className="glass rounded-2xl p-5 border border-indigo-500/20"
                        >
                            <h2 className="text-sm font-bold text-main-text mb-4 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="w-1 h-4 bg-cyan-500 rounded-full" />
                                    Live Traffic Volume
                                </div>
                                <span className="text-[10px] text-main-muted font-normal uppercase tracking-widest">(3s interval)</span>
                            </h2>
                            <div className="h-[220px]">
                                <TrafficChart data={chartData} />
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.4 }}
                        >
                            <h2 className="text-sm font-bold text-main-text mb-4 flex items-center gap-2">
                                <span className="w-1 h-4 bg-indigo-500 rounded-full" />
                                Subsystem Performance
                            </h2>
                            <MetricsCard liveAccuracy={stats.detectionRate} />
                        </motion.div>
                    </div>

                    {/* Right Column */}
                    <motion.div
                        className="lg:col-span-2 glass rounded-2xl flex flex-col border border-indigo-500/20"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 }}
                    >
                        <div className="p-4 border-b border-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-main-accent/5 rounded-t-2xl">
                            <h2 className="text-sm font-bold text-main-text flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${isAttack ? 'bg-red-500' : 'bg-emerald-500'} animate-pulse`} />
                                Deep Packet Inspection Log
                            </h2>
                            {/* Filter tabs */}
                            <div className="flex items-center gap-1 bg-black/40 rounded-lg p-1 border border-indigo-500/10">
                                {filters.map(f => {
                                    const isMal = f === 'Malicious';
                                    const isNorm = f === 'Normal';
                                    const count = isMal ? malCount : isNorm ? normCount : logs.length;
                                    const activeColors = isMal
                                        ? 'bg-red-600/40 text-red-300 border border-red-500/40 glow-red'
                                        : isNorm
                                            ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/30'
                                            : 'bg-indigo-600/40 text-indigo-300 border border-indigo-500/40';

                                    return (
                                        <button
                                            key={f}
                                            onClick={() => setFilter(f)}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md font-semibold transition-all ${filter === f ? activeColors : 'text-slate-500 hover:text-slate-300'}`}
                                        >
                                            {f}
                                            {f !== 'All' && (
                                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${filter === f ? (isMal ? 'bg-red-500/30 text-red-200' : 'bg-emerald-500/30 text-emerald-200') : 'bg-white/5 text-slate-500'}`}>
                                                    {count}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="p-4 flex-1 overflow-hidden flex flex-col h-[500px]">
                            <TrafficTable logs={filtered} />
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
