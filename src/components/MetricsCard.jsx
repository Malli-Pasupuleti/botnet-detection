import { motion } from 'framer-motion';

const metrics = [
    { label: 'Accuracy', value: 96, color: '#6366f1', glow: 'rgba(99,102,241,0.4)' },
    { label: 'Precision', value: 94, color: '#06b6d4', glow: 'rgba(6,182,212,0.4)' },
    { label: 'Recall', value: 93, color: '#22c55e', glow: 'rgba(34,197,94,0.4)' },
    { label: 'F1 Score', value: 93, color: '#f59e0b', glow: 'rgba(245,158,11,0.4)' },
];

function RadialGauge({ value, color, glow, size = 80 }) {
    const r = (size - 12) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ - (value / 100) * circ;

    return (
        <svg width={size} height={size} className="rotate-[-90deg]">
            <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-border)" strokeWidth={8} fill="none" />
            <motion.circle
                cx={size / 2} cy={size / 2} r={r}
                stroke={color}
                strokeWidth={8}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circ}
                initial={{ strokeDashoffset: circ }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 1.5, ease: 'easeOut' }}
                style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
            />
        </svg>
    );
}

export default function MetricsCard() {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {metrics.map((m, i) => (
                <motion.div
                    key={m.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="glass rounded-xl p-4 flex flex-col items-center gap-3 hover:scale-105 transition-transform cursor-default"
                >
                    <div className="relative w-20 h-20 flex items-center justify-center">
                        <RadialGauge value={m.value} color={m.color} glow={m.glow} />
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-xl font-black text-main-text">{m.value}%</span>
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="text-xs font-semibold text-main-muted tracking-wide">{m.label}</div>
                        <div className="text-[10px] text-main-muted/60 mt-0.5">ML Model</div>
                    </div>
                </motion.div>
            ))}
        </div>
    );
}
