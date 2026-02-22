import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldAlert, Network, LayoutDashboard, Activity, Zap, Play, Sun, Moon, ShieldCheck, Server } from 'lucide-react';
import { useSimulationContext } from '../context/SimulationContext';
import { useTheme } from '../context/ThemeContext';

const navLinks = [
    { to: '/', label: 'Home', icon: ShieldAlert },
    { to: '/network', label: 'Network', icon: Network },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/firewall', label: 'Firewall', icon: ShieldCheck },
    { to: '/infrastructure', label: 'Nodes', icon: Server },
    { to: '/reports', label: 'Reports', icon: Activity },
    { to: '/settings', label: 'Settings', icon: Zap },
];

export default function Navbar() {
    const { pathname } = useLocation();
    const { phase, isManualMode, toggleAttackMode } = useSimulationContext();
    const { theme, toggleTheme } = useTheme();

    const isAttack = phase === 'DDOS' || phase === 'PROPAGATION' || phase === 'RECON';

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-indigo-500/20">
            <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
                {/* Logo */}
                <Link to="/" className="flex items-center gap-2.5 group">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center glow-indigo group-hover:scale-110 transition-transform">
                        <ShieldAlert size={18} className="text-white" />
                    </div>
                    <div>
                        <span className="text-main-text font-bold text-sm leading-none block">BotNet</span>
                        <span className="text-indigo-400 text-[10px] font-medium tracking-widest uppercase">Detector</span>
                    </div>
                </Link>

                {/* Live indicator & Mode Toggle */}
                <div className="hidden md:flex items-center gap-4">
                    <button
                        onClick={toggleAttackMode}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${isAttack
                            ? 'bg-red-500/20 border-red-500/50 text-red-300 hover:bg-red-500/30'
                            : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30'
                            }`}
                    >
                        {isAttack ? <Zap size={14} className="animate-pulse" /> : <Play size={14} />}
                        <span className="text-xs font-bold tracking-wide">
                            {isAttack ? 'ATTACK MODE' : 'NORMAL MODE'}
                        </span>
                        {isManualMode && <span className="text-[9px] bg-white/10 px-1.5 rounded ml-1">MANUAL</span>}
                    </button>

                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                        </span>
                        <span className="text-indigo-400 text-xs font-semibold tracking-wide">LIVE</span>
                    </div>

                    <button
                        onClick={toggleTheme}
                        className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20 transition-all"
                        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    >
                        {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                    </button>
                </div>

                {/* Nav links */}
                <div className="flex items-center gap-1">
                    {navLinks.map(({ to, label, icon: Icon }) => {
                        const active = pathname === to;
                        return (
                            <Link key={to} to={to}>
                                <motion.div
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${active
                                        ? 'bg-indigo-600/30 text-indigo-400 border border-indigo-500/40'
                                        : 'text-main-muted hover:text-main-text hover:bg-main-accent/5'
                                        }`}
                                >
                                    <Icon size={14} />
                                    {label}
                                </motion.div>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </nav>
    );
}
