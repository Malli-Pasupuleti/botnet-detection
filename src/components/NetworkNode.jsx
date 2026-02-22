import { motion } from 'framer-motion';
import { useSimulationContext } from '../context/SimulationContext';
import { Wifi, AlertTriangle, Database, Shield, Monitor, Server, Globe, Skull } from 'lucide-react';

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

const statusColors = {
    Active: { text: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/30', dot: 'bg-emerald-400' },
    Idle: { text: 'text-slate-400', bg: 'bg-slate-400/10', border: 'border-slate-400/30', dot: 'bg-slate-400' },
    Compromised: { text: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30', dot: 'bg-orange-400' },
    Overloaded: { text: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/50', dot: 'bg-red-500' },
};

export default function NetworkNode({ node, trafficCount, style, onClick, isSelected }) {
    const { blockedIps } = useSimulationContext();
    const Icon = typeIcons[node.type] || Server;
    const sc = statusColors[node.status] || statusColors['Idle'];
    const malicious = node.isMalicious;
    const compromised = node.status === 'Compromised' || node.isCompromised;
    const overloaded = node.status === 'Overloaded';
    const isBlocked = blockedIps.includes(node.ip);

    let cardClass = 'glass border-indigo-500/20';
    let iconBg = 'bg-indigo-600/30';
    let iconColor = 'text-indigo-300';
    let label = null;

    if (isBlocked) {
        cardClass = 'bg-slate-900/60 border-slate-500/50 grayscale opacity-40 shadow-inner';
        iconBg = 'bg-slate-700/20';
        iconColor = 'text-slate-500';
        label = <span className="text-[9px] font-bold text-slate-400 border border-slate-600 px-1.5 py-0.5 rounded-sm uppercase tracking-tighter bg-slate-800/50">Mitigated</span>;
    } else if (malicious) {
        cardClass = 'glass-danger malicious-pulse border-red-500/60';
        iconBg = 'bg-red-600/40';
        iconColor = 'text-red-300';
        label = <span className="text-[9px] font-bold text-red-100 bg-red-600/80 px-1.5 py-0.5 rounded-sm animate-pulse">C2 SERVER</span>;
    } else if (overloaded) {
        cardClass = 'glass-danger border-red-500/80 saturate-150 animate-[pulse_0.5s_ease-in-out_infinite]';
        iconBg = 'bg-red-600/50';
        iconColor = 'text-red-200';
        label = <span className="text-[9px] font-bold text-white bg-red-600 px-1.5 py-0.5 rounded-sm shadow-[0_0_10px_rgba(220,38,38,0.8)]">OVERLOADED</span>;
    } else if (compromised) {
        cardClass = 'bg-orange-950/40 backdrop-blur-md border border-orange-500/40 shadow-[0_0_15px_rgba(249,115,22,0.15)]';
        iconBg = 'bg-orange-600/30';
        iconColor = 'text-orange-400';
        label = <span className="text-[9px] font-bold text-orange-200 bg-orange-600/50 px-1.5 py-0.5 rounded-sm">INFECTED</span>;
    } else if (node.isReal) {
        cardClass = 'glass border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.2)]';
        iconBg = 'bg-cyan-600/30';
        iconColor = 'text-cyan-400';
        label = <span className="text-[9px] font-bold text-cyan-200 bg-cyan-600/50 px-1.5 py-0.5 rounded-sm border border-cyan-500/50 uppercase tracking-widest whitespace-nowrap overflow-visible">REAL IP</span>;
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.08, zIndex: 10 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            onClick={() => onClick?.(node)}
            style={style}
            className={`
        absolute cursor-pointer rounded-xl p-3 w-[130px] select-none
        ${cardClass}
        ${isSelected ? 'ring-2 ring-indigo-400' : ''}
        transition-all duration-300
      `}
        >
            {/* Icon row */}
            <div className="flex items-start justify-between mb-2">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${iconBg}`}>
                    <Icon size={14} className={iconColor} />
                </div>
                {label}
            </div>

            {/* Node Identity */}
            <div className={`text-[11px] font-bold leading-tight ${overloaded ? 'text-red-100' : 'text-main-text'}`}>{node.name}</div>
            <div className="flex items-center gap-1.5 mb-1.5">
                <span className={`mono text-[9px] font-bold ${overloaded || compromised ? 'text-slate-300' : 'text-indigo-400'}`}>{node.id}</span>
                <span className={`mono text-[9px] leading-tight ${overloaded || compromised ? 'text-slate-400' : 'text-main-muted'}`}>{node.ip}</span>
            </div>

            {/* Status badge */}
            <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-semibold ${isBlocked ? 'bg-slate-500/10 border-slate-500/20 text-slate-400' : `${sc.bg} ${sc.border} border ${sc.text}`} mb-2 w-full`}>
                {!isBlocked && <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} ${node.status === 'Active' || overloaded ? 'animate-pulse' : ''} ${overloaded ? 'shadow-[0_0_5px_red]' : ''}`} />}
                {isBlocked ? 'MITIGATED' : node.status}
            </div>

            {/* Traffic counter (bandwidth bar) */}
            <div className="mt-1">
                <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1">
                        <Wifi size={8} className={malicious || overloaded ? 'text-red-400' : compromised ? 'text-orange-400' : 'text-indigo-400'} />
                        <span className={`mono text-[10px] font-bold ${malicious || overloaded ? 'text-red-300' : compromised ? 'text-orange-300' : 'text-indigo-300'}`}>
                            {(trafficCount ?? node.traffic ?? 0).toLocaleString()}
                        </span>
                    </div>
                    <span className="text-slate-500 text-[8px] uppercase">pkt/s</span>
                </div>
                {/* Bandwidth meter bar */}
                <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                        className={`h-full transition-all duration-300 ${overloaded || malicious ? 'bg-red-500' : compromised ? 'bg-orange-500' : 'bg-indigo-500'}`}
                        style={{ width: `${Math.min(100, ((trafficCount ?? node.traffic) / (overloaded || malicious ? 12000 : 2000)) * 100)}%` }}
                    />
                </div>
            </div>
        </motion.div>
    );
}
