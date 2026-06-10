import { useState, useCallback, FormEvent } from 'react';
import { RefreshCw, ChevronRight, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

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
    const k = 2 + Math.floor(Math.random() * 8);       // factor 2–9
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
    if (num % f === 0 && den % f === 0 && num / f <= 10 && den / f <= 10) {
      result.add(f);
    }
  }
  return result;
}

// ─── Fraction display ─────────────────────────────────────────────────────────

function FractionDisplay({ num, den, dim = false }: { num: number; den: number; dim?: boolean }) {
  return (
    <div className={`inline-flex flex-col items-center gap-0.5 transition-opacity ${dim ? 'opacity-40' : ''}`}>
      <span className="font-fredoka font-bold text-5xl text-ink leading-none">{num}</span>
      <div className="w-10 h-[3px] bg-ink rounded-full" />
      <span className="font-fredoka font-bold text-5xl text-ink leading-none">{den}</span>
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

function FractionTable({ phase, chosenFactor, resultN, resultD, factorError, onColClick }: FractionTableProps) {
  const hCol = phase !== 'pickFactor' ? chosenFactor : null;
  const isPickable = phase === 'pickFactor';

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
    <div className="overflow-x-auto rounded-2xl">
      <table className="border-collapse mx-auto shadow-sm rounded-2xl overflow-hidden">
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
      setFactorError(prev => new Set([...prev, col]));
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
    <div className="space-y-3">

      {/* Score bar */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Breuken vereenvoudigen</p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">{score.correct}/{score.total} goed</p>
        )}
      </div>

      {/* Instruction — shown above the card when entering the simplified fraction */}
      {isEnter && (
        <p className="text-center text-sm font-bold text-ink-soft uppercase tracking-wide">
          Schrijf de vereenvoudigde breuk
        </p>
      )}

      {/* ── Top card: fraction + interaction ── */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-4">

        {/* Fraction row: [Nieuw] [fraction | ÷k | input or result] [spacer] */}
        <form onSubmit={handleFractionSubmit}>
          <div className="flex items-center gap-4">
            {/* Nieuw button */}
            <button
              type="button"
              onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
              title="Nieuwe breuk"
              className="flex flex-col items-center gap-1 px-3 py-2.5 bg-white border border-line hover:bg-brand-tint rounded-xl text-ink-soft transition-colors flex-shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-wide">Nieuw</span>
            </button>

            {/* Fraction + division + input/result */}
            <div className="flex-1 flex items-center justify-center gap-4">
              <FractionDisplay num={question.num} den={question.den} dim={isDone} />

              {(isEnter || isDone) && chosenFactor !== null && resultN !== null && resultD !== null && (
                <>
                  {/* ÷k arrow */}
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-brand">÷ {chosenFactor}</span>
                    <ArrowRight className="w-5 h-5 text-brand" />
                    <span className="text-[10px] font-bold uppercase tracking-wide text-brand">÷ {chosenFactor}</span>
                  </div>

                  {/* Input fraction — inline, next to the division arrow */}
                  {isEnter && (
                    <div className="inline-flex flex-col items-center gap-1">
                      <input
                        type="number" min={1} max={10}
                        value={inputN} onChange={e => setInputN(e.target.value)}
                        autoFocus placeholder="?"
                        className="w-14 h-14 text-center font-fredoka font-bold text-3xl rounded-xl border-2 border-line focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-soft"
                      />
                      <div className="w-14 h-[3px] bg-ink rounded-full" />
                      <input
                        type="number" min={1} max={10}
                        value={inputD} onChange={e => setInputD(e.target.value)}
                        placeholder="?"
                        className="w-14 h-14 text-center font-fredoka font-bold text-3xl rounded-xl border-2 border-line focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-soft"
                      />
                    </div>
                  )}

                  {/* Result fraction — shown when done */}
                  {isDone && <FractionDisplay num={resultN} den={resultD} />}
                </>
              )}
            </div>

            {/* Right spacer */}
            <div className="w-[62px] flex-shrink-0" />
          </div>

          {/* Controleer button */}
          {isEnter && (
            <div className="flex justify-center mt-4">
              <button type="submit" disabled={!inputN || !inputD}
                className="px-8 py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-base rounded-xl transition-colors">
                Controleer
              </button>
            </div>
          )}
        </form>

        {/* Factor error message */}
        {factorError.size > 0 && isPick && (
          <p className="text-center text-sm font-semibold text-wrong-line">
            Tafel {[...factorError].join(', ')} {factorError.size === 1 ? 'is' : 'zijn'} geen gemeenschappelijke deler.
          </p>
        )}

        {/* Factor confirmed pill — simplified: just the table number */}
        {isEnter && chosenFactor !== null && (
          <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-green-50 border border-green-200 rounded-full w-fit mx-auto">
            <CheckCircle2 className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
            <span className="text-sm font-bold text-green-700">Tafel {chosenFactor}</span>
          </div>
        )}

        {/* Done feedback + next */}
        {isDone && resultN !== null && resultD !== null && (
          <div className="space-y-3">
            <div className={`rounded-xl px-4 py-3 border flex items-start gap-3 ${
              !fractionError ? 'bg-ok-bg border-ok-line' : 'bg-wrong-bg border-wrong-line'
            }`}>
              {!fractionError
                ? <CheckCircle2 className="w-5 h-5 text-ok-line flex-shrink-0 mt-0.5" />
                : <XCircle className="w-5 h-5 text-wrong-line flex-shrink-0 mt-0.5" />
              }
              <p className="text-sm font-semibold leading-relaxed">
                {!fractionError
                  ? <span className="text-ok-line">Correct! {question.num}/{question.den} = {resultN}/{resultD}.</span>
                  : <span className="text-wrong-line">Niet juist. {question.num}/{question.den} ÷ {chosenFactor} = {resultN}/{resultD}.</span>
                }
              </p>
            </div>
            <button onClick={nextQuestion}
              className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-xl transition-colors">
              Volgende breuk <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* ── Table ── */}
      <FractionTable
        phase={phase}
        chosenFactor={chosenFactor}
        resultN={resultN}
        resultD={resultD}
        factorError={factorError}
        onColClick={handleColClick}
      />

      {/* ── Instruction below table ── */}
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
        {isDone && 'Goed gedaan! Klik "Volgende breuk" of "Nieuw" voor een volgende oefening.'}
      </div>
    </div>
  );
}
