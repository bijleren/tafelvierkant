import type { TafeltestQuestion } from '../../lib/types';

// Interpolate green (#4CAF50) → red (#d9663f) based on 0..1
function lerpColor(t: number): string {
  const r = Math.round(76 + (217 - 76) * t);
  const g = Math.round(175 + (102 - 175) * t);
  const b = Math.round(80 + (63 - 80) * t);
  return `rgb(${r},${g},${b})`;
}

interface HeatmapProps {
  questions: TafeltestQuestion[];
  mode: 'correctness' | 'speed';
  operator?: '×' | '÷';
}

export default function TafeltestHeatmap({ questions, mode, operator = '×' }: HeatmapProps) {
  const qMap = new Map<string, TafeltestQuestion>();
  questions.forEach(q => qMap.set(`${q.row}-${q.col}`, q));

  const timings = questions
    .filter(q => q.correct === true && q.elapsedMs !== null)
    .map(q => q.elapsedMs as number);
  const minMs = timings.length > 0 ? Math.min(...timings) : 0;
  const maxMs = timings.length > 0 ? Math.max(...timings) : 1;
  const range = maxMs - minMs || 1;

  function cellBg(q: TafeltestQuestion | undefined): string {
    if (!q || q.correct === null) return '#ece7dd';
    if (mode === 'correctness') return q.correct ? '#d6f0d6' : '#f7d9d2';
    if (!q.correct || q.elapsedMs === null) return '#f7d9d2';
    const t = (q.elapsedMs - minMs) / range;
    return lerpColor(Math.min(1, Math.max(0, t)));
  }

  function cellText(q: TafeltestQuestion | undefined): string {
    if (!q || q.correct === null) return '';
    if (mode === 'correctness') return q.correct ? '✓' : '✗';
    if (!q.correct || q.elapsedMs === null) return '✗';
    return (q.elapsedMs / 1000).toFixed(1) + 's';
  }

  function cellTextColor(q: TafeltestQuestion | undefined): string {
    if (!q || q.correct === null) return '#9a8c70';
    if (mode === 'correctness') return q.correct ? '#2e7d32' : '#c0392b';
    if (!q.correct || q.elapsedMs === null) return '#c0392b';
    return '#ffffff';
  }

  return (
    <div className="overflow-x-auto rounded-xl">
      <table className="border-collapse mx-auto rounded-xl overflow-hidden shadow-sm bg-white text-[11px]">
        <tbody>
          <tr>
            <td className="w-[36px] h-[36px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">{operator}</td>
            {[1,2,3,4,5,6,7,8,9,10].map(j => (
              <td key={j} className="w-[36px] h-[36px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">{j}</td>
            ))}
          </tr>
          {[1,2,3,4,5,6,7,8,9,10].map(i => (
            <tr key={i}>
              <td className="w-[36px] h-[36px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">{i}</td>
              {[1,2,3,4,5,6,7,8,9,10].map(j => {
                const q = qMap.get(`${i}-${j}`);
                return (
                  <td
                    key={j}
                    title={q ? (operator === '÷' ? `${i*j}÷${j}=${i}` : `${i}×${j}=${i*j}`) : undefined}
                    style={{ backgroundColor: cellBg(q), color: cellTextColor(q) }}
                    className="w-[36px] h-[36px] border border-[#e0d4bb] text-center font-fredoka font-bold leading-none"
                  >
                    {cellText(q)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {mode === 'speed' && timings.length > 0 && (
        <div className="mt-2 flex items-center gap-2 justify-center">
          <span className="text-xs font-semibold text-ink-soft">Snel</span>
          <div className="h-3 w-32 rounded-full" style={{ background: 'linear-gradient(to right, #4CAF50, #d9663f)' }} />
          <span className="text-xs font-semibold text-ink-soft">Traag</span>
        </div>
      )}
    </div>
  );
}
