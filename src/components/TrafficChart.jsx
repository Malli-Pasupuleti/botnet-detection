import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useSimulationContext } from '../context/SimulationContext';

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="glass rounded-xl p-3 border border-indigo-500/30 text-xs">
            <p className="text-indigo-300 font-bold mb-2 mono">{label}</p>
            {payload.map(p => (
                <div key={p.name} className="flex items-center gap-2 mb-1">
                    <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                    <span className="text-slate-400 capitalize">{p.name}:</span>
                    <span className="text-white font-semibold">{p.value.toLocaleString()}</span>
                </div>
            ))}
        </div>
    );
};
export default function TrafficChart() {
    const { chartData } = useSimulationContext();

    // Guard if chartData isn't loaded yet from websocket
    if (!chartData || chartData.length === 0) {
        return <div className="w-full h-64 flex items-center justify-center text-slate-500 text-sm">Waiting for Telemetry...</div>;
    }

    return (
        <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }} barCategoryGap="30%">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.1)" vertical={false} />
                    <XAxis
                        dataKey="name"
                        tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99,102,241,0.06)' }} />
                    <Legend
                        formatter={(val) => <span style={{ color: '#94a3b8', fontSize: 11 }}>{val}</span>}
                    />
                    <Bar dataKey="normal" name="Normal" fill="#6366f1" radius={[4, 4, 0, 0]}
                        style={{ filter: 'drop-shadow(0 0 4px rgba(99,102,241,0.4))' }} />
                    <Bar dataKey="malicious" name="Malicious" fill="#ef4444" radius={[4, 4, 0, 0]}
                        style={{ filter: 'drop-shadow(0 0 4px rgba(239,68,68,0.5))' }} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
