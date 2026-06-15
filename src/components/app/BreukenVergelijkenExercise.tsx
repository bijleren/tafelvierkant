import { useState, useCallback, useEffect, useRef } from 'react';
import { RefreshCw, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';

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

function allDistinct(a: number, b: number, c: number, d: number): boolean {
  return new Set([a, b, c, d]).size === 4;
}

function generateQuestion(): Question {
  for (let attempt = 0; attempt < 400; attempt++) {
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
      const fa = makeFraction(simplN, simplD, fA);
      const fb = makeFraction(simplN, simplD, fB);
      if (!allDistinct(fa.num, fa.den, fb.num, fb.den)) continue;
      return { fractionA: fa, fractionB: fb, equal: true };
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
        const fa = makeFraction(simplN, simplD, fA);
        const fb = makeFraction(sN2, sD2, fB);
        if (!allDistinct(fa.num, fa.den, fb.num, fb.den)) continue;
        return { fractionA: fa, fractionB: fb, equal: false };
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

function FractionDisplay({ num, den, label, numColor, denColor }: {
  num: number; den: number; label?: string;
  numColor?: string; denColor?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      {label && <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wide mb-0.5">{label}</span>}
      <div className="inline-flex flex-col items-center gap-[3px]">
        <span className={`font-fredoka font-bold text-3xl leading-none ${numColor ?? 'text-ink'}`}>{num}</span>
        <div className="w-8 h-[3px] bg-ink rounded-full" />
        <span className={`font-fredoka font-bold text-3xl leading-none ${denColor ?? 'text-ink'}`}>{den}</span>
      </div>
    </div>
  );
}

function InlineFraction({ num, den, colorClass }: { num: number; den: number; colorClass: string }) {
  return (
    <span className="inline-flex flex-col items-center align-middle mx-1" style={{ lineHeight: 1, verticalAlign: 'middle' }}>
      <span className={`font-fredoka font-bold text-sm leading-none ${colorClass}`}>{num}</span>
      <span className={`block h-[2px] w-5 rounded-full my-[2px] ${colorClass === 'text-green-800' ? 'bg-green-800' : 'bg-red-700'}`} />
      <span className={`font-fredoka font-bold text-sm leading-none ${colorClass}`}>{den}</span>
    </span>
  );
}

// ─── Number badge ─────────────────────────────────────────────────────────────

function NumBadge({ value, variant }: { value: number; variant: 'a' | 'b' }) {
  const cls = variant === 'a'
    ? 'bg-blue-100 text-blue-700 border-blue-300'
    : 'bg-orange-100 text-orange-700 border-orange-300';
  return (
    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md border font-fredoka font-bold text-sm ${cls}`}>
      {value}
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
  preA: Set<number>; // cell values to tint blue (fraction A)
  preB: Set<number>; // cell values to tint orange (fraction B)
  onCellClick: (row: number, col: number) => void;
}

function FractionTable({ clicked, highlightedRows, highlightedCols, preA, preB, onCellClick }: TableProps) {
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

  function cellStyle(row: number, col: number): { bg: string; color: string; ring?: string } {
    const key = `${row}-${col}`;
    const val = row * col;
    const isClicked = clicked.has(key);
    const rowHL = highlightedRows.has(row);
    const colHL = highlightedCols.has(col);

    if (isClicked) return { bg: '#fde68a', color: '#92400e' };
    if (rowHL && colHL) return { bg: '#d1fae5', color: '#166534' };
    if (rowHL || colHL) return { bg: '#ecfdf5', color: '#166534' };
    if (preA.has(val) && preB.has(val)) return { bg: '#e9d5ff', color: '#6b21a8' }; // both — purple
    if (preA.has(val)) return { bg: '#dbeafe', color: '#1d4ed8' };
    if (preB.has(val)) return { bg: '#ffedd5', color: '#c2410c' };
    return { bg: row === col ? '#f3e9d6' : '#ffffff', color: '#4a3f2e' };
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
                {COLS.map(j => {
                  const s = cellStyle(i, j);
                  return (
                    <td key={j}
                      style={{ backgroundColor: s.bg, color: s.color, transition: 'background-color 0.15s' }}
                      onClick={() => onCellClick(i, j)}
                      className="w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka font-semibold text-sm leading-none cursor-pointer hover:opacity-75 select-none"
                    >{i * j}</td>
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

export default function BreukenVergelijkenExercise({
  onCorrect, onMistake,
}: { onCorrect?: () => void; onMistake?: () => void }) {
  const { t } = useI18n();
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

  // Pre-highlight sets: values for each fraction
  const preA = new Set([fractionA.num, fractionA.den]);
  const preB = new Set([fractionB.num, fractionB.den]);

  return (
    <div className="space-y-2">
      {/* Score header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('exercise.breukenVergelijkenLabel')}</p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">{score.correct}/{score.total} {t('exercise.breukenVergelijkenScoreGood')}</p>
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
                {t('exercise.breukenVergelijkenClearMarking')}
              </button>
            </div>
          )}
          <FractionTable
            clicked={clicked}
            highlightedRows={highlightedRows}
            highlightedCols={highlightedCols}
            preA={answered ? new Set() : preA}
            preB={answered ? new Set() : preB}
            onCellClick={handleCellClick}
          />
        </div>

        {/* RIGHT: fractions + question + feedback + buttons */}
        <div className="w-52 flex-shrink-0 bg-white border border-line rounded-2xl shadow-sm px-4 py-4 flex flex-col gap-3">

          {/* Fractions */}
          <div className="flex items-center justify-center gap-3">
            <FractionDisplay
              num={fractionA.num} den={fractionA.den} label={t('exercise.breukenVergelijkenFractionA')}
              numColor="text-blue-700" denColor="text-blue-700"
            />
            <span className="font-fredoka font-bold text-xl text-ink-soft self-center mt-4">=?</span>
            <FractionDisplay
              num={fractionB.num} den={fractionB.den} label={t('exercise.breukenVergelijkenFractionB')}
              numColor="text-orange-600" denColor="text-orange-600"
            />
          </div>

          {/* Instruction */}
          {!answered && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 space-y-2">
              <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.breukenVergelijkenMethod')}</p>
              <div className="space-y-1.5 text-[11px] font-semibold text-ink leading-snug">
                <div className="flex items-center gap-1.5">
                  <span className="text-ink-soft">1.</span>
                  <span>Zoek</span>
                  <NumBadge value={fractionA.num} variant="a" />
                  <span>en</span>
                  <NumBadge value={fractionB.num} variant="b" />
                  <span>{t('exercise.breukenVergelijkenSameRow')}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-ink-soft">2.</span>
                  <span>Zoek</span>
                  <NumBadge value={fractionA.den} variant="a" />
                  <span>en</span>
                  <NumBadge value={fractionB.den} variant="b" />
                  <span>{t('exercise.breukenVergelijkenSameRow')}</span>
                </div>
                <p className="text-ink-soft pt-0.5 border-t border-slate-200">
                  {t('exercise.breukenVergelijkenColExpl')}
                </p>
              </div>
            </div>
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
                  {wasCorrect ? t('exercise.correct') : t('exercise.wrong')}
                </span>
              </div>
              <div className={`flex items-center gap-1 flex-wrap text-sm font-fredoka font-semibold ${wasCorrect ? 'text-green-800' : 'text-red-700'}`}>
                <InlineFraction num={fractionA.simplN} den={fractionA.simplD} colorClass={wasCorrect ? 'text-green-800' : 'text-red-700'} />
                <span>{equal ? '=' : '≠'}</span>
                <InlineFraction num={fractionB.simplN} den={fractionB.simplD} colorClass={wasCorrect ? 'text-green-800' : 'text-red-700'} />
              </div>
            </div>
          )}

          {/* Judge / Next buttons */}
          {!answered ? (
            <div className="space-y-1.5">
              <p className="text-center text-sm font-bold text-ink">{t('exercise.breukenVergelijkenJudgePrompt')}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleJudge(true)}
                  className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-fredoka font-bold text-base rounded-xl transition-colors"
                >
                  {t('exercise.breukenVergelijkenYes')}
                </button>
                <button
                  onClick={() => handleJudge(false)}
                  className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-fredoka font-bold text-base rounded-xl transition-colors"
                >
                  {t('exercise.breukenVergelijkenNo')}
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
                {countdown !== null && wasCorrect ? `${t('exercise.next')} (${countdown})` : t('exercise.next')}
              </button>
              <button
                onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
                className="flex items-center justify-center gap-1 px-3 py-2 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t('exercise.breukenVergelijkenRestart')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
