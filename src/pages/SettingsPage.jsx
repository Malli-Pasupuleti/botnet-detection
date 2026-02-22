import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Zap, Clock, Shield, AlertCircle, Save, RotateCcw, Activity } from 'lucide-react';
import { useSimulationContext } from '../context/SimulationContext';

const DEFAULT_CONFIG = {
    phaseDurations: {
        'IDLE': 8,
        'RECON': 10,
        'PROPAGATION': 12,
        'DDOS': 15,
        'CLEANUP': 8
    },
    malChances: {
        'IDLE': 0.1,
        'RECON': 0.3,
        'PROPAGATION': 0.6,
        'DDOS': 0.9,
        'CLEANUP': 0.05
    }
};

export default function SettingsPage() {
    const { config, updateConfig } = useSimulationContext();
    const [localConfig, setLocalConfig] = useState(DEFAULT_CONFIG);
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState(null);

    const [initialized, setInitialized] = useState(false);

    useEffect(() => {
        if (!initialized && config && config.phaseDurations && Object.keys(config.phaseDurations).length > 0) {
            setLocalConfig(config);
            setInitialized(true);
        }
    }, [config, initialized]);

    const handleDurationChange = (phase, val) => {
        setLocalConfig(prev => ({
            ...prev,
            phaseDurations: { ...prev.phaseDurations, [phase]: parseInt(val) || 0 }
        }));
    };

    const handleChanceChange = (phase, val) => {
        setLocalConfig(prev => ({
            ...prev,
            malChances: { ...prev.malChances, [phase]: parseFloat(val) }
        }));
    };

    const handleSave = async () => {
        setSaving(true);
        setStatus(null);
        try {
            await updateConfig({
                phase_durations: localConfig.phaseDurations,
                mal_chance_recon: localConfig.malChances['RECON'],
                mal_chance_propagation: localConfig.malChances['PROPAGATION'],
                mal_chance_ddos: localConfig.malChances['DDOS']
            });
            setStatus({ type: 'success', msg: 'Configuration updated successfully! Engine reloaded.' });
            setTimeout(() => setStatus(null), 3000);
        } catch (err) {
            setStatus({ type: 'error', msg: 'Failed to update configuration. Check backend status.' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen pt-16 cyber-grid bg-main-bg transition-colors duration-300">
            <div className="max-w-4xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-main-text flex items-center gap-2">
                            <Zap className="text-indigo-400" size={20} />
                            Simulation Engine Config
                        </h1>
                        <p className="text-main-muted text-sm mt-0.5">Adjust botnet behavior, timing, and detection sensitivity</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setLocalConfig(DEFAULT_CONFIG)}
                            className="glass px-4 py-2 rounded-xl border border-indigo-500/10 text-xs font-bold text-slate-500 flex items-center gap-2 hover:bg-white/5 transition-all uppercase tracking-widest"
                        >
                            <RotateCcw size={14} />
                            Reset Defaults
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg glow-indigo disabled:opacity-50 transition-all uppercase tracking-widest"
                        >
                            {saving ? <div className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <Save size={14} />}
                            {saving ? 'Applying...' : 'Save Changes'}
                        </button>
                    </div>
                </div>

                {status && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`mb-6 p-4 rounded-xl border ${status.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border-red-500/30 text-red-400'} flex items-center gap-3 text-sm font-medium`}
                    >
                        <AlertCircle size={18} />
                        {status.msg}
                    </motion.div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Phase Durations */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="glass rounded-2xl p-6 border border-indigo-500/10"
                    >
                        <h2 className="text-sm font-bold text-white mb-6 flex items-center gap-2">
                            <Clock size={16} className="text-indigo-400" />
                            Phase Durations (Ticks)
                        </h2>
                        <div className="space-y-6">
                            {localConfig.phaseDurations && Object.entries(localConfig.phaseDurations).map(([phase, value]) => (
                                <div key={phase} className="space-y-2">
                                    <div className="flex justify-between text-[10px] uppercase font-bold text-main-muted">
                                        <span>{phase} Phase</span>
                                        <span className="text-indigo-400 mono">{value} ticks</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="1" max="60"
                                        value={value}
                                        onChange={(e) => handleDurationChange(phase, e.target.value)}
                                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                    />
                                    <div className="flex justify-between text-[8px] text-slate-600 mono uppercase">
                                        <span>Short</span>
                                        <span>Long</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Threat Intensity */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="glass rounded-2xl p-6 border border-indigo-500/10"
                    >
                        <h2 className="text-sm font-bold text-white mb-6 flex items-center gap-2">
                            <Shield size={16} className="text-indigo-400" />
                            Attack Intensity (% Chance)
                        </h2>
                        <div className="space-y-6">
                            {localConfig.malChances && ['RECON', 'PROPAGATION', 'DDOS'].map((phase) => (
                                <div key={phase} className="space-y-2">
                                    <div className="flex justify-between text-[10px] uppercase font-bold text-main-muted">
                                        <span>{phase} Malicious Chance</span>
                                        <span className="text-red-400 mono">{(localConfig.malChances[phase] * 100).toFixed(0)}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0" max="1" step="0.05"
                                        value={localConfig.malChances[phase]}
                                        onChange={(e) => handleChanceChange(phase, e.target.value)}
                                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-red-500"
                                    />
                                    <div className="flex justify-between text-[8px] text-slate-600 mono uppercase">
                                        <span>Stealthy</span>
                                        <span>Aggressive</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-8 p-4 bg-indigo-500/5 rounded-xl border border-indigo-500/10">
                            <h3 className="text-[10px] font-black text-indigo-300 uppercase mb-2 flex items-center gap-1">
                                <Activity size={10} />
                                Engine Note
                            </h3>
                            <p className="text-[10px] text-slate-500 leading-relaxed italic">
                                Higher intensity values increase the probability of malicious packets being generated during designated attack phases, stressing the ML detection model.
                            </p>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
