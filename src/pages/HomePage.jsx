import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldAlert, Network, ArrowRight, Cpu, Activity, Lock, Globe, Zap, Target } from 'lucide-react';

// Animated floating particle
function Particle({ style }) {
    return <div className="absolute rounded-full opacity-20 animate-float" style={style} />;
}

const particles = Array.from({ length: 20 }, (_, i) => ({
    width: Math.random() * 6 + 2,
    height: Math.random() * 6 + 2,
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    background: i % 3 === 0 ? '#6366f1' : i % 3 === 1 ? '#ef4444' : '#06b6d4',
    animationDelay: `${Math.random() * 3}s`,
    animationDuration: `${Math.random() * 3 + 2}s`,
}));

const stats = [
    { icon: Activity, label: 'Packets Analyzed', val: '2.4M+' },
    { icon: ShieldAlert, label: 'Attacks Blocked', val: '12,840' },
    { icon: Cpu, label: 'Model Accuracy', val: '96.2%' },
    { icon: Lock, label: 'Nodes Protected', val: '8 Active' },
];

export default function HomePage() {
    const navigate = useNavigate();
    const canvasRef = useRef(null);

    // Draw animated network background on canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let animId;
        let w = canvas.width = canvas.offsetWidth;
        let h = canvas.height = canvas.offsetHeight;

        const nodes = Array.from({ length: 18 }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.6,
            vy: (Math.random() - 0.5) * 0.6,
            r: Math.random() * 2 + 1.5,
            malicious: Math.random() < 0.12,
        }));

        const draw = () => {
            ctx.clearRect(0, 0, w, h);

            // Draw connections
            for (let i = 0; i < nodes.length; i++) {
                for (let j = i + 1; j < nodes.length; j++) {
                    const dx = nodes[i].x - nodes[j].x;
                    const dy = nodes[i].y - nodes[j].y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 200) {
                        ctx.beginPath();
                        const alpha = (1 - dist / 200) * 0.25;
                        const isMal = nodes[i].malicious || nodes[j].malicious;
                        ctx.strokeStyle = isMal ? `rgba(239,68,68,${alpha})` : `rgba(99,102,241,${alpha})`;
                        ctx.lineWidth = 0.8;
                        ctx.moveTo(nodes[i].x, nodes[i].y);
                        ctx.lineTo(nodes[j].x, nodes[j].y);
                        ctx.stroke();
                    }
                }
            }

            // Draw nodes
            nodes.forEach(n => {
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fillStyle = n.malicious ? 'rgba(239,68,68,0.8)' : 'rgba(99,102,241,0.8)';
                if (n.malicious) {
                    ctx.shadowBlur = 12;
                    ctx.shadowColor = '#ef4444';
                } else {
                    ctx.shadowBlur = 6;
                    ctx.shadowColor = '#6366f1';
                }
                ctx.fill();
                ctx.shadowBlur = 0;

                // Move
                n.x += n.vx;
                n.y += n.vy;
                if (n.x < 0 || n.x > w) n.vx *= -1;
                if (n.y < 0 || n.y > h) n.vy *= -1;
            });

            animId = requestAnimationFrame(draw);
        };

        draw();

        const onResize = () => {
            w = canvas.width = canvas.offsetWidth;
            h = canvas.height = canvas.offsetHeight;
        };
        window.addEventListener('resize', onResize);
        return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', onResize); };
    }, []);

    return (
        <div className="relative min-h-screen flex flex-col cyber-grid bg-main-bg transition-colors duration-300 overflow-y-auto">
            {/* Canvas background */}
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-60" />

            {/* Gradient overlays */}
            <div className="absolute inset-0 bg-gradient-to-br from-main-bg via-transparent to-main-accent/10 pointer-events-none" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-main-accent/5 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-red-600/5 rounded-full blur-3xl pointer-events-none" />

            {/* Scanline effect */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-20">
                <div className="w-full h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent animate-scanline" />
            </div>

            {/* Floating particles */}
            {particles.map((p, i) => <Particle key={i} style={p} />)}

            {/* Main hero content */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pt-24 pb-16">
                {/* Badge */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7 }}
                    className="mb-6 flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/10 border border-red-500/30"
                >
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                    <span className="text-red-400 text-xs font-semibold tracking-widest uppercase">Botnet Threat Active — System Alert</span>
                </motion.div>

                {/* Title */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.1 }}
                    className="text-center max-w-4xl mb-6"
                >
                    <h1 className="text-5xl md:text-7xl font-black leading-tight mb-4">
                        <span className="text-main-text">Machine Learning Based</span>{' '}
                        <br />
                        <span className="animate-shimmer">Botnet Detection</span>
                    </h1>
                    <p className="text-main-muted text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light">
                        Real-time network anomaly detection powered by ML classification.
                        Identify, isolate, and neutralize botnet threats before they propagate.
                    </p>
                </motion.div>

                {/* CTA buttons */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.25 }}
                    className="flex items-center gap-4 mb-16"
                >
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => navigate('/network')}
                        className="flex items-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm tracking-wide transition-all glow-indigo"
                    >
                        <Network size={16} />
                        View Network
                        <ArrowRight size={14} />
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => navigate('/dashboard')}
                        className="flex items-center gap-2 px-7 py-3.5 rounded-xl glass border border-indigo-500/30 text-indigo-300 hover:text-white font-semibold text-sm transition-all"
                    >
                        <Activity size={16} />
                        Detection Log
                    </motion.button>
                </motion.div>

                {/* Stats row */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.4 }}
                    className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-3xl"
                >
                    {stats.map((s, i) => {
                        const Icon = s.icon;
                        return (
                            <motion.div
                                key={s.label}
                                whileHover={{ scale: 1.05, y: -4 }}
                                transition={{ type: 'spring', stiffness: 300 }}
                                className="glass rounded-xl p-4 text-center cursor-default"
                            >
                                <div className="w-9 h-9 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mx-auto mb-3">
                                    <Icon size={16} className="text-indigo-400" />
                                </div>
                                <div className="text-xl font-black text-white mb-1">{s.val}</div>
                                <div className="text-slate-500 text-xs uppercase tracking-wider">{s.label}</div>
                            </motion.div>
                        );
                    })}
                </motion.div>
            </div>


            {/* Bottom gradient */}
            <div className="relative h-32 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none" />
        </div>
    );
}
