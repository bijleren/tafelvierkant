import { useRef, useEffect } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { HoeveelVakjesState } from '../../hooks/useHoeveelVakjes';

// ─── Visual grid ──────────────────────────────────────────────────────────────

function Grid({ rows, cols }: { rows: number; cols: number }) {
  const maxDim = Math.max(rows, cols);
  const cellPx = maxDim <= 4 ? 38 : maxDim <= 6 ? 30 : maxDim <= 8 ? 24 : 19;
  const gap = maxDim <= 6 ? 3 : 2;

  return (
    <div className="flex flex-col items-center gap-1">
      {/* Column count label */}
      <div className="flex items-center gap-1">
        <div style={{ width: cellPx + 4 }} /> {/* spacer for row label */}
        <span className="font-fredoka font-bold text-sm text-brand min-w-0">
          {cols} kolommen
        </span>
      </div>
      <div className="flex items-start gap-1">
        {/* Row count label rotated */}
        <div className="flex items-center justify-center" style={{ width: cellPx + 4, height: rows * (cellPx + gap) - gap }}>
          <span
            className="font-fredoka font-bold text-sm text-brand whitespace-nowrap"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {rows} rijen
          </span>
        </div>
        {/* The actual grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`,
            gridTemplateRows: `repeat(${rows}, ${cellPx}px)`,
            gap: `${gap}px`,
          }}
        >
          {Array.from({ length: rows * cols }, (_, i) => (
            <div
              key={i}
              style={{ width: cellPx, height: cellPx }}
              className="bg-brand rounded-sm shadow-sm"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Interactive tablesquare ──────────────────────────────────────────────────

interface TableSquareProps {
  highlightRow: number;
  highlightCol: number;
  correctCell: { row: number; col: number } | null;
  wrongCell: { row: number; col: number } | null;
  disabled: boolean;
  onCellClick: (row: number, col: number) => void;
}

function InteractiveTableSquare({
  highlightRow, highlightCol, correctCell, wrongCell, disabled, onCellClick,
}: TableSquareProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const CELL = 42;
  const COLS = 11; // header + 10
  const TABLE_PX = CELL * COLS;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      const scale = Math.min(1, entry.contentRect.width / TABLE_PX);
      el.style.setProperty('--scale', String(scale));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [TABLE_PX]);

  function cellBg(r: number, c: number) {
    if (correctCell && correctCell.row === r && correctCell.col === c) return '#bbf7d0'; // green-200
    if (wrongCell && wrongCell.row === r && wrongCell.col === c) return '#fecaca'; // red-200
    if (r === c) return '#f3e9d6';
    return '#ffffff';
  }

  function cellBorder(r: number, c: number) {
    if (correctCell && correctCell.row === r && correctCell.col === c) return '2px solid #22c55e';
    if (wrongCell && wrongCell.row === r && wrongCell.col === c) return '2px solid #ef4444';
    return '1px solid #e0d4bb';
  }

  const headerBg = '#8B6914'; // brand-dark
  const headerHighlight = '#f59e0b'; // amber-400 — shows WHERE to look

  return (
    <div
      ref={containerRef}
      className="w-full flex justify-center"
      style={{ '--scale': '1' } as React.CSSProperties}
    >
      <div style={{ zoom: 'var(--scale)' as unknown as number }}>
        <table
          className="border-collapse rounded-2xl overflow-hidden shadow-sm bg-white"
          style={{ width: TABLE_PX }}
        >
          <tbody>
            {/* Header row */}
            <tr>
              <td
                style={{ width: CELL, height: CELL, backgroundColor: headerBg }}
                className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white"
              >
                ×
              </td>
              {[1,2,3,4,5,6,7,8,9,10].map(j => (
                <td
                  key={j}
                  style={{
                    width: CELL, height: CELL,
                    backgroundColor: j === highlightCol ? headerHighlight : headerBg,
                    transition: 'background-color 0.2s',
                  }}
                  className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white"
                >
                  {j}
                </td>
              ))}
            </tr>

            {[1,2,3,4,5,6,7,8,9,10].map(i => (
              <tr key={i}>
                <td
                  style={{
                    width: CELL, height: CELL,
                    backgroundColor: i === highlightRow ? headerHighlight : headerBg,
                    transition: 'background-color 0.2s',
                  }}
                  className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white"
                >
                  {i}
                </td>
                {[1,2,3,4,5,6,7,8,9,10].map(j => {
                  const isTarget = i === highlightRow && j === highlightCol;
                  const bg = cellBg(i, j);
                  const border = cellBorder(i, j);
                  return (
                    <td
                      key={j}
                      onClick={() => !disabled && onCellClick(i, j)}
                      style={{
                        width: CELL, height: CELL,
                        backgroundColor: bg,
                        border,
                        cursor: disabled ? 'default' : 'pointer',
                        transition: 'background-color 0.15s',
                      }}
                      className={`text-center font-fredoka font-bold text-[17px] text-ink select-none
                        ${!disabled && !isTarget ? 'hover:bg-amber-50' : ''}
                        ${isTarget && !correctCell && !wrongCell ? 'ring-2 ring-amber-300 ring-inset' : ''}
                      `}
                    >
                      {i * j}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  state: HoeveelVakjesState;
  onComplete: () => void;
}

export default function HoeveelVakjesExercise({ state, onComplete }: Props) {
  const { currentQuestion, currentIndex, questions, correctCount, mistakeCount, wrongCell, correctCell, answering, submitAnswer } = state;

  if (!currentQuestion) return null;

  const total = questions.length;
  const progress = total > 0 ? (currentIndex / total) * 100 : 0;
  const accuracy = currentIndex > 0
    ? Math.round((correctCount / (currentIndex)) * 100)
    : null;

  return (
    <div className="space-y-3">
      {/* Question card */}
      <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
        {/* Progress bar */}
        <div className="h-1.5 bg-line">
          <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>

        <div className="p-5 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-soft uppercase tracking-wide">
              Vraag {currentIndex + 1} / {total}
            </span>
            {accuracy !== null && (
              <span className="text-xs font-bold text-ink-soft">
                {accuracy}% goed
              </span>
            )}
          </div>

          {/* Question */}
          <div className="text-center space-y-1">
            <p className="font-fredoka font-bold text-xl text-ink">
              Hoeveel vakjes zijn er?
            </p>
            <p className="text-sm font-semibold text-ink-soft">
              Klik op het antwoord in het tafelvierkant
            </p>
          </div>

          {/* Grid */}
          <div className="flex justify-center py-2">
            <Grid rows={currentQuestion.row} cols={currentQuestion.col} />
          </div>
        </div>
      </div>

      {/* Score row */}
      <div className="flex gap-3">
        <div className="flex-1 bg-white border border-line rounded-xl px-3 py-2.5 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
          <span className="font-fredoka font-bold text-sm text-ink">{correctCount} goed</span>
        </div>
        <div className="flex-1 bg-white border border-line rounded-xl px-3 py-2.5 flex items-center gap-2">
          <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
          <span className="font-fredoka font-bold text-sm text-ink">{mistakeCount} fout</span>
        </div>
      </div>

      {/* Interactive tablesquare */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-4">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-3">
          Klik op het antwoord
        </p>
        <InteractiveTableSquare
          highlightRow={currentQuestion.row}
          highlightCol={currentQuestion.col}
          correctCell={correctCell}
          wrongCell={wrongCell}
          disabled={answering}
          onCellClick={(r, c) => submitAnswer(r, c, onComplete)}
        />
      </div>
    </div>
  );
}
