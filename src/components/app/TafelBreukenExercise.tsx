import { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, RefreshCw, Trophy, RotateCcw, ChevronLeft } from 'lucide-react';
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

export interface Props {
  selectedTables: number[];
  fractionTypes: FractionType[];
  stopping?: boolean;
  onStopped?: () => void;
}

type Phase = 'asking' | 'answered' | 'summary';

const SESSION_LENGTH = 30;

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function isSameQuestion(a: Question, b: Question) {
  return a.table === b.table && a.multiplier === b.multiplier && a.numerator === b.numerator;
}

function buildQuestion(tables: number[], types: FractionType[]): Question | null {
  const table = tables[Math.floor(Math.random() * tables.length)];
  const multiplier = Math.floor(Math.random() * 10) + 1;
  const number = table * multiplier;

  const available = types.filter(t =>
    t === 'stambreuk' || (t === 'echt' && table > 2)
  );
  if (available.length === 0) return null;

  const type = available[Math.floor(Math.random() * available.length)];
  let numerator: number;
  if (type === 'stambreuk') {
    numerator = 1;
  } else {
    const candidates = Array.from({ length: table - 2 }, (_, i) => i + 2)
      .filter(n => gcd(n, table) === 1);
    const pool = candidates.length > 0 ? candidates : [2];
    numerator = pool[Math.floor(Math.random() * pool.length)];
  }

  return { table, multiplier, numerator, number, answer: numerator * multiplier, type };
}

