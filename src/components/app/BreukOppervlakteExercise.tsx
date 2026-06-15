import { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, RefreshCw, Trophy, RotateCcw, ChevronLeft, Lightbulb } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';

export type FractionType = 'stambreuk' | 'echt';

interface Question {
  table: number;      // d — denominator (rows)
  multiplier: number; // m — cols per row
  numerator: number;  // n — highlighted rows
  number: number;     // N = d × m
  answer: number;     // n × m
  type: FractionType;
}

export interface Props {
  selectedTables: number[];
  fractionTypes: FractionType[];
  stopping?: boolean;
  onStopped?: () => void;
  hintActive?: boolean;
}

type Phase = 'asking' | 'answered' | 'summary';

const SESSION_LENGTH = 20;
const TABLE_PX = 462; // 11 cols × 42px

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

function Fraction({ n, d }: { n: number; d: number }) {
  return (
    <div className="inline-flex flex-col items-center leading-none select-none" style={{ gap: 0 }}>
      <span className="font-fredoka font-bold text-3xl text-ink">{n}</span>
      <div className="w-full h-[3px] bg-ink rounded-full my-0.5" />
      <span className="font-fredoka font-bold text-3xl text-ink">{d}</span>
    </div>
  );
}

// ─── Area grid ─────────────────────────────────────────────────────────────────

