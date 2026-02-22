import { motion } from 'framer-motion';
import { Target } from 'lucide-react';

export default function ThreatGauge({ tpm, phase }) {
    // Determine color and severity based on TPM and Phase
    let color = '#22c55e'; // emerald
    let glow = 'rgba(34,197,94,0.4)';
    let label = 'LOW THREAT';
    let textColor = 'text-emerald-400';

    if (phase === 'DDOS' || tpm > 80) {
        color = '#ef4444'; // red
        glow = 'rgba(239,68,68,0.7)';
        label = 'CRITICAL ATTACK';
        textColor = 'text-red-400';
    } else if (phase === 'PROPAGATION' || tpm > 40) {
        color = '#f97316'; // orange
        glow = 'rgba(249,115,22,0.5)';
        label = 'ELEVATED RISK';
        textColor = 'text-orange-400';
    } else if (phase === 'RECON' || tpm > 15) {
        color = '#facc15'; // yellow
        glow = 'rgba(250,204,21,0.4)';
        label = 'INCREASED SCANNING';
        textColor = 'text-yellow-400';
    }

    // Calculate arc dash offset (max 150 TPM for full gauge)
    const maxTpm = 150;
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const showPercent = Math.min((tpm / maxTpm) * 0.75, 0.75); // Use 75% of circle for a gauge look
    const strokeDashoffset = circumference - (showPercent * circumference);

    return (
        <div className={`glass rounded-xl p-5 border relative overflow-hidden transition-all duration-300 ${tpm > 80 ? 'border-red-500/30 bg-red-950/20' : 'border-indigo-500/20'}`}>
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Threat Velocity</h3>
                    <div className={`text-[10px] font-bold px-2 py-0.5 rounded-sm inline-block ${textColor} bg-current/10`}>
                        {label}
                    </div>
                </div>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-current/10 ${textColor}`}>
                    <Target size={16} />
                </div>
            </div>

            <div className="flex items-end justify-between mt-4">
                <div className="relative w-24 h-24 flex items-center justify-center -mb-2">
                    <svg className="w-full h-full transform -rotate-[135deg]" viewBox="0 0 100 100">
                        {/* Background Arc */}
                        <circle
                            cx="50" cy="50" r={radius}
                            fill="transparent"
                            stroke="rgba(255,255,255,0.05)"
                            strokeWidth="8"
                            strokeDasharray={circumference}
                            strokeDashoffset={circumference * 0.25}
                            strokeLinecap="round"
                        />
                        {/* Foreground Arc */}
                        <motion.circle
                            cx="50" cy="50" r={radius}
                            fill="transparent"
                            stroke={color}
                            strokeWidth="8"
                            strokeDasharray={circumference}
                            animate={{ strokeDashoffset }}
                            transition={{ type: 'spring', bounce: 0, duration: 1 }}
                            strokeLinecap="round"
                            style={{ filter: `drop-shadow(0 0 8px ${glow})` }}
                        />
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ transform: 'rotate(0deg)' }}>
                        <motion.span
                            className={`text-3xl font-black ${textColor} leading-none tracking-tighter`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            key={tpm}
                        >
                            {tpm}
                        </motion.span>
                        <span className="text-[9px] text-slate-500 font-bold tracking-widest mt-0.5">TPM</span>
                    </div>
                </div>

                <div className="text-right pb-2">
                    <div className="text-xl font-black text-white">{phase}</div>
                    <div className="text-xs text-slate-500">Current Phase</div>
                </div>
            </div>

            {/* Pulsing background effect for critical severity */}
            {tpm > 80 && (
                <div className="absolute inset-0 bg-red-500/5 animate-pulse pointer-events-none" />
            )}
        </div>
    );
}
