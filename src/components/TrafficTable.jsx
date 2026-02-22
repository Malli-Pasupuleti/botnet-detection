import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, ShieldCheck, Lock, Unlock } from 'lucide-react';
import { useSimulationContext } from '../context/SimulationContext';

export default function TrafficTable({ logs }) {
    const { blockIp, unblockIp, blockedIps } = useSimulationContext();

    if (!logs || logs.length === 0) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center text-main-muted h-64">
                <ShieldCheck size={48} className="mb-4 opacity-20" />
                <p>No traffic logs matching criteria.</p>
            </div>
        );
    }

    return (
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-main-bg/90 backdrop-blur z-10">
                    <tr>
                        {['Time', 'Source IP', 'Destination IP', 'Protocol', 'Size', 'Verdict', 'Conf.', 'Action'].map(h => (
                            <th key={h} className="py-3 px-4 text-xs font-semibold text-main-muted uppercase tracking-wider border-b border-indigo-500/20 last:text-right">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    <AnimatePresence initial={false}>
                        {logs.map((log) => {
                            const isMal = log.prediction === 'Malicious';
                            const isBlocked = blockedIps.includes(log.src);

                            return (
                                <motion.tr
                                    key={log.id}
                                    initial={{ opacity: 0, x: -20, backgroundColor: isMal ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.1)' }}
                                    animate={{ opacity: 1, x: 0, backgroundColor: 'transparent' }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{ duration: 0.4 }}
                                    className={`border-b border-indigo-500/5 hover:bg-main-accent/5 transition-colors group relative ${isMal ? 'bg-red-500/5' : ''} ${isBlocked ? 'opacity-60' : ''}`}
                                >
                                    {/* Accent border for malicious */}
                                    {isMal && (
                                        <td className="absolute left-0 top-0 bottom-0 w-1 bg-red-500/80 drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]" />
                                    )}
                                    <td className="py-3 px-4 text-sm font-mono text-main-muted whitespace-nowrap">
                                        {log.timestamp || 'N/A'}
                                    </td>
                                    <td className="py-3 px-4 text-sm mono">
                                        <span className={isMal ? 'text-red-400' : 'text-main-text'}>{log.src}</span>
                                    </td>
                                    <td className="py-3 px-4 text-sm mono">
                                        <span className={isMal ? 'text-red-400' : 'text-main-text'}>{log.dst}</span>
                                    </td>
                                    <td className="py-3 px-4 text-sm text-main-muted">
                                        <span className="px-2 py-0.5 rounded bg-main-accent/5 border border-indigo-500/10 text-xs">
                                            {log.protocol}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-sm text-main-muted whitespace-nowrap">
                                        {(log.size / 1024).toFixed(1)} KB
                                    </td>
                                    <td className="py-3 px-4">
                                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${isMal
                                            ? 'bg-red-500/10 text-red-400 border-red-500/30 glow-red'
                                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                            }`}>
                                            {isMal ? <ShieldAlert size={12} className="animate-pulse" /> : <ShieldCheck size={12} />}
                                            {log.prediction}
                                        </div>
                                    </td>
                                    <td className={`py-3 px-4 text-sm text-right font-mono font-bold ${isMal ? 'text-red-400 font-black' : 'text-emerald-500'}`}>
                                        {log.confidence || '99.9%'}
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                        {isBlocked ? (
                                            <button
                                                onClick={() => unblockIp(log.src)}
                                                className="p-1.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 transition-all shadow-[0_0_10px_rgba(16,185,129,0.1)]"
                                                title="Unblock IP"
                                            >
                                                <Unlock size={12} />
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => blockIp(log.src)}
                                                className={`p-1.5 rounded transition-all ${isMal
                                                    ? 'bg-red-500/20 border border-red-500/50 text-red-400 hover:bg-red-500/30 glow-red animate-pulse'
                                                    : 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20'
                                                    }`}
                                                title="Block IP"
                                            >
                                                <Lock size={12} />
                                            </button>
                                        )}
                                    </td>
                                </motion.tr>
                            );
                        })}
                    </AnimatePresence>
                </tbody>
            </table>
        </div>
    );
}
