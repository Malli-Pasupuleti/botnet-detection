import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, AlertCircle, Info, X, Search, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const severityConfig = {
    critical: { icon: AlertTriangle, color: 'text-red-400', bgColor: 'bg-red-500/10', border: 'border-red-500/30', label: 'CRITICAL' },
    high: { icon: AlertCircle, color: 'text-orange-400', bgColor: 'bg-orange-500/10', border: 'border-orange-500/30', label: 'HIGH' },
    medium: { icon: Info, color: 'text-yellow-400', bgColor: 'bg-yellow-500/10', border: 'border-yellow-500/30', label: 'MED' },
};

export default function AlertPanel({ alerts }) {
    const navigate = useNavigate();

    const handleInvestigate = (alert) => {
        // Simple extraction of IP from message if it exists (e.g. 192.168.1.x)
        const ipMatch = alert.msg.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
        const query = ipMatch ? `?ip=${ipMatch[0]}` : '';
        navigate(`/reports${query}`);
    };
    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <AlertTriangle size={16} className="text-red-400" />
                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
                    </div>
                    <span className="text-red-400 font-bold text-sm tracking-wide uppercase">Alert Panel</span>
                </div>
                <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {alerts.length}
                </span>
            </div>

            {/* Botnet banner */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-3 p-2.5 rounded-lg bg-red-600/20 border border-red-500/50 flex items-center gap-2"
            >
                <span className="relative flex h-2 w-2 flex-shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
                <span className="text-red-300 text-xs font-bold tracking-wide">🚨 BOTNET ATTACK DETECTED</span>
            </motion.div>

            {/* Alert list */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                <AnimatePresence>
                    {alerts.map((alert, idx) => {
                        const cfg = severityConfig[alert.severity] || severityConfig.medium;
                        const Icon = cfg.icon;
                        return (
                            <motion.div
                                key={alert.id}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ delay: idx * 0.05 }}
                                className={`p-2.5 rounded-lg ${cfg.bgColor} border ${cfg.border} flex items-start gap-2`}
                            >
                                <Icon size={12} className={`${cfg.color} flex-shrink-0 mt-0.5`} />
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5 mb-0.5">
                                        <span className={`text-[9px] font-bold ${cfg.color} tracking-wider`}>{cfg.label}</span>
                                        <span className="text-slate-500 text-[9px] mono">{alert.time}</span>
                                    </div>
                                    <p className="text-slate-300 text-[10px] leading-relaxed mb-1.5">{alert.msg}</p>

                                    <button
                                        onClick={() => handleInvestigate(alert)}
                                        className="flex items-center gap-1 text-[9px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-tighter"
                                    >
                                        <Search size={10} />
                                        Investigate Threat
                                    </button>
                                </div>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>

            {/* Stats footer */}
            <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                    { label: 'Critical', val: alerts.filter(a => a.severity === 'critical').length, color: 'text-red-400' },
                    { label: 'High', val: alerts.filter(a => a.severity === 'high').length, color: 'text-orange-400' },
                    { label: 'Medium', val: alerts.filter(a => a.severity === 'medium').length, color: 'text-yellow-400' },
                ].map(s => (
                    <div key={s.label} className="glass rounded-lg p-2 text-center">
                        <div className={`text-lg font-bold ${s.color}`}>{s.val}</div>
                        <div className="text-slate-500 text-[9px] uppercase tracking-wider">{s.label}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}
