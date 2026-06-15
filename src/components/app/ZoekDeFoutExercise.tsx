import { useState, useEffect, useRef, useCallback } from 'react';
import { CELL_COLORS } from '../../lib/types';
import { useI18n } from '../../contexts/I18nContext';

const TABLE_PX = 462;

interface WrongCell {
  row: number;
  col: number;
  correct: number;
  shown: number;
}

interface Props {
  isActive: (row: number, col: number) => boolean;
  highlightMode: boolean;
  onCorrect?: () => void;
  onMistake?: () => void;
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s}s`;
}

function pickWrongValue(correct: number, allProducts: number[]): number {
  const candidates = allProducts.filter(v => v !== correct);
  if (candidates.length === 0) return correct === 0 ? 1 : correct + 1;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export default function ZoekDeFoutExercise({ isActive, highlightMode, onCorrect, onMistake }: Props) {
  const { t } = useI18n();
  const [round, setRound] = useState(0);
  const [wrongCell, setWrongCell] = useState<WrongCell | null>(null);
  const [found, setFound] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [startMs, setStartMs] = useState<number | null>(null);
  const [cellFeedback, setCellFeedback] = useState<Map<string, 'correct' | 'wrong'>>(new Map());
  const [countdown, setCountdown] = useState<number | null>(null);
  const [hoverRow, setHoverRow] = useState<number | null>(null);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Zoom to fit container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setZoom(Math.min(1, entry.contentRect.width / TABLE_PX));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Build cells and pick wrong one on each round
  const init = useCallback(() => {
    const allProducts: number[] = [];
    for (let r = 1; r <= 10; r++) {
      for (let c = 1; c <= 10; c++) {
        if (isActive(r, c)) allProducts.push(r * c);
      }
    }
    if (allProducts.length === 0) return;

    // Pick a random active cell as the wrong one
    const activePairs: [number, number][] = [];
    for (let r = 1; r <= 10; r++) {
      for (let c = 1; c <= 10; c++) {
        if (isActive(r, c)) activePairs.push([r, c]);
      }
    }
    const [wr, wc] = activePairs[Math.floor(Math.random() * activePairs.length)];
    const correct = wr * wc;
    const shown = pickWrongValue(correct, allProducts);

    setWrongCell({ row: wr, col: wc, correct, shown });
    setFound(false);
    setAttempts(0);
    setElapsedMs(0);
    setStartMs(Date.now());
    setCellFeedback(new Map());
    setCountdown(null);
  }, [isActive]);

  useEffect(() => {
    init();
  }, [init, round]); // eslint-disable-line react-hooks/exhaustive-deps

  // Timer
  useEffect(() => {
    if (found || startMs === null) return;
    timerRef.current = setInterval(() => setElapsedMs(Date.now() - startMs), 100);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [found, startMs]);

  // Countdown after found
  useEffect(() => {
    if (!found) return;
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(3);
    let remaining = 3;
    const interval = setInterval(() => {
      remaining--;
      if (remaining <= 0) {
        clearInterval(interval);
        setCountdown(null);
        setRound(r => r + 1);
      } else {
        setCountdown(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [found]);

  function handleCellClick(row: number, col: number) {
    if (found || !wrongCell) return;
    const key = `${row}-${col}`;

    if (row === wrongCell.row && col === wrongCell.col) {
      setFound(true);
      setCellFeedback(new Map([[key, 'correct']]));
      setElapsedMs(Date.now() - (startMs ?? Date.now()));
      onCorrect?.();
    } else {
      setAttempts(a => a + 1);
      onMistake?.();
      setCellFeedback(prev => new Map(prev).set(key, 'wrong'));
      setTimeout(() => {
        setCellFeedback(prev => { const n = new Map(prev); n.delete(key); return n; });
      }, 500);
    }
  }

  function getCellBg(row: number, col: number): string {
    const key = `${row}-${col}`;
    const fb = cellFeedback.get(key);
    if (fb === 'correct') return CELL_COLORS.correct;
    if (fb === 'wrong') return CELL_COLORS.incorrect;
    const isDiag = row === col;
    if (highlightMode && (hoverRow === row || hoverCol === col) && !fb) {
      return isDiag ? '#e8d5b0' : '#fef3dc';
    }
    return isDiag ? CELL_COLORS.diagonal : CELL_COLORS.normal;
  }

  function getDisplayValue(row: number, col: number): number {
    if (wrongCell && row === wrongCell.row && col === wrongCell.col) {
      return found ? wrongCell.correct : wrongCell.shown;
    }
    return row * col;
  }

  const activeCellCount = (() => {
    let n = 0;
    for (let r = 1; r <= 10; r++)
      for (let c = 1; c <= 10; c++)
        if (isActive(r, c)) n++;
    return n;
  })();

  if (activeCellCount === 0) {
    return (
      <div className="bg-white border border-line rounded-2xl p-8 text-center">
        <p className="text-ink-soft font-fredoka font-semibold">{t('exercise.zoekFoutSelectTable')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Stats bar */}
      <div className="bg-white border border-line rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('exercise.time')}</p>
            <p className="font-fredoka font-bold text-lg text-ink tabular-nums">{formatTime(elapsedMs)}</p>
          </div>
          <div className="w-px h-8 bg-line" />
          <div className="text-center">
            <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('exercise.attempts')}</p>
            <p className="font-fredoka font-bold text-lg text-ink tabular-nums">{attempts}</p>
          </div>
        </div>

        {found ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-ok-line/10 border border-ok-line/30 rounded-xl">
              <span className="font-fredoka font-bold text-sm text-ok-line">{t('exercise.zoekFoutFound')}</span>
              <span className="text-xs font-semibold text-ink-soft">
                {wrongCell?.row} × {wrongCell?.col} = {wrongCell?.shown} {t('exercise.zoekFoutMustBe')} {wrongCell?.correct}
              </span>
            </div>
            {countdown !== null && (
              <span className="font-fredoka font-bold text-sm text-ink-soft tabular-nums">
                {t('exercise.zoekFoutNewRound')} {countdown}…
              </span>
            )}
          </div>
        ) : (
          <p className="text-sm font-semibold text-ink-soft">
            {t('exercise.zoekFoutClickWrong')}
          </p>
        )}
      </div>

      {/* Table */}
      <div ref={containerRef} className="bg-white border border-line rounded-2xl shadow-sm p-3 w-full flex justify-center overflow-hidden">
        <div style={{ zoom: zoom as number }}>
          <table
            className="border-collapse rounded-2xl overflow-hidden"
            style={{ width: TABLE_PX }}
          >
            <tbody>
              <tr>
                <td className="w-[42px] h-[42px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-base">×</td>
                {[1,2,3,4,5,6,7,8,9,10].map(j => (
                  <td
                    key={j}
                    className={`w-[42px] h-[42px] text-center border border-[#e0d4bb] font-fredoka font-bold text-base text-white transition-colors ${
                      highlightMode && hoverCol === j ? 'bg-brand-dark' : 'bg-brand'
                    }`}
                  >
                    {j}
                  </td>
                ))}
              </tr>

              {[1,2,3,4,5,6,7,8,9,10].map(i => (
                <tr key={i}>
                  <td
                    className={`w-[42px] h-[42px] text-center border border-[#e0d4bb] font-fredoka font-bold text-base text-white transition-colors ${
                      highlightMode && hoverRow === i ? 'bg-brand-dark' : 'bg-brand'
                    }`}
                  >
                    {i}
                  </td>
                  {[1,2,3,4,5,6,7,8,9,10].map(j => {
                    if (!isActive(i, j)) {
                      const isDiag = i === j;
                      return (
                        <td
                          key={j}
                          style={{ backgroundColor: isDiag ? '#c8c4bc' : '#d8d4ce' }}
                          className="w-[42px] h-[42px] border border-[#ccc8c0]"
                        />
                      );
                    }

                    const key = `${i}-${j}`;
                    const fb = cellFeedback.get(key);
                    const isWrong = wrongCell !== null && i === wrongCell.row && j === wrongCell.col;
                    const displayVal = getDisplayValue(i, j);
                    const bg = getCellBg(i, j);

                    return (
                      <td
                        key={j}
                        onClick={() => !found && handleCellClick(i, j)}
                        onMouseEnter={() => { setHoverRow(i); setHoverCol(j); }}
                        onMouseLeave={() => { if (hoverRow === i) setHoverRow(null); if (hoverCol === j) setHoverCol(null); }}
                        style={{
                          backgroundColor: bg,
                          transition: 'background-color 0.15s',
                          transform: fb === 'wrong' ? 'scale(0.92)' : 'scale(1)',
                        }}
                        className={`w-[42px] h-[42px] border border-[#e0d4bb] text-center select-none
                          ${!found ? 'cursor-pointer hover:brightness-95' : ''}
                          ${found && isWrong ? 'ring-2 ring-ok-line' : ''}
                        `}
                      >
                        <span
                          className={`font-fredoka font-bold text-[17px] ${
                            fb === 'correct' ? 'text-ok-line' :
                            fb === 'wrong' ? 'text-wrong-line' :
                            'text-ink'
                          }`}
                        >
                          {displayVal}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
