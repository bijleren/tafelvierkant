import { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, RefreshCw, Trophy, RotateCcw, ChevronLeft } from 'lucide-react';
import NumPad from './NumPad';

export type FractionType = 'stambreuk' | 'echt';

interface Question {
  table: number;      // d — denominator (rows of the rectangle)
  multiplier: number; // m — cols per row
  numerator: number;  // n — highlighted rows
  number: number;     // N = d × m (total squares)
  answer: number;     // n × m (highlighted squares = the answer)
  type: FractionType;
}

export interface Props {
  selectedTables: number[];
  fractionTypes: FractionType[];
  stopping?: boolean;
  onStopped?: () => void;
}

type Phase = 'asking' | 'answered' | 'summary';

const SESSION_LENGTH = 20;
const TABLE_PX = 462; // 11 cols × 42 px

// ─── Math helpers ──────────────────────────────────────────────────────────────

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function buildQuestion(tables: number[], types: FractionType[]): Question | null {
  const table = tables[Math.floor(Math.random() * tables.length)];
  const multiplier = Math.floor(Math.random() * 10) + 1;
  const number = table * multiplier;
  const available = types.filter(t => t === 'stambreuk' || (t === 'echt' && table > 2));
  if (available.length === 0) return null;
  const type = available[Math.floor(Math.random() * available.length)];
  let numerator: number;
  if (type === 'stambreuk') {
    numerator = 1;
  } else {
    const candidates = Array.from({ length: table - 2 }, (_, i) => i + 2).filter(n => gcd(n, table) === 1);
    numerator = (candidates.length > 0 ? candidates : [2])[Math.floor(Math.random() * (candidates.length || 1))];
  }
  return { table, multiplier, numerator, number, answer: numerator * multiplier, type };
}

function generateQuestion(tables: number[], types: FractionType[], prev: Question | null): Question | null {
  if (tables.length === 0) return null;
  for (let i = 0; i < 12; i++) {
    const q = buildQuestion(tables, types);
    if (q && (!prev || !(q.table === prev.table && q.multiplier === prev.multiplier && q.numerator === prev.numerator))) return q;
  }
  return buildQuestion(tables, types);
}

// ─── Fraction label ────────────────────────────────────────────────────────────