function generateQuestion(
  tables: number[],
  types: FractionType[],
  previous: Question | null,
): Question | null {
  if (tables.length === 0) return null;
  for (let i = 0; i < 12; i++) {
    const q = buildQuestion(tables, types);
    if (q && (!previous || !isSameQuestion(q, previous))) return q;
  }
  // Pool too small to avoid repeat — return anything valid
  return buildQuestion(tables, types);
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

// ─── Summary overlay ──────────────────────────────────────────────────────────

function SummaryOverlay({
  correct,
  total,
  elapsedMs,
  onRetry,
  onBack,
}: {
  correct: number;
  total: number;
  elapsedMs: number;
  onRetry: () => void;
  onBack: () => void;
}) {
  const pct = total === 0 ? 0 : Math.round((correct / total) * 100);
  const secs = Math.round(elapsedMs / 1000);
  const mins = Math.floor(secs / 60);
  const timeStr = mins > 0 ? `${mins}m ${secs % 60}s` : `${secs}s`;

  let label: string;
  let labelColor: string;
  if (pct >= 90) { label = 'Uitstekend!'; labelColor = 'text-correct-line'; }
  else if (pct >= 70) { label = 'Goed gedaan!'; labelColor = 'text-brand'; }
  else if (pct >= 50) { label = 'Bijna!'; labelColor = 'text-amber-500'; }
  else { label = 'Blijf oefenen!'; labelColor = 'text-ink-soft'; }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden">
        {/* Header */}
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white border border-brand-soft flex items-center justify-center shadow-sm mx-auto mb-3">
            <Trophy className="w-7 h-7 text-brand" />
          </div>
          <h2 className="font-fredoka font-bold text-2xl text-ink">Samenvatting</h2>
          <p className={`font-fredoka font-semibold text-lg mt-0.5 ${labelColor}`}>{label}</p>
        </div>

        {/* Stats */}
        <div className="px-6 py-5 grid grid-cols-3 gap-3 border-b border-line">
          <div className="flex flex-col items-center gap-1">
            <span className="font-fredoka font-bold text-3xl text-ink">{correct}</span>
            <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">Goed</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="font-fredoka font-bold text-3xl text-ink">{total}</span>
            <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">Totaal</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="font-fredoka font-bold text-3xl text-ink">{pct}%</span>
            <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">Score</span>
          </div>
        </div>

        <div className="px-6 py-3 border-b border-line text-center">
          <span className="text-sm font-semibold text-ink-soft">Tijd: </span>
          <span className="text-sm font-bold text-ink">{timeStr}</span>
          {total > 0 && (
            <>
              <span className="text-ink-soft mx-2">·</span>
              <span className="text-sm font-semibold text-ink-soft">Per vraag: </span>
              <span className="text-sm font-bold text-ink">
                {(secs / total).toFixed(1)}s
              </span>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 py-5 space-y-2.5">
          <button
            onClick={onRetry}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Opnieuw
          </button>
          <button
            onClick={onBack}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Terug naar instellingen
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TafelBreukenExercise({ selectedTables, fractionTypes, stopping, onStopped }: Props) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('asking');
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [startMs] = useState(() => Date.now());
  const [endMs, setEndMs] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const questionRef = useRef<Question | null>(null);

  const showSummary = useCallback(() => {
    if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    setEndMs(Date.now());
    setPhase('summary');
  }, []);

  // Trigger summary when parent signals stop
  useEffect(() => {
    if (stopping && phase !== 'summary') showSummary();
  }, [stopping, phase, showSummary]);

  const next = useCallback(() => {
    if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    const q = generateQuestion(selectedTables, fractionTypes, questionRef.current);
    questionRef.current = q;
    setQuestion(q);
    setInput('');
    setPhase('asking');
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [selectedTables, fractionTypes]);

  // Init
  useEffect(() => {
    next();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = useCallback((currentTotal: number) => {
    if (!questionRef.current || input === '') return;
    const q = questionRef.current;
    const isCorrect = parseInt(input, 10) === q.answer;
    const newTotal = currentTotal + 1;
    setCorrect(c => c + (isCorrect ? 1 : 0));
    setTotal(newTotal);
    setPhase('answered');

    if (newTotal >= SESSION_LENGTH) {
      autoAdvanceRef.current = setTimeout(() => showSummary(), isCorrect ? 600 : 0);
    } else if (isCorrect) {
      autoAdvanceRef.current = setTimeout(() => next(), 1200);
    }
  }, [input, next, showSummary]);

  // Keyboard: Enter/Space after answer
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

  function handleRetry() {
    setCorrect(0);
    setTotal(0);
    setEndMs(null);
    setPhase('asking');
    next();
  }

  // ── Summary phase ──────────────────────────────────────────────────────────

  if (phase === 'summary') {
    return (
      <SummaryOverlay
        correct={correct}
        total={total}
        elapsedMs={(endMs ?? Date.now()) - startMs}
        onRetry={handleRetry}
        onBack={() => onStopped?.()}
      />
    );
  }

  if (!question) {
    return (
      <div className="bg-white border border-line rounded-2xl p-8 text-center text-ink-soft font-semibold">
        Geen geldige combinatie. Selecteer andere tafels of breuktypen.
      </div>
    );
  }

  const isCorrect = phase === 'answered' && parseInt(input, 10) === question.answer;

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
        <div className="flex items-center gap-2">
          {/* Progress toward session length */}
          <span className="text-xs font-semibold text-ink-soft">{total}/{SESSION_LENGTH}</span>
          <button
            onClick={handleRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-brand-tint border border-line text-ink-soft hover:text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Nieuw
          </button>
        </div>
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

        {/* Hint after answering */}
        {phase === 'answered' && (
          <p className="text-center text-sm font-semibold text-ink-soft mb-4">
            {question.number} : {question.table} × {question.numerator}
            {' '}= {question.table === question.number / question.multiplier
              ? `${question.multiplier} × ${question.numerator}`
              : question.answer
            } = {question.answer}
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

        {/* Input */}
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
                  const codeMatch = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
                  if (codeMatch) {
                    e.preventDefault();
                    setInput(prev => prev.length < 4 ? prev + codeMatch[1] : prev);
                    return;
                  }
                  if (e.code === 'Backspace') { e.preventDefault(); setInput(prev => prev.slice(0, -1)); return; }
                  if (e.key === 'Enter') { e.preventDefault(); submit(total); return; }
                  e.preventDefault();
                }}
                onChange={e => setInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="bg-transparent outline-none text-center font-fredoka font-bold text-3xl text-ink w-full caret-brand"
                autoFocus
              />
            </div>
          </div>
        )}

        {/* NumPad */}
        {phase === 'asking' && (
          <div className="space-y-2">
            <NumPad value={input} onChange={setInput} maxLength={4} />
            <button
              onClick={() => submit(total)}
              disabled={input === ''}
              className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-bold text-lg rounded-xl transition-colors"
            >
              Controleer
            </button>
          </div>
        )}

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

      {/* Strategy tip */}
      <div className="bg-white border border-line rounded-2xl px-5 py-3 shadow-sm">
        <p className="text-xs font-semibold text-ink-soft">
          <span className="text-ink font-bold">Tip: </span>
          {question.number} : {question.table} × {question.numerator}
          {' — '}
          {question.number} delen door {question.table}
          {question.numerator > 1
            ? ` en er ${question.numerator} nemen.`
            : '.'
          }
        </p>
      </div>
    </div>
  );
}
