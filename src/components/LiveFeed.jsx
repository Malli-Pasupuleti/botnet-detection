import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal } from 'lucide-react';

export default function LiveFeed({ logs }) {
    const containerRef = useRef(null);
    const endRef = useRef(null);

    // Auto-scroll to bottom of the terminal only
    useEffect(() => {
        if (containerRef.current) {
            const container = containerRef.current;
            const isNearBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 100;

            if (isNearBottom) {
                container.scrollTo({
                    top: container.scrollHeight,
                    behavior: 'smooth'
                });
            }
        }
    }, [logs]);

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center gap-2 mb-3">
                <Terminal size={14} className="text-slate-400" />
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Live Terminal Feed</h3>
                <div className="ml-auto w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            <div
                ref={containerRef}
                className="flex-1 bg-black/40 rounded-lg border border-slate-800 p-3 overflow-y-auto font-mono text-[11px] leading-relaxed"
            >
                <AnimatePresence initial={false}>
                    {[...logs].reverse().map((log) => {
                        const isMal = log.prediction === 'Malicious';
                        return (
                            <motion.div
                                key={log.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className={`mb-1.5 pb-1.5 border-b border-white/5 break-all ${isMal ? 'text-red-400/90' : 'text-slate-400'}`}
                            >
                                <span className="text-slate-600 mr-2">[{log.timestamp}]</span>
                                <span className={isMal ? 'text-red-300' : 'text-indigo-300'}>{log.src}</span>
                                <span className="text-slate-500 mx-1">→</span>
                                <span className={isMal ? 'text-red-300' : 'text-indigo-300'}>{log.dst}</span>
                                <span className="ml-2 text-slate-500">
                                    {log.protocol} {Math.round(log.size / 1024)}KB
                                </span>
                                {isMal && (
                                    <span className="ml-2 font-bold text-red-500 bg-red-500/10 px-1 rounded">
                                        BLOCK
                                    </span>
                                )}
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
                <div ref={endRef} />
            </div>
        </div>
    );
}
