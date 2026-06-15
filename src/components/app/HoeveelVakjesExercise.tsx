import { useRef, useEffect } from 'react';
import type { HoeveelVakjesState } from '../../hooks/useHoeveelVakjes';
import { useI18n } from '../../contexts/I18nContext';

// ─── Visual grid ──────────────────────────────────────────────────────────────

function Grid({ rows, cols, t }: { rows: number; cols: number; t: (k: string) => string }) {
  const maxDim = Math.max(rows, cols);
  const cellPx = maxDim <= 4 ? 36 : maxDim <= 6 ? 28 : maxDim <= 8 ? 22 : 17;
  const gap = maxDim <= 6 ? 3 : 2;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-1">
        <div style={{ width: cellPx + 4 }} />
        <span className="font-fredoka font-bold text-sm text-brand">{cols} {t('exercise.hoeveelVakjesColumns')}</span>
      </div>
      <div className="flex items-start gap-1">
        <div
          className="flex items-center justify-center"
          style={{ width: cellPx + 4, height: rows * (cellPx + gap) - gap }}
        >
          <span
            className="font-fredoka font-bold text-sm text-brand whitespace-nowrap"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {rows} {t('exercise.hoeveelVakjesRows')}
          </span>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`,
            gridTemplateRows: `repeat(${rows}, ${cellPx}px)`,
            gap: `${gap}px`,
          }}
        >
          {Array.from({ length: rows * cols }, (_, i) => (
            <div key={i} style={{ width: cellPx, height: cellPx }} className="bg-brand rounded-sm shadow-sm" />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Interactive tablesquare ──────────────────────────────────────────────────

interface TableSquareProps {
  correctCell: { row: number; col: number } | null;
  wrongCell: { row: number; col: number } | null;
  disabled: boolean;
  onCellClick: (row: number, col: number) => void;
}

function InteractiveTableSquare({ correctCell, wrongCell, disabled, onCellClick }: TableSquareProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const CELL = 42;
  const TABLE_PX = CELL * 11;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      const scale = Math.min(1, entry.contentRect.width / TABLE_PX);
      el.style.setProperty('--sq-scale', String(scale));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [TABLE_PX]);

  function cellBg(r: number, c: number) {
    if (correctCell?.row === r && correctCell?.col === c) return '#bbf7d0';
    if (wrongCell?.row === r && wrongCell?.col === c) return '#fecaca';
    return r === c ? '#f3e9d6' : '#ffffff';
  }

  function cellBorder(r: number, c: number) {
    if (correctCell?.row === r && correctCell?.col === c) return '2px solid #22c55e';
    if (wrongCell?.row === r && wrongCell?.col === c) return '2px solid #ef4444';
    return '1px solid #e0d4bb';
  }

  const hdr = '#8B6914';

  return (
    <div
      ref={containerRef}
      className="w-full flex justify-center"
      style={{ '--sq-scale': '1' } as React.CSSProperties}
    >
      <div style={{ zoom: 'var(--sq-scale)' as unknown as number }}>
        <table
          className="border-collapse rounded-2xl overflow-hidden shadow-sm bg-white"
          style={{ width: TABLE_PX }}
        >
          <tbody>
            <tr>
              <td style={{ width: CELL, height: CELL, backgroundColor: hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">×</td>
              {[1,2,3,4,5,6,7,8,9,10].map(j => (
                <td key={j} style={{ width: CELL, height: CELL, backgroundColor: hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">{j}</td>
              ))}
            </tr>
            {[1,2,3,4,5,6,7,8,9,10].map(i => (
              <tr key={i}>
                <td style={{ width: CELL, height: CELL, backgroundColor: hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">{i}</td>
                {[1,2,3,4,5,6,7,8,9,10].map(j => (
                  <td
                    key={j}
                    onClick={() => !disabled && onCellClick(i, j)}
                    style={{
                      width: CELL, height: CELL,
                      backgroundColor: cellBg(i, j),
                      border: cellBorder(i, j),
                      cursor: disabled ? 'default' : 'pointer',
                      transition: 'background-color 0.15s',
                    }}
                    className={`text-center font-fredoka font-bold text-[17px] text-ink select-none${!disabled ? ' hover:bg-amber-50' : ''}`}
                  >
                    {i * j}
                  </td>
                ))}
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
  const { t } = useI18n();
  const { currentQuestion, currentIndex, questions, wrongCell, correctCell, answering, submitAnswer } = state;

  if (!currentQuestion) return null;

  const total = questions.length;
  const progress = total > 0 ? (currentIndex / total) * 100 : 0;

  return (
    <div className="space-y-3">
      {/* Question card */}
      <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
        <div className="h-1.5 bg-line">
          <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-soft uppercase tracking-wide">
              {t('exercise.hoeveelVakjesQuestion')} {currentIndex + 1} / {total}
            </span>
            <span className="font-fredoka font-bold text-xl text-ink">{t('exercise.hoeveelVakjesTitle')}</span>
          </div>
          <div className="flex justify-center py-1">
            <Grid rows={currentQuestion.row} cols={currentQuestion.col} t={t} />
          </div>
        </div>
      </div>

      {/* Interactive tablesquare */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
        <InteractiveTableSquare
          correctCell={correctCell}
          wrongCell={wrongCell}
          disabled={answering}
          onCellClick={(r, c) => submitAnswer(r, c, onComplete)}
        />
      </div>
    </div>
  );
}
