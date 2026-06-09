import { useEffect, useState } from 'react';

const COLORS = ['#946B29','#c79a4e','#e91e63','#9c27b0','#3f51b5','#2196f3',
                 '#00bcd4','#4CAF50','#FFEB3B','#FFC107','#FF9800'];

interface Piece {
  id: number; color: string; left: string; delay: string; size: string;
}

export default function Confetti({ active }: { active: boolean }) {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (!active) { setPieces([]); return; }
    setPieces(Array.from({ length: 160 }, (_, i) => ({
      id: i,
      color: COLORS[i % COLORS.length],
      left: `${Math.random() * 100}vw`,
      delay: `${(Math.random() * 3).toFixed(2)}s`,
      size: `${Math.random() * 8 + 5}px`,
    })));
  }, [active]);

  if (!pieces.length) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map(p => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            top: '-12px',
            left: p.left,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animation: 'confetti-fall 4.5s ease-out forwards',
            borderRadius: Math.random() > 0.5 ? '50%' : '0',
          }}
        />
      ))}
    </div>
  );
}
