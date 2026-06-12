import { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import NumPad from './NumPad';

export type FractionType = 'stambreuk' | 'echt';

interface Question {
  table: number;
  multiplier: number;
  numerator: number;
  number: number;
  answer: number;
  type: FractionType;
}

interface Props {
  selectedTables: number[];
  fractionTypes: FractionType[];
}

type Phase = 'asking' | 'answered';

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function generateQuestion(tables: number[], types: FractionType[]): Question | null {
  if (tables.length === 0) return null;

  const table = tables[Math.floor(Math.random() * tables.length)];
  const multiplier = Math.floor(Math.random() * 10) + 1;
  const number = table * multiplier;

  // Which fraction types are valid for this table?
  const available = types.filter(t => {
    if (t === 'stambreuk') return true;
    // Echte breuk needs numerator in [2, table-1], and gcd(num, table) = 1 for variety
    // Actually any numerator in [2, table-1] gives a whole answer; we just need table > 2
    return t === 'echt' && table > 2;
  });

  if (available.length === 0) return null;

  const type = available[Math.floor(Math.random() * available.length)];

  let numerator: number;
  if (type === 'stambreuk') {
    numerator = 1;
  } else {
    // Prefer coprime numerators (so the fraction is in lowest terms) for clarity
    const candidates = Array.from({ length: table - 2 }, (_, i) => i + 2)
      .filter(n => gcd(n, table) === 1);
    const pool = candidates.length > 0 ? candidates : [2];
    numerator = pool[Math.floor(Math.random() * pool.length)];
  }

  return {
    table,
    multiplier,
    numerator,
    number,
    answer: numerator * multiplier,
    type,
  };
}

// ─── Fraction display ──────────────────────────────────────────────────────────

function Fraction({ numerator, denominator }: { numerator: number; denominator: number }) {
  return (
    <div className="inline-flex flex-col items-center leading-none select-none" style={{ gap: 0 }}>
      <span className="font-fredoka font-bold text-3xl text-ink">{numerator}</span>
      <div className="w-full h-[3px] bg-ink rounded-full my-1" />
      <span className="font-fredoka font-bold text-3xl text-ink">{denominator}</span>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TafelBreukenExercise({ selectedTables, fractionTypes }: Props) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('asking');
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const next = useCallback(() => {
    if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    setQuestion(generateQuestion(selectedTables, fractionTypes));
    setInput('');
    setPhase('asking');
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [selectedTables, fractionTypes]);

  // Init on mount and when config changes
  useEffect(() => {
    next();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = useCallback(() => {
    if (!question || phase !== 'asking' || input === '') return;
    const isCorrect = parseInt(input, 10) === question.answer;
    setCorrect(c => c + (isCorrect ? 1 : 0));
    setTotal(t => t + 1);
    setPhase('answered');

    if (isCorrect) {
      autoAdvanceRef.current = setTimeout(() => next(), 1200);
    }
  }, [question, phase, input, next]);

  // Keyboard: Enter to submit, digits
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase === 'answered' && (e.key === 'Enter' || e.code === 'NumpadEnter' || e.key === ' ')) {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, next]);

  if (!question) {
    return (
      <div className="bg-white border border-line rounded-2xl p-8 text-center text-ink-soft font-semibold">
        Geen geldige combinatie. Selecteer andere tafels of breuktypen.
      </div>
    );
  }

  const isCorrect = phase === 'answered' && parseInt(input, 10) === question.answer;
  const isWrong = phase === 'answered' && !isCorrect;

  return (
    <div className="space-y-3">

      {/* Score bar */}
      <div className="bg-white border border-line rounded-2xl px-5 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-ink-soft uppercase tracking-wide">Score</span>
          <span className="font-fredoka font-bold text-lg text-ink">
            {correct} <span className="text-ink-soft font-semibold text-sm">/ {total}</span>
          </span>
        </div>
        <button
          onClick={() => { setCorrect(0); setTotal(0); next(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-brand-tint border border-line text-ink-soft hover:text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Nieuw
        </button>
      </div>

      {/* Question card */}
      <div className={`bg-white border-2 rounded-2xl p-6 shadow-sm transition-colors ${
        phase === 'asking' ? 'border-line'
          : isCorrect ? 'border-correct-line bg-correct-bg'
          : 'border-wrong-line bg-wrong-bg'
      }`}>

        {/* The equation */}
        <div className="flex items-center justify-center gap-4 flex-wrap mb-6">
          <Fraction numerator={question.numerator} denominator={question.table} />
          <span className="font-fredoka font-semibold text-2xl text-ink-soft">van</span>
          <span className="font-fredoka font-bold text-4xl text-ink">{question.number}</span>
          <span className="font-fredoka font-semibold text-2xl text-ink-soft">=</span>

          {phase === 'asking' ? (
            <span className="font-fredoka font-bold text-4xl text-brand">?</span>
          ) : isCorrect ? (
            <span className="font-fredoka font-bold text-4xl text-correct-line">{question.answer}</span>
          ) : (
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-fredoka font-bold text-3xl text-wrong-line line-through opacity-60">{input}</span>
              <span className="font-fredoka font-bold text-3xl text-correct-line">{question.answer}</span>
            </div>
          )}
        </div>

        {/* Hint: show the table fact */}
        {phase === 'answered' && (
          <p className="text-center text-sm font-semibold text-ink-soft mb-4">
            {question.table} × {question.multiplier} = {question.number}
            {question.numerator > 1 && (
              <> &nbsp;→&nbsp; {question.numerator} × {question.multiplier} = {question.answer}</>
            )}
          </p>
        )}

        {/* Feedback icon */}
        {phase === 'answered' && (
          <div className="flex justify-center mb-4">
            {isCorrect
              ? <CheckCircle className="w-8 h-8 text-correct-line" />
              : <XCircle className="w-8 h-8 text-wrong-line" />
            }
          </div>
        )}

        {/* Input — hidden text input for keyboard on desktop */}
        {phase === 'asking' && (
          <div className="flex justify-center mb-4">
            <div
              className="min-w-[80px] h-14 px-4 bg-brand-tint border-2 border-brand-soft rounded-2xl flex items-center justify-center cursor-text"
              onClick={() => inputRef.current?.focus()}
            >
              <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                value={input}
                onKeyDown={e => {
                  // Use e.code so AZERTY (&=1, é=2, "=3, '=4, etc.) works alongside QWERTY
                  const codeMatch = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
                  if (codeMatch) {
                    e.preventDefault();
                    setInput(prev => prev.length < 4 ? prev + codeMatch[1] : prev);
                    return;
                  }
                  if (e.code === 'Backspace') { e.preventDefault(); setInput(prev => prev.slice(0, -1)); return; }
                  if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
                  e.preventDefault();
                }}
                onChange={e => {
                  // Fallback for mobile soft-keyboard (onKeyDown may not fire)
                  setInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                }}
                className="bg-transparent outline-none text-center font-fredoka font-bold text-3xl text-ink w-full caret-brand"
                autoFocus
              />
            </div>
          </div>
        )}

        {/* NumPad */}
        {phase === 'asking' && (
          <div className="space-y-2">
            <NumPad
              value={input}
              onChange={setInput}
              maxLength={4}
            />
            <button
              onClick={submit}
              disabled={input === ''}
              className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-bold text-lg rounded-xl transition-colors"
            >
              Controleer
            </button>
          </div>
        )}

        {/* Next button after wrong answer */}
        {phase === 'answered' && !isCorrect && (
          <button
            onClick={next}
            className="w-full py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-lg rounded-xl transition-colors"
          >
            Volgende →
          </button>
        )}

        {phase === 'answered' && isCorrect && (
          <p className="text-center text-sm font-semibold text-correct-line">
            Automatisch verder…
          </p>
        )}
      </div>

      {/* Strategy hint */}
      <div className="bg-white border border-line rounded-2xl px-5 py-3 shadow-sm">
        <p className="text-xs font-semibold text-ink-soft">
          <span className="text-ink font-bold">Tip: </span>
          {question.numerator === 1
            ? <>Deel {question.number} door {question.table}.</>
            : <>Deel {question.number} door {question.table}, dan maal {question.numerator}.</>
          }
        </p>
      </div>
    </div>
  );
}
