import { useState, useCallback, useEffect, useRef } from 'react';
import { RefreshCw, ChevronRight } from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Question {
  products: number[];
  validTables: Set<number>;
}

function generateQuestion(selectedTables: number[]): Question {
  const pool = selectedTables.filter(t => t >= 2 && t <= 10);
  const tables = pool.length > 0 ? pool : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const base = tables[Math.floor(Math.random() * tables.length)];
  const count = 1 + Math.floor(Math.random() * 3);
  const rows = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, count);
  const products = rows.map(r => r * base);
  const validTables = new Set<number>();
  for (let t = 2; t <= 10; t++) {
    if (products.every(p => p % t === 0 && p / t >= 1 && p / t <= 10)) validTables.add(t);
  }
  return { products, validTables };
}

// ─── Table ────────────────────────────────────────────────────────────────────

type Phase = 'asking' | 'answered';

interface TableProps {
  phase: Phase;
  chosen: number | null;
  validTables: Set<number>;
  products: number[];
}

const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TABLE_PX = 418;

function RecognitionTable({ phase, chosen, validTables, products }: TableProps) {
  const productSet = new Set(products);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setZoom(Math.min(1, entry.contentRect.width / TABLE_PX));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const answeredCorrectly = phase === 'answered' && chosen !== null && validTables.has(chosen);

  function colHeaderBg(col: number) {
    if (phase !== 'answered') return '#946B29';
    if (validTables.has(col)) return '#16a34a';
    if (chosen === col) return '#dc2626';
    return '#946B29';
  }
  function rowHeaderBg(row: number) {
    if (answeredCorrectly && chosen !== null) {
      if (products.some(p => p % chosen === 0 && p / chosen === row)) return '#16a34a';
    }
    return '#946B29';
  }
  function cellBg(row: number, col: number) {
    const isDiag = row === col;
    const isProductCell = productSet.has(row * col);
    if (phase !== 'answered') return isDiag ? '#f3e9d6' : '#ffffff';
    const isValidCol = validTables.has(col);
    const isChosenWrong = chosen !== null && !validTables.has(chosen) && col === chosen;
    if (isValidCol) return isProductCell ? '#d6f0d6' : isDiag ? '#f3e9d6' : '#edf7ed';
    if (isChosenWrong) return isDiag ? '#f3e9d6' : '#fee2e2';
    return isDiag ? '#d8cbb0' : '#ece7dd';
  }
  function cellColor(row: number, col: number) {
    if (phase !== 'answered') return '#4a3f2e';
    if (validTables.has(col)) return '#2e5c2e';
    if (chosen !== null && !validTables.has(chosen) && col === chosen) return '#991b1b';
    return '#9a8c70';
  }

  return (
    <div ref={containerRef} className="w-full flex justify-center">
      <div style={{ zoom: zoom as number }}>
        <table className="border-collapse shadow-sm rounded-2xl overflow-hidden" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td style={{ backgroundColor: '#946B29' }} className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">×</td>
              {COLS.map(j => (
                <td key={j} style={{ backgroundColor: colHeaderBg(j), transition: 'background-color 0.3s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">{j}</td>
              ))}
            </tr>
            {ROWS.map(i => (
              <tr key={i}>
                <td style={{ backgroundColor: rowHeaderBg(i), transition: 'background-color 0.3s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">{i}</td>
                {COLS.map(j => (
                  <td key={j}
                    style={{ backgroundColor: cellBg(i, j), color: cellColor(i, j), transition: 'background-color 0.3s' }}
                    className="w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka font-semibold text-sm leading-none"
                  >{i * j}</td>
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

interface Props { selectedTables: number[] }

export default function HerkenningExercise({ selectedTables }: Props) {
  const [question, setQuestion] = useState<Question>(() => generateQuestion(selectedTables));
  const [phase, setPhase] = useState<Phase>('asking');
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [countdown, setCountdown] = useState<number | null>(null);

  const isCorrect = chosen !== null && question.validTables.has(chosen);
  const validList = [...question.validTables].sort((a, b) => a - b);

  const nextQuestion = useCallback(() => {
    setCountdown(null);
    setQuestion(generateQuestion(selectedTables));
    setPhase('asking');
    setChosen(null);
  }, [selectedTables]);

  // Start countdown on correct answer
  useEffect(() => {
    if (phase === 'answered' && isCorrect) {
      setCountdown(3);
    }
    if (phase === 'asking') {
      setCountdown(null);
    }
  }, [phase, isCorrect]);

  // Tick countdown
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) { nextQuestion(); return; }
    const t = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, nextQuestion]);

  function handleTableClick(t: number) {
    if (phase !== 'asking') return;
    setChosen(t);
    setPhase('answered');
    setScore(s => ({ correct: s.correct + (question.validTables.has(t) ? 1 : 0), total: s.total + 1 }));
  }

  // Button grid rows: [2,3,4], [5,6,7], [8,9,10]
  const TABLE_BUTTONS = [[2, 3, 4], [5, 6, 7], [8, 9, 10]];

  function btnCls(t: number): string {
    let base = 'w-full h-[30px] rounded-md border font-fredoka font-bold text-sm transition-all select-none ';
    if (phase === 'answered') {
      if (question.validTables.has(t)) return base + 'bg-green-100 border-green-400 text-green-700 shadow-sm';
      if (t === chosen) return base + 'bg-red-100 border-red-400 text-red-700';
      return base + 'bg-white border-line text-ink-soft opacity-40';
    }
    return base + 'bg-white border-line text-ink hover:border-brand hover:bg-brand-tint active:scale-95 cursor-pointer';
  }

  return (
    <div className="space-y-2">

      {/* Score header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Herkenning</p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">{score.correct}/{score.total} goed</p>
        )}
      </div>

      {/* ── Compact exercise card ── */}
      <div className="bg-white border border-line rounded-2xl shadow-sm px-3 py-2.5 space-y-2">
        <div className="flex items-center gap-3">

          {/* LEFT: number chips stacked */}
          <div className="flex flex-col gap-[3px] flex-shrink-0">
            {question.products.map((p, i) => (
              <div
                key={i}
                className="w-9 h-[30px] rounded-lg border-2 border-brand-soft bg-brand-tint flex items-center justify-center shadow-sm flex-shrink-0"
              >
                <span className="font-fredoka font-bold text-lg text-ink leading-none">{p}</span>
              </div>
            ))}
          </div>

          {/* MIDDLE: 3×3 table buttons */}
          <div className="flex-1 flex flex-col gap-[3px]">
            {TABLE_BUTTONS.map((row, ri) => (
              <div key={ri} className="flex gap-[3px]">
                {row.map(t => (
                  <button key={t} onClick={() => handleTableClick(t)} disabled={phase === 'answered'} className={btnCls(t)}>
                    {t}
                  </button>
                ))}
              </div>
            ))}
          </div>

          {/* RIGHT: action buttons */}
          <div className="flex flex-col gap-1.5 flex-shrink-0">
            {phase === 'answered' && (
              <button
                onClick={nextQuestion}
                className={`flex items-center justify-center gap-1 px-3 py-1.5 text-white font-fredoka font-semibold text-sm rounded-xl transition-all whitespace-nowrap ${
                  countdown !== null
                    ? 'bg-ok-line hover:bg-green-700'
                    : 'bg-brand hover:bg-brand-dark'
                }`}
              >
                {countdown !== null ? (
                  <><ChevronRight className="w-3 h-3" /> {countdown}</>
                ) : (
                  <><ChevronRight className="w-3 h-3" /> Volgende</>
                )}
              </button>
            )}
            <button
              onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
              className="flex items-center justify-center gap-1 px-3 py-1.5 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
            >
              <RefreshCw className="w-3 h-3" /> Nieuw
            </button>
          </div>
        </div>

        {/* Feedback row — full width, answered phase */}
        {phase === 'answered' && (
          <div className={`text-xs font-bold leading-snug px-1 ${isCorrect ? 'text-ok-line' : 'text-wrong-line'}`}>
            {isCorrect
              ? `Correct! Tafel ${chosen}.${validList.length > 1 ? ` Ook: ${validList.filter(v => v !== chosen).join(', ')}.` : ''}`
              : `Nee. Juiste tafel${validList.length > 1 ? 's' : ''}: ${validList.join(', ')}.`
            }
          </div>
        )}
      </div>

      {/* ── Multiplication table ── */}
      <RecognitionTable
        phase={phase}
        chosen={chosen}
        validTables={question.validTables}
        products={question.products}
      />
    </div>
  );
}