function AreaGrid({
  question, answered, isCorrect, showHint, onCellClick, t,
}: {
  question: Question;
  answered: boolean;
  isCorrect: boolean;
  showHint: boolean;
  onCellClick?: (row: number, col: number) => void;
  t: (k: string) => string;
}) {
  const { table: rows, multiplier: cols, numerator } = question;
  const dim = Math.max(rows, cols);
  const cellPx = dim <= 4 ? 42 : dim <= 5 ? 36 : dim <= 6 ? 30 : dim <= 7 ? 26 : dim <= 8 ? 22 : dim <= 9 ? 19 : 17;
  const gap = cellPx >= 30 ? 3 : 2;

  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);
  const hoverCount = hover ? (hover.r + 1) * (hover.c + 1) : null;

  function cellBg(r: number, c: number): string {
    if (answered) {
      if (r < numerator) return isCorrect ? '#22c55e' : '#ef4444';
      return '#e8dfd0';
    }
    if (hover && r <= hover.r && c <= hover.c) {
      return (showHint && r < numerator) ? '#d97706' : '#fbbf24';
    }
    if (showHint && r < numerator) return '#946B29';
    return '#e8dfd0';
  }

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      {!answered && (
        <span className="font-fredoka font-semibold text-sm text-ink leading-tight text-center">
          {t('exercise.breukOppervlakteClickCorrect')}
        </span>
      )}

      <span className="font-fredoka font-semibold text-xs text-ink-soft leading-tight">
        {cols} {t('exercise.breukOppervlaktePerRow')}
      </span>

      <div className="flex items-start gap-1.5">
        <div className="flex items-center justify-center" style={{ width: 20, height: rows * (cellPx + gap) - gap }}>
          <span className="font-fredoka font-bold text-sm text-brand whitespace-nowrap" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
            {rows} {t('exercise.breukOppervlakteRowPl')}
          </span>
        </div>

        <div
          style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`, gridTemplateRows: `repeat(${rows}, ${cellPx}px)`, gap: `${gap}px` }}
          onMouseLeave={() => !answered && setHover(null)}
        >
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => (
              <div
                key={`${r}-${c}`}
                onMouseEnter={() => !answered && setHover({ r, c })}
                onClick={() => !answered && onCellClick?.(r, c)}
                style={{ width: cellPx, height: cellPx, background: cellBg(r, c), borderRadius: 3, cursor: !answered ? 'pointer' : 'default', transition: 'background 0.07s', boxSizing: 'border-box' }}
              />
            ))
          )}
        </div>

        {/* right braces — only when hint active */}
        {showHint && (
          <div className="flex flex-col ml-1" style={{ height: rows * (cellPx + gap) - gap }}>
            <div className="flex items-center gap-1" style={{ height: numerator * (cellPx + gap) - gap }}>
              <div className="flex flex-col h-full" style={{ width: 10 }}>
                <div className="flex-1 border-t-2 border-r-2 border-brand rounded-tr-sm" />
                <div className="flex-1 border-b-2 border-r-2 border-brand rounded-br-sm" />
              </div>
              <div className="flex flex-col justify-center h-full gap-0.5">
                <span className="font-fredoka font-bold text-xs text-brand whitespace-nowrap leading-none">
                  {numerator} {numerator === 1 ? t('exercise.breukOppervlakteRowSg') : t('exercise.breukOppervlakteRowPl')}
                </span>
                <span className="font-fredoka font-semibold text-xs text-brand whitespace-nowrap leading-none">
                  = {question.answer}
                </span>
              </div>
            </div>
            {rows > numerator && (
              <div className="flex items-center gap-1" style={{ height: (rows - numerator) * (cellPx + gap) }}>
                <div className="flex flex-col h-full" style={{ width: 10 }}>
                  <div className="flex-1 border-t-2 border-r-2 border-[#c8b89a] rounded-tr-sm" />
                  <div className="flex-1 border-b-2 border-r-2 border-[#c8b89a] rounded-br-sm" />
                </div>
                <span className="font-fredoka font-semibold text-xs text-ink-soft whitespace-nowrap leading-tight">
                  {rows - numerator} {(rows - numerator) === 1 ? t('exercise.breukOppervlakteRowSg') : t('exercise.breukOppervlakteRowPl')}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* live hover count */}
      {!answered && hoverCount !== null && (
        <div className="px-3 py-1 bg-amber-50 border border-amber-200 rounded-lg">
          <span className="font-fredoka font-bold text-sm text-amber-800">
            {hover!.r + 1} × {hover!.c + 1} = {hoverCount}
          </span>
        </div>
      )}

      {/* hint text */}
      {showHint && !answered && (
        <div className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-center">
          <p className="font-fredoka font-semibold text-xs text-amber-800">
            1 {t('exercise.breukOppervlakteRowSg')} = {cols} {t('exercise.hoeveelVakjesTitle').toLowerCase()}{numerator > 1 && <> → {numerator} × {cols} = {question.answer}</>}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Tablesquare ───────────────────────────────────────────────────────────────

function TableSquare({ question, answered, isCorrect }: { question: Question; answered: boolean; isCorrect: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / TABLE_PX));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const CELL = 42;
  const hdr = '#8B6914';
  const hdrHi = '#f59e0b';

  function cellBg(r: number, c: number) {
    const isAnswerCell = r === question.numerator && c === question.multiplier;
    const isNumberCell = r === question.table && c === question.multiplier;
    if (answered && isAnswerCell) return isCorrect ? '#bbf7d0' : '#fecaca';
    if (isAnswerCell) return '#fef9c3';
    if (isNumberCell) return '#fef3c7';
    return r === c ? '#f3e9d6' : '#ffffff';
  }

  function cellBorder(r: number, c: number) {
    if (answered && r === question.numerator && c === question.multiplier)
      return `2px solid ${isCorrect ? '#22c55e' : '#ef4444'}`;
    return '1px solid #e0d4bb';
  }

  return (
    <div ref={containerRef} className="w-full flex justify-start overflow-hidden">
      <div style={{ zoom: scale as unknown as number }}>
        <table className="border-collapse rounded-2xl overflow-hidden shadow-sm bg-white" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td style={{ width: CELL, height: CELL, backgroundColor: hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">×</td>
              {[1,2,3,4,5,6,7,8,9,10].map(j => (
                <td key={j} style={{ width: CELL, height: CELL, backgroundColor: j === question.multiplier ? hdrHi : hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">{j}</td>
              ))}
            </tr>
            {[1,2,3,4,5,6,7,8,9,10].map(i => (
              <tr key={i}>
                <td style={{ width: CELL, height: CELL, backgroundColor: i === question.table ? hdrHi : hdr }} className="text-center border border-[#c8a840] font-fredoka font-bold text-base text-white">{i}</td>
                {[1,2,3,4,5,6,7,8,9,10].map(j => (
                  <td key={j} style={{ width: CELL, height: CELL, backgroundColor: cellBg(i, j), border: cellBorder(i, j), transition: 'background-color 0.15s' }} className="text-center font-fredoka font-bold text-[17px] text-ink">
                    {i * j}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-ink-soft">
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm bg-amber-400" />
            Rij {question.table} × kolom {question.multiplier} = {question.number}
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm bg-yellow-100 border border-yellow-300" />
            Antwoord = {question.numerator} × {question.multiplier} = {question.answer}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Summary overlay ───────────────────────────────────────────────────────────

function SummaryOverlay({ correct, total, elapsedMs, onRetry, onBack, t }: {
  correct: number; total: number; elapsedMs: number; onRetry: () => void; onBack: () => void; t: (k: string) => string;
}) {
  const pct = total === 0 ? 0 : Math.round((correct / total) * 100);
  const secs = Math.round(elapsedMs / 1000);
  const mins = Math.floor(secs / 60);
  const timeStr = mins > 0 ? `${mins}m ${secs % 60}s` : `${secs}s`;
  const label = pct >= 90 ? t('exercise.excellent') : pct >= 70 ? t('exercise.wellDone') : pct >= 50 ? t('exercise.almostThere') : t('exercise.keepPracticing');
  const labelColor = pct >= 90 ? 'text-correct-line' : pct >= 70 ? 'text-brand' : pct >= 50 ? 'text-amber-500' : 'text-ink-soft';
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden animate-slide-up">
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white border border-brand-soft flex items-center justify-center shadow-sm mx-auto mb-3">
            <Trophy className="w-7 h-7 text-brand" />
          </div>
          <h2 className="font-fredoka font-bold text-2xl text-ink">{t('exercise.summary')}</h2>
          <p className={`font-fredoka font-semibold text-lg mt-0.5 ${labelColor}`}>{label}</p>
        </div>
        <div className="px-6 py-5 grid grid-cols-3 gap-3 border-b border-line">
          {[[t('exercise.good'), correct], [t('exercise.total'), total], [t('exercise.score'), `${pct}%`]].map(([l, v]) => (
            <div key={l as string} className="flex flex-col items-center gap-1">
              <span className="font-fredoka font-bold text-3xl text-ink">{v}</span>
              <span className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{l}</span>
            </div>
          ))}
        </div>
        <div className="px-6 py-3 border-b border-line text-center">
          <span className="text-sm font-semibold text-ink-soft">{t('exercise.time')}: </span>
          <span className="text-sm font-bold text-ink">{timeStr}</span>
          {total > 0 && (
            <><span className="text-ink-soft mx-2">·</span>
            <span className="text-sm font-semibold text-ink-soft">{t('exercise.perQuestion')}: </span>
            <span className="text-sm font-bold text-ink">{(secs / total).toFixed(1)}s</span></>
          )}
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <button onClick={onRetry} className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm">
            <RotateCcw className="w-4 h-4" /> {t('exercise.retry')}
          </button>
          <button onClick={onBack} className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors">
            <ChevronLeft className="w-4 h-4" /> {t('exercise.backToSettings')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function BreukOppervlakteExercise({ selectedTables, fractionTypes, stopping, onStopped, hintActive }: Props) {
  const { t } = useI18n();
  const [question, setQuestion] = useState<Question | null>(null);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('asking');
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [startMs] = useState(() => Date.now());
  const [endMs, setEndMs] = useState<number | null>(null);

  const autoRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qRef = useRef<Question | null>(null);
  const totalRef = useRef(0);
  const phaseRef = useRef<Phase>('asking');

  function setPhaseSync(p: Phase) {
    phaseRef.current = p;
    setPhase(p);
  }

  const showSummary = useCallback(() => {
    if (autoRef.current) clearTimeout(autoRef.current);
    setEndMs(Date.now());
    setPhaseSync('summary');
  }, []);

  useEffect(() => {
    if (stopping && phaseRef.current !== 'summary') showSummary();
  }, [stopping, showSummary]);

  const next = useCallback(() => {
    if (autoRef.current) clearTimeout(autoRef.current);
    const q = generateQuestion(selectedTables, fractionTypes, qRef.current);
    qRef.current = q;
    setQuestion(q);
    setInput('');
    setPhaseSync('asking');
    setShowHint(false);
  }, [selectedTables, fractionTypes]);

  useEffect(() => { next(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Core submit — accepts the value directly so grid clicks and keyboard both work
  const submitValue = useCallback((value: string) => {
    const q = qRef.current;
    if (!q || phaseRef.current !== 'asking' || value === '') return;
    const isCorrect = parseInt(value, 10) === q.answer;
    const newTotal = totalRef.current + 1;
    totalRef.current = newTotal;
    setInput(value);
    setCorrect(c => c + (isCorrect ? 1 : 0));
    setTotal(newTotal);
    setPhaseSync('answered');
    if (newTotal >= SESSION_LENGTH) {
      autoRef.current = setTimeout(() => showSummary(), isCorrect ? 800 : 0);
    } else if (isCorrect) {
      autoRef.current = setTimeout(() => next(), 1400);
    }
  }, [next, showSummary]);

  // Keyboard: digits append to input, backspace removes, Enter submits
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phaseRef.current === 'answered') {
        if (e.key === 'Enter' || e.code === 'NumpadEnter' || e.key === ' ') {
          e.preventDefault(); next();
        }
        return;
      }
      if (phaseRef.current !== 'asking') return;
      const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
      if (m) {
        e.preventDefault();
        setInput(p => p.length < 4 ? p + m[1] : p);
        return;
      }
      if (e.code === 'Backspace') { e.preventDefault(); setInput(p => p.slice(0, -1)); return; }
      if (e.key === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        // read current input from state — use a functional update trick via ref
        setInput(current => { submitValue(current); return current; });
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, submitValue]);

  function handleCellClick(row: number, col: number) {
    submitValue(String((row + 1) * (col + 1)));
  }

  function handleRetry() {
    setCorrect(0); setTotal(0); totalRef.current = 0; setEndMs(null); next();
  }

  const effectiveHint = hintActive ?? showHint;

  if (phase === 'summary') {
    return (
      <SummaryOverlay
        correct={correct} total={total}
        elapsedMs={(endMs ?? Date.now()) - startMs}
        onRetry={handleRetry}
        onBack={() => onStopped?.()}
        t={t}
      />
    );
  }

  if (!question) {
    return (
      <div className="bg-white border border-line rounded-2xl p-8 text-center text-ink-soft font-semibold">
        {t('exercise.noValidCombination')}
      </div>
    );
  }

  const answered = phase === 'answered';
  const parsedInput = input !== '' ? parseInt(input, 10) : null;
  const isCorrect = answered && parsedInput === question.answer;
  const isWrong = answered && !isCorrect;

  const numRow1 = ['1','2','3','4','5'];
  const numRow2 = ['6','7','8','9','0'];

  return (
    <div className="space-y-3">

      {/* Score bar */}
      <div className="bg-white border border-line rounded-2xl px-4 py-2.5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('exercise.score')}</span>
          <span className="font-fredoka font-bold text-base text-ink">
            {correct} <span className="text-ink-soft font-semibold text-sm">/ {total}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-ink-soft">{total}/{SESSION_LENGTH}</span>
          {!answered && hintActive === undefined && (
            <button
              onClick={() => setShowHint(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 border font-fredoka font-semibold text-sm rounded-xl transition-colors ${
                showHint
                  ? 'bg-amber-50 border-amber-300 text-amber-700'
                  : 'bg-white border-line text-ink-soft hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" /> {t('exercise.hint')}
            </button>
          )}
          <button
            onClick={handleRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-brand-tint border border-line text-ink-soft hover:text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> {t('exercise.new')}
          </button>
        </div>
      </div>

      {/* Main two-column card */}
      <div className={`bg-white border-2 rounded-2xl shadow-sm transition-colors ${
        !answered ? 'border-line' : isCorrect ? 'border-correct-line bg-correct-bg' : 'border-wrong-line bg-wrong-bg'
      }`}>
        <div className="flex flex-col md:flex-row gap-0 divide-y md:divide-y-0 md:divide-x divide-line">

          {/* LEFT: area grid */}
          <div className="flex-1 flex items-center justify-center p-5">
            <AreaGrid
              question={question}
              answered={answered}
              isCorrect={isCorrect}
              showHint={effectiveHint}
              onCellClick={!answered ? handleCellClick : undefined}
              t={t}
            />
          </div>

          {/* RIGHT: answer controls */}
          <div className="flex flex-col justify-center gap-4 p-5 md:w-72 shrink-0">

            {/* Equation + answer display */}
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              <Fraction n={question.numerator} d={question.table} />
              <span className="font-fredoka font-semibold text-xl text-ink-soft">van</span>
              <span className="font-fredoka font-bold text-3xl text-ink">{question.number}</span>
              <span className="font-fredoka font-semibold text-xl text-ink-soft">=</span>

              {!answered ? (
                <div className="min-w-[64px] h-12 px-3 bg-brand-tint border-2 border-brand-soft rounded-xl flex items-center justify-center">
                  <span className="font-fredoka font-bold text-2xl text-ink">
                    {input !== '' ? input : <span className="text-brand-soft">?</span>}
                  </span>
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
              <div className="flex flex-col items-center gap-1">
                {isCorrect
                  ? <CheckCircle className="w-6 h-6 text-correct-line" />
                  : <XCircle className="w-6 h-6 text-wrong-line" />
                }
                <p className="text-xs font-semibold text-ink-soft text-center">
                  {question.number} : {question.table} × {question.numerator} = {question.answer}
                </p>
                {isCorrect && <p className="text-xs font-semibold text-correct-line">{t('exercise.autoNext')}</p>}
              </div>
            )}

            {/* Two-row numpad */}
            {!answered && (
              <div className="space-y-1">
                {/* Row 1: 1–5 + ⌫ */}
                <div className="flex gap-1">
                  {numRow1.map(d => (
                    <button key={d} type="button"
                      onClick={() => { if (input.length < 4) setInput(input + d); }}
                      className="flex-1 h-10 rounded-lg border border-line bg-white font-fredoka font-bold text-base text-ink hover:bg-brand-tint hover:border-brand active:scale-95 transition-all select-none"
                    >{d}</button>
                  ))}
                  <button type="button"
                    onClick={() => setInput(input.slice(0, -1))}
                    className="w-10 h-10 shrink-0 rounded-lg border border-line bg-white text-ink-soft hover:bg-red-50 hover:border-red-300 hover:text-red-500 active:scale-95 transition-all select-none flex items-center justify-center"
                  >⌫</button>
                </div>
                {/* Row 2: 6–0 + ✓ */}
                <div className="flex gap-1">
                  {numRow2.map(d => (
                    <button key={d} type="button"
                      onClick={() => { if (input.length < 4) setInput(input + d); }}
                      className="flex-1 h-10 rounded-lg border border-line bg-white font-fredoka font-bold text-base text-ink hover:bg-brand-tint hover:border-brand active:scale-95 transition-all select-none"
                    >{d}</button>
                  ))}
                  <button type="button"
                    onClick={() => submitValue(input)}
                    disabled={input === ''}
                    className="w-10 h-10 shrink-0 rounded-lg bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-bold text-base active:scale-95 transition-all select-none flex items-center justify-center"
                  >✓</button>
                </div>
              </div>
            )}

            {answered && isWrong && (
              <button onClick={next} className="w-full py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors">
                {t('exercise.nextArrow')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tablesquare */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-4">
        <TableSquare question={question} answered={answered} isCorrect={isCorrect} />
      </div>
    </div>
  );
}
