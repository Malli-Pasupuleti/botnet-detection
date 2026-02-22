import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Download, Filter, TrendingUp, AlertTriangle, ShieldCheck, Target, ChevronLeft, ChevronRight, Search, Activity, Clock } from 'lucide-react';
import { useSimulationContext } from '../context/SimulationContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function ReportsPage() {
    const [searchParams] = useSearchParams();
    const initialIp = searchParams.get('ip') || '';

    const { fetchLogs, fetchStatsSummary, fetchHourlyTrend } = useSimulationContext();
    const [summary, setSummary] = useState({
        malicious_total: 0,
        normal_total: 0,
        top_target: 'N/A',
        top_target_count: 0
    });
    const [logs, setLogs] = useState([]);
    const [totalLogs, setTotalLogs] = useState(0);
    const [hourlyData, setHourlyData] = useState([]);
    const [page, setPage] = useState(1);
    const [filter, setFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState(initialIp);
    const [protocolFilter, setProtocolFilter] = useState('All');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);

    const LIMIT = 15;

    useEffect(() => {
        const loadInitialData = async () => {
            setLoading(true);
            try {
                const [summaryData, logsData, trendData] = await Promise.all([
                    fetchStatsSummary(),
                    fetchLogs(1, filter, selectedDate, searchTerm, protocolFilter),
                    fetchHourlyTrend(selectedDate)
                ]);
                setSummary(summaryData);
                setLogs(logsData.logs);
                setTotalLogs(logsData.total);
                setHourlyData(trendData);
            } catch (err) {
                console.error("Failed to load report data", err);
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, [fetchStatsSummary, fetchLogs, fetchHourlyTrend, filter, selectedDate, searchTerm, protocolFilter]);

    useEffect(() => {
        const loadLogs = async () => {
            try {
                const logsData = await fetchLogs(page, filter, selectedDate, searchTerm, protocolFilter);
                setLogs(logsData.logs);
                setTotalLogs(logsData.total);
            } catch (err) {
                console.error("Failed to load logs", err);
            }
        };
        loadLogs();
    }, [page, filter, fetchLogs, selectedDate, searchTerm, protocolFilter]);

    const handleExportCSV = async () => {
        setExporting(true);
        try {
            const url = `http://127.0.0.1:8000/api/logs/export?date=${selectedDate}&prediction=${filter}&ip=${encodeURIComponent(searchTerm)}&protocol=${protocolFilter}`;
            const response = await fetch(url, { headers: { "Authorization": "Bearer botnet-secret-token" } });
            const blob = await response.blob();
            const link = document.createElement('a');
            link.href = window.URL.createObjectURL(blob);
            link.download = `netflow_report_${selectedDate}.csv`;
            link.click();
        } catch (err) {
            console.error("Export failed", err);
        } finally {
            setExporting(false);
        }
    };

    const totalPages = Math.ceil(totalLogs / LIMIT);

    return (
        <div className="min-h-screen pt-16 cyber-grid bg-main-bg transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-main-text flex items-center gap-2">
                            <FileText className="text-indigo-400" size={20} />
                            Historical Reports
                        </h1>
                        <p className="text-main-muted text-sm mt-0.5">Comprehensive audit trail & statistical analysis</p>
                    </div>
                    <button
                        onClick={handleExportCSV}
                        disabled={exporting}
                        className="glass px-4 py-2 rounded-xl border border-indigo-500/20 text-xs font-bold text-indigo-400 flex items-center gap-2 hover:bg-indigo-500/10 disabled:opacity-50 transition-all uppercase tracking-widest"
                    >
                        {exporting ? <div className="w-3 h-3 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" /> : <Download size={14} />}
                        {exporting ? 'Processing...' : 'Export Dataset (CSV)'}
                    </button>
                </div>

                {/* Summary Cards & Chart */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
                    <div className="lg:col-span-3 glass rounded-2xl border border-indigo-500/10 p-5 flex flex-col">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xs font-black text-white flex items-center gap-2 uppercase tracking-widest">
                                <Clock size={14} className="text-indigo-400" />
                                Hourly Threat Distribution
                            </h3>
                            <div className="flex items-center gap-3 text-[10px] mono text-slate-500 font-bold uppercase">
                                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-indigo-500/60" /> Total Traffic</span>
                                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-500/60" /> Threats</span>
                            </div>
                        </div>

                        <div className="h-44 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={hourlyData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.05)" vertical={false} />
                                    <XAxis
                                        dataKey="hour"
                                        tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                                        axisLine={false}
                                        tickLine={false}
                                        tickFormatter={(h) => `${h}:00`}
                                    />
                                    <YAxis
                                        tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'rgba(99,102,241,0.05)' }}
                                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '12px', fontSize: '10px' }}
                                    />
                                    <Bar dataKey="total" name="Total Activity" fill="rgba(99, 102, 241, 0.4)" radius={[3, 3, 0, 0]} />
                                    <Bar dataKey="malicious" name="Malicious Flows" fill="rgba(239, 68, 68, 0.6)" radius={[3, 3, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {[
                            { label: 'Total Threats', val: summary.malicious_total.toLocaleString(), icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
                            { label: 'Normal Flows', val: summary.normal_total.toLocaleString(), icon: ShieldCheck, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
                            { label: 'Detection Accuracy', val: '99.2%', icon: TrendingUp, color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
                        ].map((s, i) => {
                            const Icon = s.icon;
                            return (
                                <motion.div
                                    key={s.label}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className={`glass rounded-2xl p-4 border ${s.border}`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className={`w-8 h-8 rounded-lg ${s.bg} border ${s.border} flex items-center justify-center`}>
                                            <Icon size={14} className={s.color} />
                                        </div>
                                        <div className={`text-lg font-black ${s.color}`}>{s.val}</div>
                                    </div>
                                    <div className="text-main-muted text-[10px] uppercase tracking-wider font-bold">{s.label}</div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>

                {/* Logs Table Section */}
                <div className="glass rounded-2xl border border-indigo-500/10 flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-indigo-500/10 flex flex-col sm:flex-row items-center justify-between gap-4 bg-main-accent/5">
                        <h2 className="text-sm font-bold text-main-text flex items-center gap-2">
                            <span className="w-1 h-4 bg-indigo-500 rounded-full" />
                            Audit Log Explorer
                        </h2>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="relative group">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-main-muted group-focus-within:text-indigo-400 transition-colors" size={14} />
                                <input
                                    type="text"
                                    placeholder="Search IP / Host"
                                    value={searchTerm}
                                    onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                                    className="bg-black/40 border border-indigo-500/20 rounded-xl pl-9 pr-3 py-2 text-xs text-main-text placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 w-48 transition-all"
                                />
                            </div>

                            <select
                                value={protocolFilter}
                                onChange={(e) => { setProtocolFilter(e.target.value); setPage(1); }}
                                className="bg-black/40 border border-indigo-500/20 rounded-xl px-3 py-2 text-[10px] font-bold text-indigo-300 focus:outline-none focus:border-indigo-500/50 uppercase cursor-pointer transition-all"
                            >
                                {['All', 'TCP', 'UDP', 'HTTP', 'TLS', 'DNS'].map(p => (
                                    <option key={p} value={p} className="bg-[#030712]">{p}</option>
                                ))}
                            </select>

                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => { setSelectedDate(e.target.value); setPage(1); }}
                                className="bg-indigo-600/10 border border-indigo-500/30 rounded-xl px-3 py-2 text-[11px] font-black text-indigo-300 focus:outline-none focus:border-indigo-500/60 uppercase mono cursor-pointer"
                            />

                            <div className="h-6 w-px bg-white/5 mx-1" />

                            <div className="flex items-center gap-1 bg-black/40 rounded-xl p-1 border border-indigo-500/10">
                                {['All', 'Normal', 'Malicious'].map(f => (
                                    <button
                                        key={f}
                                        onClick={() => { setFilter(f); setPage(1); }}
                                        className={`px-3 py-1.5 text-[10px] rounded-md font-bold transition-all ${filter === f ? 'bg-indigo-600/40 text-indigo-300 border border-indigo-500/40 glow-indigo' : 'text-slate-500 hover:text-slate-300'}`}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto min-h-[500px]">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center p-20">
                                <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
                                <p className="text-xs text-main-muted uppercase mono">Retrieving Database Records...</p>
                            </div>
                        ) : (
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-indigo-500/10 text-main-muted uppercase font-bold tracking-tighter bg-indigo-500/5">
                                        <th className="px-4 py-3">Timestamp</th>
                                        <th className="px-4 py-3">Source IP</th>
                                        <th className="px-4 py-3">Destination IP</th>
                                        <th className="px-4 py-3">Protocol</th>
                                        <th className="px-4 py-3">Prediction</th>
                                        <th className="px-4 py-3">Confidence</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.map((log, idx) => (
                                        <motion.tr
                                            key={log.id}
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: idx * 0.02 }}
                                            className="border-b border-indigo-500/5 hover:bg-white/5 transition-colors"
                                        >
                                            <td className="px-4 py-3 mono text-slate-400">{log.timestamp}</td>
                                            <td className="px-4 py-3 mono font-bold text-white">{log.src}</td>
                                            <td className="px-4 py-3 mono text-indigo-300">{log.dst}</td>
                                            <td className="px-4 py-3"><span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] mono text-slate-500">{log.protocol}</span></td>
                                            <td className="px-4 py-3">
                                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${log.prediction === 'Malicious' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'}`}>
                                                    {log.prediction}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 mono font-bold text-main-muted">{log.confidence}</td>
                                        </motion.tr>
                                    ))}
                                    {logs.length === 0 && (
                                        <tr>
                                            <td colSpan="6" className="px-4 py-20 text-center text-slate-500 mono bg-black/10">No records found matching current security policy.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Pagination */}
                    <div className="p-4 border-t border-indigo-500/10 flex items-center justify-between bg-main-accent/5">
                        <div className="text-[10px] text-main-muted mono">
                            Showing <span className="text-white font-bold">{logs.length}</span> of <span className="text-white font-bold">{totalLogs}</span> entries
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-indigo-500/20"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <span className="text-xs font-bold text-white mono px-4 py-1.5 rounded-lg bg-black/40 border border-indigo-500/10">
                                Page {page} <span className="text-slate-500 ml-1">/ {totalPages || 1}</span>
                            </span>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages || totalPages === 0}
                                className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-indigo-500/20"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
