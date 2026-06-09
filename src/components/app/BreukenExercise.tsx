import { useState, useCallback, FormEvent } from 'react';
import { RefreshCw, ChevronRight, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

interface FractionQuestion {
  num: number;     // original numerator  (= simplN * factor)
  den: number;     // original denominator (= simplD * factor)
  factor: number;  // the intended GCD / simplification factor
  simplN: number;  // simplified numerator
  simplD: number;  // simplified denominator
}

function generateQuestion(): FractionQuestion {
  for (let attempt = 0; attempt < 100; attempt++) {
    const k = 2 + Math.floor(Math.random() * 8);       // factor 2–9
    let n = 1 + Math.floor(Math.random() * 9);          // simplified num 1–9
    let m = 2 + Math.floor(Math.random() * 9);          // simplified den 2–10
    if (n >= m) continue;                               // ensure proper fraction n < m
    if (gcd(n, m) !== 1) continue;                      // must be coprime → irreducible
    const num = n * k;
    const den = m * k;
    if (num > 100 || den > 100) continue;
    return { num, den, factor: k, simplN: n, simplD: m };
  }
  return { num: 2, den: 8, factor: 2, simplN: 1, simplD: 4 };
}

/** All factors > 1 that divide both num and den, where result rows stay ≤ 10 */
function validFactors(num: number, den: number): Set<number> {
  const result = new Set<number>();
  for (let f = 2; f <= 10; f++) {
    if (num % f === 0 && den % f === 0 && num / f <= 10 && den / f <= 10) {
      result.add(f);
    }
  }
  return result;
}

// ─── Table ────────────────────────────────────────────────────────────────────

type Phase = 'pickFactor' | 'enterFraction' | 'done';

interface FractionTableProps {
  phase: Phase;
  chosenFactor: number | null;
  resultN: number | null;   // simplified numerator after factor choice
  resultD: number | null;   // simplified denominator after factor choice
  onColClick?: (col: number) => void;
  factorError: Set<number>; // columns tried but wrong
}

const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function FractionTable({ phase, chosenFactor, resultN, resultD, onColClick, factorError }: FractionTableProps) {
  const hCol = phase !== 'pickFactor' ? chosenFactor : null;
  const isPickable = phase === 'pickFactor';

  function colHeaderBg(col: number): string {
    if (hCol === col) return '#16a34a'; // confirmed factor → green
    if (factorError.has(col)) return '#dc2626'; // previously tried wrong
    return '#946B29'; // brand/default
  }

  function colHeaderCursor(col: number): string {
    if (!isPickable) return 'cursor-default';
    return 'cursor-pointer hover:opacity-80 transition-opacity';
  }

  function rowHeaderBg(row: number): string {
    if (hCol !== null && (row === resultN || row === resultD)) return '#16a34a';
    return '#946B29';
  }

  function cellBg(row: number, col: number): string {
    const isDiag = row === col;
    if (hCol !== null && col === hCol) {
      if (row === resultN || row === resultD) return '#d6f0d6'; // key cells: num and den
      return isDiag ? '#c8e6c9' : '#e8f5e9';                   // column tint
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

  function cellFontWeight(row: number, col: number): string {
    if (hCol !== null && col === hCol && (row === resultN || row === resultD)) return 'font-bold';
    return 'font-semibold';
  }

  return (
    <div className="overflow-x-auto rounded-2xl">
      <table className="border-collapse mx-auto shadow-sm rounded-2xl overflow-hidden">
        <tbody>
          <tr>
            <td
              style={{ backgroundColor: '#946B29' }}
              className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm"
            >×</td>
            {COLS.map(j => (
              <td
                key={j}
                style={{ backgroundColor: colHeaderBg(j), transition: 'background-color 0.25s' }}
                className={`w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none ${colHeaderCursor(j)}`}
                onClick={() => isPickable && onColClick?.(j)}
                title={isPickable ? `Tafel van ${j}` : undefined}
              >{j}</td>
            ))}
          </tr>
          {ROWS.map(i => (
            <tr key={i}>
              <td
                style={{ backgroundColor: rowHeaderBg(i), transition: 'background-color 0.25s' }}
                className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm"
              >{i}</td>
              {COLS.map(j => (
                <td
                  key={j}
                  style={{
                    backgroundColor: cellBg(i, j),
                    color: cellTextColor(i, j),
                    transition: 'background-color 0.25s',
                  }}
                  className={`w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka text-sm leading-none ${cellFontWeight(i, j)}`}
                >
                  {i * j}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Fraction display ─────────────────────────────────────────────────────────

function FractionDisplay({ num, den, size = 'lg', strikethrough = false }: {
  num: number;
  den: number;
  size?: 'sm' | 'lg';
  strikethrough?: boolean;
}) {
  const textSize = size === 'lg' ? 'text-5xl' : 'text-3xl';
  const lineW = size === 'lg' ? 'w-12 h-[3px]' : 'w-8 h-[2px]';
  return (
    <div className={`inline-flex flex-col items-center gap-0.5 ${strikethrough ? 'opacity-50 line-through' : ''}`}>
      <span className={`font-fredoka font-bold ${textSize} text-ink leading-none`}>{num}</span>
      <div className={`${lineW} bg-ink rounded-full`} />
      <span className={`font-fredoka font-bold ${textSize} text-ink leading-none`}>{den}</span>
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
    setFractionError(false);
  }, []);

  function handleColClick(col: number) {
    if (phase !== 'pickFactor') return;
    if (valid.has(col)) {
      setChosenFactor(col);
      setPhase('enterFraction');
    } else {
      // Mark as wrong attempt
      setFactorError(prev => new Set([...prev, col]));
    }
  }

  function handleFractionSubmit(e: FormEvent) {
    e.preventDefault();
    if (resultN === null || resultD === null) return;
    const n = parseInt(inputN);
    const d = parseInt(inputD);
    const correct = n === resultN && d === resultD;
    setScore(s => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    setPhase('done');
    if (!correct) setFractionError(true);
  }

  const isDone = phase === 'done';
  const isEnter = phase === 'enterFraction';
  const isPick = phase === 'pickFactor';

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Breuken vereenvoudigen</p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">{score.correct}/{score.total} goed</p>
        )}
      </div>

      {/* Exercise card */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-5 space-y-5">

        {/* Fraction + instruction */}
        <div className="text-center space-y-3">
          <div className="flex items-center justify-center gap-6">
            <FractionDisplay num={question.num} den={question.den} strikethrough={isDone} />

            {(isEnter || isDone) && chosenFactor !== null && resultN !== null && resultD !== null && (
              <>
                <div className="flex flex-col items-center gap-1 text-ink-soft">
                  <span className="text-xs font-bold uppercase tracking-wide">÷ {chosenFactor}</span>
                  <ArrowRight className="w-6 h-6 text-brand" />
                  <span className="text-xs font-bold uppercase tracking-wide">÷ {chosenFactor}</span>
                </div>
                {isDone && (
                  <FractionDisplay num={resultN} den={resultD} />
                )}
              </>
            )}
          </div>

          {isPick && (
            <p className="text-sm font-semibold text-ink-soft">
              Klik op de tafel waarmee je deze breuk kunt vereenvoudigen.
            </p>
          )}
          {isEnter && chosenFactor !== null && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-xl">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span className="text-sm font-bold text-green-700">
                Tafel {chosenFactor}! Nu {question.num} ÷ {chosenFactor} = {resultN} en {question.den} ÷ {chosenFactor} = {resultD}.
              </span>
            </div>
          )}
          {factorError.size > 0 && isPick && (
            <p className="text-sm font-semibold text-wrong-line">
              {[...factorError].join(', ')} {factorError.size === 1 ? 'is' : 'zijn'} geen gemeenschappelijke deler.
            </p>
          )}
        </div>

        {/* Fraction input */}
        {isEnter && resultN !== null && resultD !== null && (
          <form onSubmit={handleFractionSubmit} className="space-y-3">
            <p className="text-xs font-bold text-ink-soft uppercase tracking-wide text-center">
              Schrijf de vereenvoudigde breuk
            </p>
            <div className="flex items-center justify-center gap-3">
              <div className="flex flex-col items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={inputN}
                  onChange={e => setInputN(e.target.value)}
                  autoFocus
                  placeholder="?"
                  className="w-16 h-16 text-center font-fredoka font-bold text-3xl rounded-xl border-2 border-line focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-soft"
                />
                <div className="w-16 h-[3px] bg-ink rounded-full" />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={inputD}
                  onChange={e => setInputD(e.target.value)}
                  placeholder="?"
                  className="w-16 h-16 text-center font-fredoka font-bold text-3xl rounded-xl border-2 border-line focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-soft"
                />
              </div>
            </div>
            <div className="flex justify-center">
              <button
                type="submit"
                disabled={!inputN || !inputD}
                className="px-8 py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-base rounded-xl transition-colors"
              >
                Controleer
              </button>
            </div>
          </form>
        )}

        {/* Done state feedback */}
        {isDone && resultN !== null && resultD !== null && (
          <div className={`rounded-xl px-4 py-3 border flex items-start gap-3 ${
            !fractionError ? 'bg-ok-bg border-ok-line' : 'bg-wrong-bg border-wrong-line'
          }`}>
            {!fractionError
              ? <CheckCircle2 className="w-5 h-5 text-ok-line flex-shrink-0 mt-0.5" />
              : <XCircle className="w-5 h-5 text-wrong-line flex-shrink-0 mt-0.5" />
            }
            <p className="text-sm font-semibold leading-relaxed">
              {!fractionError ? (
                <span className="text-ok-line">
                  Correct! {question.num}/{question.den} vereenvoudigd is {resultN}/{resultD}.
                </span>
              ) : (
                <span className="text-wrong-line">
                  Niet juist. {question.num}/{question.den} ÷ {chosenFactor} = {resultN}/{resultD}.
                </span>
              )}
            </p>
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-2 pt-1">
          {isDone && (
            <button
              onClick={nextQuestion}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-xl transition-colors"
            >
              Volgende breuk <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
            title="Opnieuw beginnen"
            className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            {isPick && <span>Nieuw</span>}
          </button>
        </div>
      </div>

      {/* Instruction above table */}
      {isPick && (
        <div className="bg-brand-tint border border-brand-soft rounded-xl px-4 py-2.5">
          <p className="text-xs font-bold text-brand text-center">
            Klik een kolomnummer om die tafel te gebruiken voor vereenvoudiging
          </p>
        </div>
      )}
      {isEnter && chosenFactor !== null && resultN !== null && resultD !== null && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-2.5">
          <p className="text-xs font-bold text-green-700 text-center">
            Kolom {chosenFactor} is groen. De rijen {resultN} en {resultD} (links) geven de vereenvoudigde breuk.
          </p>
        </div>
      )}

      {/* Table */}
      <FractionTable
        phase={phase}
        chosenFactor={chosenFactor}
        resultN={resultN}
        resultD={resultD}
        onColClick={handleColClick}
        factorError={factorError}
      />
    </div>
  );
}
