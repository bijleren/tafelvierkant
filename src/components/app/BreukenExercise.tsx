import { useState, useCallback, useEffect, useRef, FormEvent } from 'react';
import { RefreshCw, ChevronRight, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

interface FractionQuestion {
  num: number;
  den: number;
  factor: number;
  simplN: number;
  simplD: number;
}

function generateQuestion(): FractionQuestion {
  for (let attempt = 0; attempt < 100; attempt++) {
    const k = 2 + Math.floor(Math.random() * 8);
    const n = 1 + Math.floor(Math.random() * 9);
    const m = 2 + Math.floor(Math.random() * 9);
    if (n >= m) continue;
    if (gcd(n, m) !== 1) continue;
    const num = n * k;
    const den = m * k;
    if (num > 100 || den > 100) continue;
    return { num, den, factor: k, simplN: n, simplD: m };
  }
  return { num: 2, den: 8, factor: 2, simplN: 1, simplD: 4 };
}

function validFactors(num: number, den: number): Set<number> {
  const result = new Set<number>();
  for (let f = 2; f <= 10; f++) {
    if (num % f === 0 && den % f === 0 && num / f <= 10 && den / f <= 10) result.add(f);
  }
  return result;
}

// ─── Fraction display ─────────────────────────────────────────────────────────

function Fraction({ num, den, dim = false }: { num: number; den: number; dim?: boolean }) {
  return (
    <div className={`inline-flex flex-col items-center gap-[3px] transition-opacity flex-shrink-0 ${dim ? 'opacity-35' : ''}`}>
      <span className="font-fredoka font-bold text-3xl text-ink leading-none">{num}</span>
      <div className="w-8 h-[3px] bg-ink rounded-full" />
      <span className="font-fredoka font-bold text-3xl text-ink leading-none">{den}</span>
    </div>
  );
}

// ─── Input box ────────────────────────────────────────────────────────────────

function InputBox({ value, active, onClick }: { value: string; active: boolean; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center cursor-pointer select-none transition-all font-fredoka font-bold text-xl leading-none flex-shrink-0
        ${active ? 'border-brand bg-brand-tint ring-2 ring-brand/30 text-ink' : 'border-line bg-white text-ink-soft hover:border-brand-soft'}`}
    >
      {value || <span className="text-ink-soft/40 text-base">?</span>}
    </div>
  );
}

// ─── Compact numpad (2 rows of 5 + backspace) ─────────────────────────────────

function CompactNumPad({ value, onChange, maxLength = 2 }: {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
}) {
  function press(d: string) {
    if (value.length < maxLength) onChange(value + d);
  }
  const btnCls = 'flex-1 h-[30px] rounded-md border border-line bg-white font-fredoka font-semibold text-sm text-ink hover:bg-brand-tint hover:border-brand active:scale-95 transition-all select-none';
  return (
    <div className="flex-1 flex flex-col gap-[3px] min-w-0">
      <div className="flex gap-[3px]">
        {['0','1','2','3','4'].map(d => (
          <button key={d} type="button" onClick={() => press(d)} className={btnCls}>{d}</button>
        ))}
      </div>
      <div className="flex gap-[3px]">
        {['5','6','7','8','9'].map(d => (
          <button key={d} type="button" onClick={() => press(d)} className={btnCls}>{d}</button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange(value.slice(0, -1))}
        className="h-[18px] rounded-md border border-red-200 bg-red-50 text-[11px] text-red-400 hover:bg-red-100 hover:border-red-300 hover:text-red-600 active:scale-95 transition-all select-none"
      >
        ⌫
      </button>
    </div>
  );
}

// ─── Table ────────────────────────────────────────────────────────────────────

type Phase = 'pickFactor' | 'enterFraction' | 'done';

interface FractionTableProps {
  phase: Phase;
  chosenFactor: number | null;
  resultN: number | null;
  resultD: number | null;
  factorError: Set<number>;
  onColClick?: (col: number) => void;
}

const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TABLE_PX = 418;

function FractionTable({ phase, chosenFactor, resultN, resultD, factorError, onColClick }: FractionTableProps) {
  const hCol = phase !== 'pickFactor' ? chosenFactor : null;
  const isPickable = phase === 'pickFactor';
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

  function colHeaderBg(col: number) {
    if (hCol === col) return '#16a34a';
    if (factorError.has(col)) return '#dc2626';
    return '#946B29';
  }
  function rowHeaderBg(row: number) {
    if (hCol !== null && (row === resultN || row === resultD)) return '#16a34a';
    return '#946B29';
  }
  function cellBg(row: number, col: number) {
    const d = row === col;
    if (hCol !== null && col === hCol) {
      if (row === resultN || row === resultD) return '#d6f0d6';
      return d ? '#c8e6c9' : '#e8f5e9';
    }
    return d ? '#f3e9d6' : '#ffffff';
  }
  function cellColor(row: number, col: number) {
    if (hCol !== null && col === hCol) {
      if (row === resultN || row === resultD) return '#166534';
      return '#2e7d32';
    }
    return '#4a3f2e';
  }
  function cellBold(row: number, col: number) {
    return hCol !== null && col === hCol && (row === resultN || row === resultD) ? 'font-bold' : 'font-semibold';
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
                  style={{ backgroundColor: colHeaderBg(j), transition: 'background-color 0.25s' }}
                  onClick={() => isPickable && onColClick?.(j)}
                  className={`w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none ${isPickable ? 'cursor-pointer hover:opacity-75 transition-opacity' : ''}`}
                >{j}</td>
              ))}
            </tr>
            {ROWS.map(i => (
              <tr key={i}>
                <td style={{ backgroundColor: rowHeaderBg(i), transition: 'background-color 0.25s' }} className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">{i}</td>
                {COLS.map(j => (
                  <td key={j}
                    style={{ backgroundColor: cellBg(i, j), color: cellColor(i, j), transition: 'background-color 0.25s' }}
                    className={`w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka text-sm leading-none ${cellBold(i, j)}`}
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

export default function BreukenExercise({ onCorrect, onMistake }: { onCorrect?: () => void; onMistake?: () => void }) {
  const { t } = useI18n();
  const [question, setQuestion] = useState<FractionQuestion>(generateQuestion);
  const [phase, setPhase] = useState<Phase>('pickFactor');
  const [chosenFactor, setChosenFactor] = useState<number | null>(null);
  const [factorError, setFactorError] = useState<Set<number>>(new Set());
  const [inputN, setInputN] = useState('');
  const [inputD, setInputD] = useState('');
  const [activeField, setActiveField] = useState<'num' | 'den'>('num');
  const [fractionError, setFractionError] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [countdown, setCountdown] = useState<number | null>(null);

  const valid = validFactors(question.num, question.den);
  const resultN = chosenFactor ? question.num / chosenFactor : null;
  const resultD = chosenFactor ? question.den / chosenFactor : null;

  const nextQuestion = useCallback(() => {
    setCountdown(null);
    setQuestion(generateQuestion());
    setPhase('pickFactor');
    setChosenFactor(null);
    setFactorError(new Set());
    setInputN('');
    setInputD('');
    setActiveField('num');
    setFractionError(false);
  }, []);

  // Start countdown on correct answer
  useEffect(() => {
    if (phase === 'done' && !fractionError) {
      setCountdown(3);
    }
    if (phase !== 'done') {
      setCountdown(null);
    }
  }, [phase, fractionError]);

  // Tick countdown
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) { nextQuestion(); return; }
    const t = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, nextQuestion]);

  function handleColClick(col: number) {
    if (phase !== 'pickFactor') return;
    if (valid.has(col)) {
      setChosenFactor(col);
      setPhase('enterFraction');
      setActiveField('num');
    } else {
      setFactorError(prev => new Set([...prev, col]));
    }
  }

  function handleNumPadChange(v: string) {
    if (activeField === 'num') {
      setInputN(v);
      if (v.length === 1 && v !== '1') setActiveField('den');
      if (v.length === 2) setActiveField('den');
    } else {
      setInputD(v);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (resultN === null || resultD === null) return;
    const correct = parseInt(inputN) === resultN && parseInt(inputD) === resultD;
    setScore(s => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    if (correct) onCorrect?.(); else onMistake?.();
    setFractionError(!correct);
    setPhase('done');
  }

  const isPick = phase === 'pickFactor';
  const isEnter = phase === 'enterFraction';
  const isDone = phase === 'done';

  const numpadValue = activeField === 'num' ? inputN : inputD;

  return (
    <div className="space-y-2">

      {/* Score header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('exercise.breukenHeader')}</p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">{score.correct}/{score.total} {t('exercise.breukenScoreGood')}</p>
        )}
      </div>

      {/* ── Compact exercise card ── */}
      <form onSubmit={handleSubmit}>
        <div className="bg-white border border-line rounded-2xl shadow-sm px-3 py-2.5 flex items-center gap-3">

          {/* LEFT: fraction area */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Fraction num={question.num} den={question.den} dim={isDone} />

            {(isEnter || isDone) && chosenFactor !== null && resultN !== null && resultD !== null && (
              <>
                {/* ÷k arrow */}
                <div className="flex flex-col items-center flex-shrink-0" style={{ gap: 1 }}>
                  <span className="text-[9px] font-bold text-brand leading-none">÷{chosenFactor}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-brand" />
                  <span className="text-[9px] font-bold text-brand leading-none">÷{chosenFactor}</span>
                </div>

                {/* Input boxes or result */}
                {isEnter && (
                  <div className="flex flex-col items-center gap-1 flex-shrink-0">
                    <InputBox value={inputN} active={activeField === 'num'} onClick={() => setActiveField('num')} />
                    <div className="w-10 h-[3px] bg-ink rounded-full" />
                    <InputBox value={inputD} active={activeField === 'den'} onClick={() => setActiveField('den')} />
                  </div>
                )}
                {isDone && <Fraction num={resultN} den={resultD} />}
              </>
            )}
          </div>

          {/* MIDDLE: numpad (enterFraction) | instruction (pickFactor) | feedback (done) */}
          {isEnter && (
            <CompactNumPad value={numpadValue} onChange={handleNumPadChange} maxLength={2} />
          )}

          {isPick && (
            <p className="flex-1 text-[11px] font-bold text-brand text-center leading-tight px-1">
              {factorError.size > 0
                ? <><span className="text-wrong-line">{[...factorError].join(', ')} {t('exercise.breukenTableNotWork')}</span> {t('exercise.breukenClickOther')}</>
                : t('exercise.breukenClickCol')
              }
            </p>
          )}

          {isDone && (
            <div className={`flex-1 flex items-center gap-1.5 text-sm font-bold ${!fractionError ? 'text-ok-line' : 'text-wrong-line'}`}>
              {!fractionError
                ? <><CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {t('exercise.correct')}</>
                : <><XCircle className="w-4 h-4 flex-shrink-0" /> {t('exercise.breukenWasResult')} {resultN}/{resultD}</>
              }
            </div>
          )}

          {/* RIGHT: action buttons column */}
          <div className="flex flex-col gap-1.5 flex-shrink-0">
            {isEnter && (
              <button
                type="submit"
                disabled={!inputN || !inputD}
                className="px-3 py-1.5 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors whitespace-nowrap"
              >
                {t('exercise.check')}
              </button>
            )}
            {isDone && (
              <button
                type="button"
                onClick={nextQuestion}
                className={`flex items-center gap-1 px-3 py-1.5 text-white font-fredoka font-semibold text-sm rounded-xl transition-all whitespace-nowrap ${
                  countdown !== null && !fractionError
                    ? 'bg-ok-line hover:bg-green-700'
                    : 'bg-brand hover:bg-brand-dark'
                }`}
              >
                {countdown !== null && !fractionError
                  ? <><ChevronRight className="w-3 h-3" /> {countdown}</>
                  : <><ChevronRight className="w-3 h-3" /> {t('exercise.next')}</>
                }
              </button>
            )}
            <button
              type="button"
              onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
              className="flex items-center justify-center gap-1 px-3 py-1.5 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
            >
              <RefreshCw className="w-3 h-3" /> {t('exercise.new')}
            </button>
          </div>
        </div>
      </form>

      {/* ── Table ── */}
      <FractionTable
        phase={phase}
        chosenFactor={chosenFactor}
        resultN={resultN}
        resultD={resultD}
        factorError={factorError}
        onColClick={handleColClick}
      />
    </div>
  );
}
