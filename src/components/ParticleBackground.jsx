import { useEffect, useState } from 'react';

export default function ParticleBackground() {
    const [particles, setParticles] = useState([]);

    useEffect(() => {
        // Generate random particles
        const particleCount = 50;
        const newParticles = Array.from({ length: particleCount }).map((_, i) => ({
            id: i,
            left: `${Math.random() * 100}vw`,
            animationDuration: `${Math.random() * 10 + 10}s`, // 10-20s duration
            animationDelay: `${Math.random() * 5}s`, // 0-5s delay
            size: `${Math.random() * 4 + 2}px`, // 2-6px size
            opacity: Math.random() * 0.5 + 0.1, // 0.1-0.6 opacity
        }));
        setParticles(newParticles);
    }, []);

    return (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
            {particles.map((p) => (
                <div
                    key={p.id}
                    className="particle"
                    style={{
                        left: p.left,
                        bottom: '-20px',
                        width: p.size,
                        height: p.size,
                        animationDuration: p.animationDuration,
                        animationDelay: p.animationDelay,
                        boxShadow: `0 0 ${p.size} rgba(99, 102, 241, 0.8)`
                    }}
                />
            ))}
        </div>
    );
}
