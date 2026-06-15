import { useState, useCallback, useEffect, useRef } from 'react';
import { RefreshCw, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

interface Fraction {
  num: number;
  den: number;
  simplN: number;
  simplD: number;
}

interface Question {
  fractionA: Fraction;
  fractionB: Fraction;
  equal: boolean;
}

function makeFraction(simplN: number, simplD: number, factor: number): Fraction {
  return { num: simplN * factor, den: simplD * factor, simplN, simplD };
}

function generateQuestion(): Question {
  for (let attempt = 0; attempt < 200; attempt++) {
    const simplN = 1 + Math.floor(Math.random() * 4);
    const simplD = simplN + 1 + Math.floor(Math.random() * (9 - simplN));
    if (simplD > 10) continue;
    if (gcd(simplN, simplD) !== 1) continue;

    const maxFA = Math.floor(Math.min(10 / simplN, 10 / simplD));
    if (maxFA < 2) continue;
    const fA = 2 + Math.floor(Math.random() * (maxFA - 1));

    const equal = Math.random() < 0.5;

    if (equal) {
      const others = [];
      for (let f = 2; f <= maxFA; f++) if (f !== fA) others.push(f);
      if (others.length === 0) continue;
      const fB = others[Math.floor(Math.random() * others.length)];
      return {
        fractionA: makeFraction(simplN, simplD, fA),
        fractionB: makeFraction(simplN, simplD, fB),
        equal: true,
      };
    } else {
      for (let a2 = 0; a2 < 50; a2++) {
        const sN2 = 1 + Math.floor(Math.random() * 4);
        const sD2 = sN2 + 1 + Math.floor(Math.random() * (9 - sN2));
        if (sD2 > 10) continue;
        if (gcd(sN2, sD2) !== 1) continue;
        if (sN2 === simplN && sD2 === simplD) continue;
        const maxFB = Math.floor(Math.min(10 / sN2, 10 / sD2));
        if (maxFB < 2) continue;
        const fB = 2 + Math.floor(Math.random() * (maxFB - 1));
        if (simplD * fA === sD2 * fB) continue;
        return {
          fractionA: makeFraction(simplN, simplD, fA),
          fractionB: makeFraction(sN2, sD2, fB),
          equal: false,
        };
      }
    }
  }
  return {
    fractionA: makeFraction(1, 2, 3),
    fractionB: makeFraction(1, 2, 4),
    equal: true,
  };
}

// ─── Fraction visuals ─────────────────────────────────────────────────────────

function FractionDisplay({ num, den, label, size = 'lg' }: { num: number; den: number; label?: string; size?: 'sm' | 'lg' }) {
  const textSize = size === 'lg' ? 'text-3xl' : 'text-xl';
  const barW = size === 'lg' ? 'w-8' : 'w-6';
  return (
    <div className="flex flex-col items-center gap-0.5">
      {label && <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wide mb-0.5">{label}</span>}
      <div className="inline-flex flex-col items-center gap-[3px]">
        <span className={`font-fredoka font-bold ${textSize} text-ink leading-none`}>{num}</span>
        <div className={`${barW} h-[3px] bg-ink rounded-full`} />
        <span className={`font-fredoka font-bold ${textSize} text-ink leading-none`}>{den}</span>
      </div>
    </div>
  );
}

// Inline fraction for feedback text
function InlineFraction({ num, den, color }: { num: number; den: number; color: string }) {
  return (
    <span className="inline-flex flex-col items-center align-middle mx-1" style={{ lineHeight: 1, verticalAlign: 'middle' }}>
      <span className={`font-fredoka font-bold text-sm leading-none ${color}`}>{num}</span>
      <span className={`block h-[2px] w-5 rounded-full my-[2px] ${color === 'text-green-800' ? 'bg-green-800' : 'bg-red-700'}`} />
      <span className={`font-fredoka font-bold text-sm leading-none ${color}`}>{den}</span>
    </span>
  );
}

// ─── Tablesquare ──────────────────────────────────────────────────────────────

const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TABLE_PX = 418;

interface TableProps {
  clicked: Set<string>;
  highlightedRows: Set<number>;
  highlightedCols: Set<number>;
  onCellClick: (row: number, col: number) => void;
}

function FractionTable({ clicked, highlightedRows, highlightedCols, onCellClick }: TableProps) {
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

  function headerBg(idx: number, isRow: boolean): string {
    if (isRow ? highlightedRows.has(idx) : highlightedCols.has(idx)) return '#16a34a';
    return '#946B29';
  }

  function cellBg(row: number, col: number): string {
    const key = `${row}-${col}`;
    if (clicked.has(key)) return '#fde68a';
    const rowHL = highlightedRows.has(row);
    const colHL = highlightedCols.has(col);
    if (rowHL && colHL) return '#d1fae5';
    if (rowHL || colHL) return '#ecfdf5';
    return row === col ? '#f3e9d6' : '#ffffff';
  }

  function cellTextColor(row: number, col: number): string {
    const key = `${row}-${col}`;
    if (clicked.has(key)) return '#92400e';
    if (highlightedRows.has(row) || highlightedCols.has(col)) return '#166534';
    return '#4a3f2e';
  }

  function cellIsBold(row: number, col: number): boolean {
    return clicked.has(`${row}-${col}`);
  }

  return (
    <div ref={containerRef} className="w-full flex justify-center">
      <div style={{ zoom: zoom as number }}>
        <table className="border-collapse shadow-sm rounded-2xl overflow-hidden" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td style={{ backgroundColor: '#946B29' }} className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">×</td>
              {COLS.map(j => (
                <td key={j}
                  style={{ backgroundColor: headerBg(j, false), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none"
                >{j}</td>
              ))}
            </tr>
            {ROWS.map(i => (
              <tr key={i}>
                <td style={{ backgroundColor: headerBg(i, true), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">{i}</td>
                {COLS.map(j => (
                  <td key={j}
                    style={{ backgroundColor: cellBg(i, j), color: cellTextColor(i, j), transition: 'background-color 0.15s' }}
                    onClick={() => onCellClick(i, j)}
                    className={`w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka text-sm leading-none cursor-pointer hover:opacity-75 select-none ${cellIsBold(i, j) ? 'font-bold' : 'font-semibold'}`}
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

export default function BreukenVergelijkenExercise({
  onCorrect, onMistake,
}: { onCorrect?: () => void; onMistake?: () => void }) {
  const [question, setQuestion] = useState<Question>(generateQuestion);
  const [clicked, setClicked] = useState<Set<string>>(new Set());
  const [answered, setAnswered] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [countdown, setCountdown] = useState<number | null>(null);

  const nextQuestion = useCallback(() => {
    setCountdown(null);
    setQuestion(generateQuestion());
    setClicked(new Set());
    setAnswered(false);
  }, []);

  useEffect(() => {
    if (answered && wasCorrect) setCountdown(3);
    if (!answered) setCountdown(null);
  }, [answered, wasCorrect]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) { nextQuestion(); return; }
    const t = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, nextQuestion]);

  function handleCellClick(row: number, col: number) {
    const key = `${row}-${col}`;
    setClicked(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }

  function handleJudge(answer: boolean) {
    const correct = answer === question.equal;
    setScore(s => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    if (correct) onCorrect?.(); else onMistake?.();
    setWasCorrect(correct);
    setAnswered(true);
  }

  // Rows/cols with 2+ clicked cells get highlighted
  const rowCounts = new Map<number, number>();
  const colCounts = new Map<number, number>();
  for (const key of clicked) {
    const [r, c] = key.split('-').map(Number);
    rowCounts.set(r, (rowCounts.get(r) ?? 0) + 1);
    colCounts.set(c, (colCounts.get(c) ?? 0) + 1);
  }
  const highlightedRows = new Set<number>();
  const highlightedCols = new Set<number>();
  for (const [r, count] of rowCounts) if (count >= 2) highlightedRows.add(r);
  for (const [c, count] of colCounts) if (count >= 2) highlightedCols.add(c);

  const { fractionA, fractionB, equal } = question;

  return (
    <div className="space-y-2">
      {/* Score header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Breuken vergelijken</p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">{score.correct}/{score.total} goed</p>
        )}
      </div>

      {/* ── Two-column layout ── */}
      <div className="flex gap-3 items-start">

        {/* LEFT: table */}
        <div className="flex-1 min-w-0">
          {clicked.size > 0 && !answered && (
            <div className="flex justify-end mb-1 px-0.5">
              <button
                onClick={() => setClicked(new Set())}
                className="text-[11px] font-semibold text-ink-soft hover:text-brand transition-colors"
              >
                Markering wissen
              </button>
            </div>
          )}
          <FractionTable
            clicked={clicked}
            highlightedRows={highlightedRows}
            highlightedCols={highlightedCols}
            onCellClick={handleCellClick}
          />
        </div>

        {/* RIGHT: fractions + question + feedback + buttons */}
        <div className="w-52 flex-shrink-0 bg-white border border-line rounded-2xl shadow-sm px-4 py-4 flex flex-col gap-3">

          {/* Fractions */}
          <div className="flex items-center justify-center gap-3">
            <FractionDisplay num={fractionA.num} den={fractionA.den} label="Breuk A" />
            <span className="font-fredoka font-bold text-xl text-ink-soft self-center mt-4">=?</span>
            <FractionDisplay num={fractionB.num} den={fractionB.den} label="Breuk B" />
          </div>

          {/* Hint */}
          {!answered && (
            <p className="text-center text-[11px] font-semibold text-ink-soft leading-snug">
              Gebruik het tafelvierkant om te redeneren.
            </p>
          )}

          {/* Feedback */}
          {answered && (
            <div className={`rounded-xl px-3 py-2.5 flex flex-col gap-1 ${wasCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              <div className="flex items-center gap-1.5">
                {wasCorrect
                  ? <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                  : <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                }
                <span className={`font-fredoka font-bold text-sm ${wasCorrect ? 'text-green-800' : 'text-red-700'}`}>
                  {wasCorrect ? 'Correct!' : 'Fout!'}
                </span>
              </div>
              <div className={`flex items-center gap-1 flex-wrap text-sm font-fredoka font-semibold ${wasCorrect ? 'text-green-800' : 'text-red-700'}`}>
                <InlineFraction num={fractionA.simplN} den={fractionA.simplD} color={wasCorrect ? 'text-green-800' : 'text-red-700'} />
                <span>{equal ? '=' : '≠'}</span>
                <InlineFraction num={fractionB.simplN} den={fractionB.simplD} color={wasCorrect ? 'text-green-800' : 'text-red-700'} />
              </div>
            </div>
          )}

          {/* Judge / Next buttons */}
          {!answered ? (
            <div className="space-y-1.5">
              <p className="text-center text-sm font-bold text-ink">Zijn ze gelijk?</p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleJudge(true)}
                  className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-fredoka font-bold text-base rounded-xl transition-colors"
                >
                  Ja
                </button>
                <button
                  onClick={() => handleJudge(false)}
                  className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-fredoka font-bold text-base rounded-xl transition-colors"
                >
                  Nee
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <button
                onClick={nextQuestion}
                className={`flex items-center justify-center gap-1 py-2.5 text-white font-fredoka font-semibold text-sm rounded-xl transition-all ${
                  countdown !== null && wasCorrect ? 'bg-green-600 hover:bg-green-700' : 'bg-brand hover:bg-brand-dark'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
                {countdown !== null && wasCorrect ? `Volgende (${countdown})` : 'Volgende'}
              </button>
              <button
                onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
                className="flex items-center justify-center gap-1 px-3 py-2 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Opnieuw starten
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
