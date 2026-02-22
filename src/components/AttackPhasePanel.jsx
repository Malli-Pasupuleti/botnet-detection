import { motion } from 'framer-motion';
import { ShieldCheck, Search, Activity, Zap, RefreshCw } from 'lucide-react';

const phaseDetails = {
    IDLE: {
        title: 'System Idle',
        icon: ShieldCheck,
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/30',
        desc: 'Normal network operation. Monitoring ingress/egress traffic.'
    },
    RECON: {
        title: 'Reconnaissance',
        icon: Search,
        color: 'text-amber-400',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        desc: 'Port scanning and vulnerability probing detected.'
    },
    PROPAGATION: {
        title: 'Malware Propagation',
        icon: Activity,
        color: 'text-orange-400',
        bg: 'bg-orange-500/10',
        border: 'border-orange-500/30',
        desc: 'Lateral movement attempting to compromise additional nodes.'
    },
    DDOS: {
        title: 'DDoS Attack Peak',
        icon: Zap,
        color: 'text-red-500',
        bg: 'bg-red-500/10',
        border: 'border-red-500/30',
        desc: 'Volumetric flood overwhelming compromised systems.'
    },
    CLEANUP: {
        title: 'Mitigation & Cleanup',
        icon: RefreshCw,
        color: 'text-indigo-400',
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/30',
        desc: 'Threat neutralized. Terminating malicious connections and restoring nodes.'
    }
};

export default function AttackPhasePanel({ phase, progress }) {
    const config = phaseDetails[phase] || phaseDetails.IDLE;
    const Icon = config.icon;

    return (
        <div className={`glass rounded-xl p-4 border flex items-center gap-4 transition-all duration-500 ${config.bg} ${config.border}`}>
            <div className={`w-12 h-12 rounded-lg ${config.bg} ${config.border} border flex items-center justify-center shrink-0`}>
                <Icon className={config.color} size={24} />
            </div>

            <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                    <h3 className={`font-black text-lg ${config.color} tracking-wide uppercase`}>
                        {config.title}
                    </h3>
                    <div className="text-xs text-slate-400 mono">PHASE STATUS</div>
                </div>
                <p className="text-slate-300 text-sm mb-3">
                    {config.desc}
                </p>

                {/* Progress bar */}
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                        className={`h-full ${config.color.replace('text-', 'bg-')}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 1.5, ease: 'linear' }}
                    />
                </div>
            </div>
        </div>
    );
}
