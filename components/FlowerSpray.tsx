import React, { useEffect, useState } from 'react';

const FLOWERS = ['🌸', '🌺', '🌹', '🌷', '🌻', '🌼', '💐'];

export const FlowerSpray: React.FC = () => {
  const [particles, setParticles] = useState<{ id: number; left: string; fontSize: string; symbol: string }[]>([]);

  useEffect(() => {
    const newParticles = Array.from({ length: 30 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}vw`,
      fontSize: `${Math.random() * 2 + 1.5}rem`,
      symbol: FLOWERS[Math.floor(Math.random() * FLOWERS.length)],
    }));
    setParticles(newParticles);
  }, []);

  return (
    <>
      {particles.map((p) => (
        <div
          key={p.id}
          className="flower-particle"
          style={{
            left: p.left,
            fontSize: p.fontSize,
            bottom: '-50px',
            animationDuration: `${Math.random() * 2 + 2}s`,
          }}
        >
          {p.symbol}
        </div>
      ))}
    </>
  );
};