function Fraction({ n, d, size = 'lg' }: { n: number; d: number; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'text-3xl' : size === 'md' ? 'text-2xl' : 'text-lg';
  return (
    <div className="inline-flex flex-col items-center leading-none select-none" style={{ gap: 0 }}>
      <span className={`font-fredoka font-bold ${cls} text-ink`}>{n}</span>
      <div className={`w-full ${size === 'lg' ? 'h-[3px]' : 'h-[2px]'} bg-ink rounded-full my-0.5`} />
      <span className={`font-fredoka font-bold ${cls} text-ink`}>{d}</span>
    </div>
  );
}

// ─── Area visualization ────────────────────────────────────────────────────────

function AreaGrid({ question, answered, isCorrect }: { question: Question; answered: boolean; isCorrect: boolean }) {
  const { table: rows, multiplier: cols, numerator } = question;
  const maxDim = Math.max(rows, cols);
  const cellPx = maxDim <= 4 ? 34 : maxDim <= 6 ? 27 : maxDim <= 8 ? 21 : 17;
  const gap = maxDim <= 6 ? 3 : 2;

  return (
    <div className="flex flex-col items-center gap-2">
      {/* column label */}
      <span className="font-fredoka font-semibold text-sm text-ink-soft">
        {cols} per rij
      </span>
      <div className="flex items-start gap-2">
        {/* row label */}
        <div
          className="flex items-center justify-center"
          style={{ width: cellPx + 4, height: rows * (cellPx + gap) - gap }}
        >
          <span
            className="font-fredoka font-bold text-sm text-brand whitespace-nowrap"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {rows} rijen
          </span>
        </div>

        {/* grid */}
        <div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`,
              gridTemplateRows: `repeat(${rows}, ${cellPx}px)`,
              gap: `${gap}px`,
            }}
          >
            {Array.from({ length: rows }, (_, r) =>
              Array.from({ length: cols }, (_, c) => {
                const isHighlighted = r < numerator;
                let bg = isHighlighted ? '#946B29' : '#e8dfd0';
                if (answered && isHighlighted) bg = isCorrect ? '#22c55e' : '#ef4444';
                return (
                  <div
                    key={`${r}-${c}`}
                    style={{ width: cellPx, height: cellPx, background: bg, borderRadius: 3, transition: 'background 0.25s' }}
                  />
                );
              })
            )}
          </div>

          {/* bracket showing highlighted section */}
          <div className="flex items-start mt-1.5">
            <div
              style={{
                width: cols * (cellPx + gap) - gap,
                height: numerator * (cellPx + gap) - gap,
                position: 'absolute',
                marginTop: -(numerator * (cellPx + gap) - gap + 4),
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>

        {/* brace on right showing highlighted rows vs total */}
        <div className="flex flex-col justify-between ml-1" style={{ height: rows * (cellPx + gap) - gap }}>
          {/* top brace for highlighted rows */}
          <div
            className="flex items-center"
            style={{ height: numerator * (cellPx + gap) - gap }}
          >
            <div className="flex flex-col items-center h-full justify-center gap-0.5">
              <div className="w-3 border-t-2 border-r-2 border-brand rounded-tr-sm" style={{ height: '50%' }} />
              <div className="w-3 border-b-2 border-r-2 border-brand rounded-br-sm" style={{ height: '50%' }} />
            </div>
            <span className="font-fredoka font-bold text-sm text-brand ml-1 whitespace-nowrap">
              {numerator} {numerator === 1 ? 'rij' : 'rijen'} = ?
            </span>
          </div>
        </div>
      </div>

      {/* fraction label below */}
      <div className="flex items-center gap-2 mt-1">
        <Fraction n={numerator} d={rows} />
        <span className="font-fredoka font-semibold text-lg text-ink-soft">van</span>
        <span className="font-fredoka font-bold text-3xl text-ink">{question.number}</span>
        <span className="font-fredoka font-semibold text-lg text-ink-soft">=</span>
        <span className="font-fredoka font-bold text-3xl text-brand">?</span>
      </div>
    </div>
  );
}

// ─── Interactive tablesquare ───────────────────────────────────────────────────

function TableSquare({
  question, answered, userAnswer,
}: {
  question: Question;
  answered: boolean;
  userAnswer: number | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      const scale = Math.min(1, entry.contentRect.width / TABLE_PX);
      el.style.setProperty('--sq-scale', String(scale));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const CELL = 42;
  const hdr = '#8B6914';
  const hdrHighlight = '#f59e0b';

  function cellBg(r: number, c: number) {
    if (!answered) return r === c ? '#f3e9d6' : '#ffffff';
    const isAnswer = r === question.numerator && c === question.multiplier;
    const isWrongAnswer = userAnswer !== null && userAnswer === r * c && r * c !== question.answer;
    if (isAnswer) return '#bbf7d0';
    if (isWrongAnswer) return '#fecaca';
    return r === c ? '#f3e9d6' : '#ffffff';
  }

  function cellBorder(r: number, c: number) {
    if (!answered) return '1px solid #e0d4bb';
    const isAnswer = r === question.numerator && c === question.multiplier;
    if (isAnswer) return '2px solid #22c55e';
    return '1px solid #e0d4bb';
  }

  return (
    <div
      ref={containerRef}
      className="w-full flex justify-center"
      style={{ '--sq-scale': '1' } as React.CSSProperties}
    >
      <div style={{ zoom: 'var(--sq-scale)' as unknown as number }}>
        <table className="border-collapse rounded-2xl overflow-hidden shadow-sm bg-white" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td style={{ width: CELL, height: CELL, backgroundColor: hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">×</td>
              {[1,2,3,4,5,6,7,8,9,10].map(j => (
                <td key={j} style={{ width: CELL, height: CELL, backgroundColor: j === question.multiplier ? hdrHighlight : hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">{j}</td>
              ))}
            </tr>
            {[1,2,3,4,5,6,7,8,9,10].map(i => (
              <tr key={i}>
                <td style={{ width: CELL, height: CELL, backgroundColor: i === question.table ? hdrHighlight : hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">{i}</td>
                {[1,2,3,4,5,6,7,8,9,10].map(j => (
                  <td
                    key={j}
                    style={{ width: CELL, height: CELL, backgroundColor: cellBg(i, j), border: cellBorder(i, j), transition: 'background-color 0.15s' }}
                    className="text-center font-fredoka font-bold text-[17px] text-ink select-none"
                  >
                    {i * j}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!answered && (
          <p className="text-[11px] font-semibold text-ink-soft mt-1.5 text-center">
            Rij {question.table} (geel) × {question.multiplier} kolommen — zoek <span className="font-bold text-ink">{question.numerator}</span> × {question.multiplier}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Summary overlay ───────────────────────────────────────────────────────────

function SummaryOverlay({ correct, total, elapsedMs, onRetry, onBack }: {
  correct: number; total: number; elapsedMs: number; onRetry: () => void; onBack: () => void;
}) {
  const pct = total === 0 ? 0 : Math.round((correct / total) * 100);
  const secs = Math.round(elapsedMs / 1000);
  const mins = Math.floor(secs / 60);
  const timeStr = mins > 0 ? `${mins}m ${secs % 60}s` : `${secs}s`;
  const label = pct >= 90 ? 'Uitstekend!' : pct >= 70 ? 'Goed gedaan!' : pct >= 50 ? 'Bijna!' : 'Blijf oefenen!';
  const labelColor = pct >= 90 ? 'text-correct-line' : pct >= 70 ? 'text-brand' : pct >= 50 ? 'text-amber-500' : 'text-ink-soft';
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden animate-slide-up">
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white border border-brand-soft flex items-center justify-center shadow-sm mx-auto mb-3">
            <Trophy className="w-7 h-7 text-brand" />
          </div>
          <h2 className="font-fredoka font-bold text-2xl text-ink">Samenvatting</h2>
          <p className={`font-fredoka font-semibold text-lg mt-0.5 ${labelColor}`}>{label}</p>
        </div>
        <div className="px-6 py-5 grid grid-cols-3 gap-3 border-b border-line">
          {[['Goed', correct], ['Totaal', total], ['Score', `${pct}%`]].map(([l, v]) => (
            <div key={l as string} className="flex flex-col items-center gap-1">
              <span className="font-fredoka font-bold text-3xl text-ink">{v}</span>
              <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{l}</span>
            </div>
          ))}
        </div>
        <div className="px-6 py-3 border-b border-line text-center">
          <span className="text-sm font-semibold text-ink-soft">Tijd: </span>
          <span className="text-sm font-bold text-ink">{timeStr}</span>
          {total > 0 && (
            <><span className="text-ink-soft mx-2">·</span>
            <span className="text-sm font-semibold text-ink-soft">Per vraag: </span>
            <span className="text-sm font-bold text-ink">{(secs / total).toFixed(1)}s</span></>
          )}
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <button onClick={onRetry} className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm">
            <RotateCcw className="w-4 h-4" /> Opnieuw
          </button>
          <button onClick={onBack} className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors">
            <ChevronLeft className="w-4 h-4" /> Terug naar instellingen
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function BreukOppervlakteExercise({ selectedTables, fractionTypes, stopping, onStopped }: Props) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('asking');
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [startMs] = useState(() => Date.now());
  const [endMs, setEndMs] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const autoRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qRef = useRef<Question | null>(null);
  const totalRef = useRef(0);

  const showSummary = useCallback(() => {
    if (autoRef.current) clearTimeout(autoRef.current);
    setEndMs(Date.now());
    setPhase('summary');
  }, []);

  useEffect(() => {
    if (stopping && phase !== 'summary') showSummary();
  }, [stopping, phase, showSummary]);

  const next = useCallback(() => {
    if (autoRef.current) clearTimeout(autoRef.current);
    const q = generateQuestion(selectedTables, fractionTypes, qRef.current);
    qRef.current = q;
    setQuestion(q);
    setInput('');
    setPhase('asking');
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [selectedTables, fractionTypes]);

  useEffect(() => { next(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = useCallback(() => {
    const q = qRef.current;
    if (!q || phase !== 'asking' || input === '') return;
    const isCorrect = parseInt(input, 10) === q.answer;
    const newTotal = totalRef.current + 1;
    totalRef.current = newTotal;
    setCorrect(c => c + (isCorrect ? 1 : 0));
    setTotal(newTotal);
    setPhase('answered');
    if (newTotal >= SESSION_LENGTH) {
      autoRef.current = setTimeout(() => showSummary(), isCorrect ? 800 : 0);
    } else if (isCorrect) {
      autoRef.current = setTimeout(() => next(), 1400);
    }
  }, [phase, input, next, showSummary]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase === 'answered' && (e.key === 'Enter' || e.code === 'NumpadEnter' || e.key === ' ')) {
        e.preventDefault(); next();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, next]);

  function handleRetry() {
    setCorrect(0); setTotal(0); totalRef.current = 0; setEndMs(null); setPhase('asking'); next();
  }

  if (phase === 'summary') {
    return (
      <SummaryOverlay
        correct={correct} total={total}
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

  const answered = phase === 'answered';
  const parsedInput = input !== '' ? parseInt(input, 10) : null;
  const isCorrect = answered && parsedInput === question.answer;
  const isWrong = answered && !isCorrect;

  return (
    <div className="space-y-3">

      {/* Score bar */}
      <div className="bg-white border border-line rounded-2xl px-4 py-2.5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-ink-soft uppercase tracking-wide">Score</span>
          <span className="font-fredoka font-bold text-base text-ink">
            {correct} <span className="text-ink-soft font-semibold text-sm">/ {total}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-ink-soft">{total}/{SESSION_LENGTH}</span>
          <button
            onClick={handleRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-brand-tint border border-line text-ink-soft hover:text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Nieuw
          </button>
        </div>
      </div>

      {/* Question card */}
      <div className={`bg-white border-2 rounded-2xl p-5 shadow-sm transition-colors ${
        !answered ? 'border-line' : isCorrect ? 'border-correct-line bg-correct-bg' : 'border-wrong-line bg-wrong-bg'
      }`}>

        {/* Area visualization */}
        <div className="flex justify-center mb-4">
          <AreaGrid question={question} answered={answered} isCorrect={isCorrect} />
        </div>

        {/* Answer row */}
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <Fraction n={question.numerator} d={question.table} />
          <span className="font-fredoka font-semibold text-xl text-ink-soft">van</span>
          <span className="font-fredoka font-bold text-3xl text-ink">{question.number}</span>
          <span className="font-fredoka font-semibold text-xl text-ink-soft">=</span>

          {!answered ? (
            <div
              className="min-w-[64px] h-12 px-3 bg-brand-tint border-2 border-brand-soft rounded-xl flex items-center justify-center cursor-text"
              onClick={() => inputRef.current?.focus()}
            >
              <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                value={input}
                onKeyDown={e => {
                  const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
                  if (m) { e.preventDefault(); setInput(p => p.length < 4 ? p + m[1] : p); return; }
                  if (e.code === 'Backspace') { e.preventDefault(); setInput(p => p.slice(0, -1)); return; }
                  if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
                  e.preventDefault();
                }}
                onChange={e => setInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="bg-transparent outline-none text-center font-fredoka font-bold text-2xl text-ink w-full caret-brand"
                autoFocus
              />
            </div>
          ) : isCorrect ? (
            <span className="font-fredoka font-bold text-4xl text-correct-line">{question.answer}</span>
          ) : (
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-fredoka font-bold text-2xl text-wrong-line line-through opacity-60">{input}</span>
              <span className="font-fredoka font-bold text-2xl text-correct-line">{question.answer}</span>
            </div>
          )}
        </div>

        {/* Feedback */}
        {answered && (
          <div className="flex flex-col items-center gap-1 mt-3">
            {isCorrect
              ? <CheckCircle className="w-6 h-6 text-correct-line" />
              : <XCircle className="w-6 h-6 text-wrong-line" />
            }
            <p className="text-xs font-semibold text-ink-soft">
              {question.number} : {question.table} × {question.numerator} = {question.answer}
            </p>
            {isCorrect && <p className="text-xs font-semibold text-correct-line">Automatisch verder…</p>}
          </div>
        )}
      </div>

      {/* NumPad + submit */}
      {!answered && (
        <div className="space-y-2">
          <NumPad value={input} onChange={setInput} maxLength={4} />
          <button
            onClick={submit}
            disabled={input === ''}
            className="w-full py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-bold text-base rounded-xl transition-colors"
          >
            Controleer
          </button>
        </div>
      )}

      {answered && isWrong && (
        <button
          onClick={next}
          className="w-full py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors"
        >
          Volgende →
        </button>
      )}

      {/* Tablesquare */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
        <TableSquare question={question} answered={answered} userAnswer={parsedInput} />
      </div>
    </div>
  );
}
