import { useState, useCallback, useEffect, useRef, FormEvent } from 'react';
import { RefreshCw, ChevronRight, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import NumPad from './NumPad';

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
    let n = 1 + Math.floor(Math.random() * 9);
    let m = 2 + Math.floor(Math.random() * 9);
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

function FractionDisplay({ num, den, dim = false }: { num: number; den: number; dim?: boolean }) {
  return (
    <div className={`inline-flex flex-col items-center gap-0.5 transition-opacity ${dim ? 'opacity-40' : ''}`}>
      <span className="font-fredoka font-bold text-4xl text-ink leading-none">{num}</span>
      <div className="w-9 h-[3px] bg-ink rounded-full" />
      <span className="font-fredoka font-bold text-4xl text-ink leading-none">{den}</span>
    </div>
  );
}

// ─── Fraction input display ───────────────────────────────────────────────────

function FractionInputBox({
  value, active, onClick,
}: { value: string; active: boolean; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center cursor-pointer select-none transition-all font-fredoka font-bold text-2xl
        ${active
          ? 'border-brand bg-brand-tint ring-2 ring-brand-soft text-ink'
          : 'border-line bg-white text-ink-soft hover:border-brand-soft'
        }`}
    >
      {value || <span className="text-ink-soft/40 text-xl">?</span>}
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

const TABLE_PX = 418; // 11 cols × 38 px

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

  function colHeaderBg(col: number): string {
    if (hCol === col) return '#16a34a';
    if (factorError.has(col)) return '#dc2626';
    return '#946B29';
  }

  function rowHeaderBg(row: number): string {
    if (hCol !== null && (row === resultN || row === resultD)) return '#16a34a';
    return '#946B29';
  }

  function cellBg(row: number, col: number): string {
    const isDiag = row === col;
    if (hCol !== null && col === hCol) {
      if (row === resultN || row === resultD) return '#d6f0d6';
      return isDiag ? '#c8e6c9' : '#e8f5e9';
    }
    return isDiag ? '#f3e9d6' : '#ffffff';
  }

  function cellTextColor(row: number, col: number): string {
    if (hCol !== null && col === hCol) {
      if (row === resultN || row === resultD) return '#166534';
      return '#2e7d32';
    }
    return '#4a3f2e';
  }

  function cellWeight(row: number, col: number): string {
    if (hCol !== null && col === hCol && (row === resultN || row === resultD)) return 'font-bold';
    return 'font-semibold';
  }

  return (
    <div ref={containerRef} className="w-full flex justify-center">
      <div style={{ zoom: zoom as number }}>
      <table className="border-collapse shadow-sm rounded-2xl overflow-hidden" style={{ width: TABLE_PX }}>
        <tbody>
          <tr>
            <td style={{ backgroundColor: '#946B29' }}
              className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">×</td>
            {COLS.map(j => (
              <td key={j}
                style={{ backgroundColor: colHeaderBg(j), transition: 'background-color 0.25s' }}
                onClick={() => isPickable && onColClick?.(j)}
                className={`w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none ${isPickable ? 'cursor-pointer hover:opacity-75 transition-opacity' : 'cursor-default'}`}
                title={isPickable ? `Tafel van ${j}` : undefined}
              >{j}</td>
            ))}
          </tr>
          {ROWS.map(i => (
            <tr key={i}>
              <td style={{ backgroundColor: rowHeaderBg(i), transition: 'background-color 0.25s' }}
                className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">{i}</td>
              {COLS.map(j => (
                <td key={j}
                  style={{ backgroundColor: cellBg(i, j), color: cellTextColor(i, j), transition: 'background-color 0.25s' }}
                  className={`w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka text-sm leading-none ${cellWeight(i, j)}`}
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

export default function BreukenExercise() {
  const [question, setQuestion] = useState<FractionQuestion>(generateQuestion);
  const [phase, setPhase] = useState<Phase>('pickFactor');
  const [chosenFactor, setChosenFactor] = useState<number | null>(null);
  const [factorError, setFactorError] = useState<Set<number>>(new Set());
  const [inputN, setInputN] = useState('');
  const [inputD, setInputD] = useState('');
  const [activeField, setActiveField] = useState<'num' | 'den'>('num');
  const [fractionError, setFractionError] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const valid = validFactors(question.num, question.den);
  const resultN = chosenFactor ? question.num / chosenFactor : null;
  const resultD = chosenFactor ? question.den / chosenFactor : null;

  const nextQuestion = useCallback(() => {
    setQuestion(generateQuestion());
    setPhase('pickFactor');
    setChosenFactor(null);
    setFactorError(new Set());
    setInputN('');
    setInputD('');
    setActiveField('num');
    setFractionError(false);
  }, []);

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
      // Auto-advance to denominator after entering a non-"1" single digit
      if (v.length === 1 && v !== '1') setActiveField('den');
      // Also advance after 2 digits (covers "10")
      if (v.length === 2) setActiveField('den');
    } else {
      setInputD(v);
    }
  }

  function handleFractionSubmit(e: FormEvent) {
    e.preventDefault();
    if (resultN === null || resultD === null) return;
    const correct = parseInt(inputN) === resultN && parseInt(inputD) === resultD;
    setScore(s => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    setFractionError(!correct);
    setPhase('done');
  }

  const isPick = phase === 'pickFactor';
  const isEnter = phase === 'enterFraction';
  const isDone = phase === 'done';

  return (
    <div className="space-y-2">

      {/* Score bar */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Breuken vereenvoudigen</p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">{score.correct}/{score.total} goed</p>
        )}
      </div>

      {/* Card: fraction row + inline Controleer / feedback */}
      <div className="bg-white border border-line rounded-2xl shadow-sm px-4 py-3">
        <form onSubmit={handleFractionSubmit}>
          <div className="flex items-center gap-3">

            {/* Original fraction */}
            <div className="flex-shrink-0">
              <FractionDisplay num={question.num} den={question.den} dim={isDone} />
            </div>

            {/* Division arrow + input boxes or result */}
            {(isEnter || isDone) && chosenFactor !== null && resultN !== null && resultD !== null && (
              <>
                <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
                  <span className="text-[9px] font-bold text-brand leading-none">÷{chosenFactor}</span>
                  <ArrowRight className="w-4 h-4 text-brand" />
                  <span className="text-[9px] font-bold text-brand leading-none">÷{chosenFactor}</span>
                </div>

                {isEnter && (
                  <div className="inline-flex flex-col items-center gap-1 flex-shrink-0">
                    <FractionInputBox
                      value={inputN}
                      active={activeField === 'num'}
                      onClick={() => setActiveField('num')}
                    />
                    <div className="w-12 h-[3px] bg-ink rounded-full" />
                    <FractionInputBox
                      value={inputD}
                      active={activeField === 'den'}
                      onClick={() => setActiveField('den')}
                    />
                  </div>
                )}

                {isDone && <FractionDisplay num={resultN} den={resultD} />}
              </>
            )}

            <div className="flex-1" />

            {/* Controleer (enterFraction) or feedback (done) */}
            {isEnter && (
              <button
                type="submit"
                disabled={!inputN || !inputD}
                className="flex-shrink-0 px-4 py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors"
              >
                Controleer
              </button>
            )}

            {isDone && (
              <div className={`flex-shrink-0 flex items-center gap-1.5 text-sm font-bold ${!fractionError ? 'text-ok-line' : 'text-wrong-line'}`}>
                {!fractionError
                  ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  : <XCircle className="w-4 h-4 flex-shrink-0" />
                }
                <span>{!fractionError ? 'Correct!' : `= ${resultN}/${resultD}`}</span>
              </div>
            )}
          </div>
        </form>

        {/* Factor error */}
        {factorError.size > 0 && isPick && (
          <p className="mt-2 text-xs font-semibold text-wrong-line text-center">
            Tafel {[...factorError].join(', ')} {factorError.size === 1 ? 'is' : 'zijn'} geen gemeenschappelijke deler.
          </p>
        )}
      </div>

      {/* NumPad — only during enterFraction */}
      {isEnter && (
        <NumPad
          value={activeField === 'num' ? inputN : inputD}
          onChange={handleNumPadChange}
          maxLength={2}
        />
      )}

      {/* Action row: Nieuw left, Volgende right */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
          className="flex items-center gap-1.5 px-3 py-2 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Nieuw
        </button>

        {isDone && (
          <button
            type="button"
            onClick={nextQuestion}
            className="flex items-center gap-1.5 px-4 py-2 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            Volgende breuk
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Table */}
      <FractionTable
        phase={phase}
        chosenFactor={chosenFactor}
        resultN={resultN}
        resultD={resultD}
        factorError={factorError}
        onColClick={handleColClick}
      />

      {/* Context instruction */}
      <div className={`rounded-xl px-4 py-2.5 border text-center text-xs font-bold transition-colors ${
        isPick
          ? 'bg-brand-tint border-brand-soft text-brand'
          : isEnter
          ? 'bg-green-50 border-green-200 text-green-700'
          : 'bg-white border-line text-ink-soft'
      }`}>
        {isPick && 'Klik een kolomnummer boven de tabel om die tafel te gebruiken voor vereenvoudiging.'}
        {isEnter && chosenFactor !== null && resultN !== null && resultD !== null &&
          `Kolom ${chosenFactor} is groen. De rijen ${resultN} en ${resultD} (links) geven de vereenvoudigde breuk.`}
        {isDone && 'Klik "Volgende breuk" voor een nieuwe oefening.'}
      </div>
    </div>
  );
}
