import { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, RefreshCw, Trophy, RotateCcw, ChevronLeft } from 'lucide-react';
import NumPad from './NumPad';
import { useI18n } from '../../contexts/I18nContext';

export type FractionType = 'stambreuk' | 'echt';

interface Question {
  table: number;      // d — denominator
  multiplier: number; // m — so d × m = number
  numerator: number;  // n — numerator
  number: number;     // N = d × m
  answer: number;     // n × m
  type: FractionType;
}

export interface Props {
  selectedTables: number[];
  fractionTypes: FractionType[];
  stopping?: boolean;
  onStopped?: () => void;
}

interface HintState {
  pivotRow: number;    // d (= question.table, denominator)
  pivotCol: number;    // m (= question.multiplier)
  numerator: number;   // n
  clickedRow: number;  // actual row the student tapped
  clickedCol: number;  // actual col the student tapped
}

type Phase = 'asking' | 'answered' | 'summary';

const SESSION_LENGTH = 30;
const TABLE_PX = 418; // 11 cols × 38 px

// ─── Math helpers ─────────────────────────────────────────────────────────────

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
  const available = types.filter(t => t === 'stambreuk' || (t === 'echt' && table > 2));
  if (available.length === 0) return null;
  const type = available[Math.floor(Math.random() * available.length)];
  let numerator: number;
  if (type === 'stambreuk') {
    numerator = 1;
  } else {
    const candidates = Array.from({ length: table - 2 }, (_, i) => i + 2).filter(n => gcd(n, table) === 1);
    const pool = candidates.length > 0 ? candidates : [2];
    numerator = pool[Math.floor(Math.random() * pool.length)];
  }
  return { table, multiplier, numerator, number, answer: numerator * multiplier, type };
}

function generateQuestion(tables: number[], types: FractionType[], previous: Question | null): Question | null {
  if (tables.length === 0) return null;
  for (let i = 0; i < 12; i++) {
    const q = buildQuestion(tables, types);
    if (q && (!previous || !isSameQuestion(q, previous))) return q;
  }
  return buildQuestion(tables, types);
}

// ─── Fraction display ──────────────────────────────────────────────────────────

function Fraction({
  numerator, denominator, size = 'md', highlightDenominator = false,
}: {
  numerator: number; denominator: number; size?: 'sm' | 'md' | 'lg'; highlightDenominator?: boolean;
}) {
  const textCls = size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-base' : 'text-2xl';
  const barH = size === 'sm' ? 'h-[2px]' : 'h-[3px]';
  return (
    <div className="inline-flex flex-col items-center leading-none select-none" style={{ gap: 0 }}>
      <span className={`font-fredoka font-bold ${textCls} text-ink`}>{numerator}</span>
      <div className={`w-full ${barH} ${highlightDenominator ? 'bg-brand-dark' : 'bg-ink'} rounded-full my-0.5`} />
      <span className={`font-fredoka font-bold ${textCls} rounded px-1 ${highlightDenominator ? 'text-white' : 'text-ink'}`}
        style={highlightDenominator ? { backgroundColor: '#6b4c1e' } : undefined}>
        {denominator}
      </span>
    </div>
  );
}

// ─── Hint table ───────────────────────────────────────────────────────────────

function HintTable({
  question,
  hint,
  onCellClick,
}: {
  question: Question;
  hint: HintState | null;
  onCellClick: (row: number, col: number) => void;
}) {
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

  function getCellBg(row: number, col: number): string {
    if (!hint) {
      return row === col ? '#fef3dc' : '#fff';
    }
    const { pivotRow, pivotCol, numerator, clickedRow, clickedCol } = hint;
    const isPivot =
      (row === pivotRow && col === pivotCol) ||
      (row === pivotCol && col === pivotRow);
    const isAnswer = row === numerator && col === pivotCol;
    const isStep = col === pivotCol && row >= 1 && row < numerator;
    const inClickedBand = row === clickedRow || col === clickedCol;

    if (isPivot) return '#fbbf24';
    if (isAnswer) return '#86efac';
    if (isStep) return '#bfdbfe';
    if (inClickedBand) return '#fef9ee';
    return row === col ? '#fef3dc' : '#fff';
  }

  function getHeaderBg(n: number, axis: 'row' | 'col'): string {
    if (!hint) return '';
    if (axis === 'row' && n === hint.clickedRow) return 'bg-brand-dark';
    if (axis === 'col' && n === hint.clickedCol) return 'bg-brand-dark';
    return '';
  }

  function getCellText(row: number, col: number): string {
    return String(row * col);
  }

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <div style={{ zoom: zoom as number, width: TABLE_PX }}>
        <table className="border-collapse rounded-xl overflow-hidden bg-white shadow-sm" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td className="w-[38px] h-[38px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">×</td>
              {[1,2,3,4,5,6,7,8,9,10].map(j => (
                <td key={j} className={`w-[38px] h-[38px] text-center border border-[#e0d4bb] font-fredoka font-bold text-sm text-white bg-brand ${getHeaderBg(j, 'col')}`}>
                  {j}
                </td>
              ))}
            </tr>
            {[1,2,3,4,5,6,7,8,9,10].map(i => (
              <tr key={i}>
                <td className={`w-[38px] h-[38px] text-center border border-[#e0d4bb] font-fredoka font-bold text-sm text-white bg-brand ${getHeaderBg(i, 'row')}`}>
                  {i}
                </td>
                {[1,2,3,4,5,6,7,8,9,10].map(j => {
                  const bg = getCellBg(i, j);
                  const val = i * j;
                  const isClickable = val === question.number && !hint;
                  const isPivotCell = hint &&
                    ((i === hint.pivotRow && j === hint.pivotCol) ||
                     (i === hint.pivotCol && j === hint.pivotRow));
                  const isAnswerCell = hint && i === hint.numerator && j === hint.pivotCol;
                  return (
                    <td
                      key={j}
                      style={{ backgroundColor: bg, transition: 'background-color 0.15s' }}
                      onClick={() => onCellClick(i, j)}
                      className={`w-[38px] h-[38px] border border-[#e0d4bb] text-center ${isClickable ? 'cursor-pointer hover:ring-2 hover:ring-brand ring-inset' : ''}`}
                    >
                      <span className={`font-fredoka font-bold leading-none ${
                        isPivotCell ? 'text-amber-800 text-[15px]' :
                        isAnswerCell ? 'text-green-800 text-[15px]' :
                        'text-ink text-[14px]'
                      }`}>
                        {getCellText(i, j)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Legend */}
        {hint && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-ink-soft">
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 h-3 rounded-sm" style={{ background: '#fbbf24' }} />
              {question.number} = {hint.pivotRow} × {hint.pivotCol}
            </span>
            {hint.numerator > 1 && (
              <span className="flex items-center gap-1">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ background: '#bfdbfe' }} />
                {t('exercise.tafelbreukenStepsIn')} {hint.pivotCol}
              </span>
            )}
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 h-3 rounded-sm" style={{ background: '#86efac' }} />
              {t('exercise.tafelbreukenAnswerIs')} {question.answer}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Summary overlay ──────────────────────────────────────────────────────────

function SummaryOverlay({
  correct, total, elapsedMs, onRetry, onBack, t,
}: {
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

// ─── Main component ───────────────────────────────────────────────────────────

export default function TafelBreukenExercise({ selectedTables, fractionTypes, stopping, onStopped }: Props) {
  const { t } = useI18n();
  const [question, setQuestion] = useState<Question | null>(null);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('asking');
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [hint, setHint] = useState<HintState | null>(null);
  const [startMs] = useState(() => Date.now());
  const [endMs, setEndMs] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const questionRef = useRef<Question | null>(null);
  const totalRef = useRef(0);

  const showSummary = useCallback(() => {
    if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    setEndMs(Date.now());
    setPhase('summary');
  }, []);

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
    setHint(null);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [selectedTables, fractionTypes]);

  useEffect(() => { next(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = useCallback(() => {
    const q = questionRef.current;
    if (!q || phase !== 'asking' || input === '') return;
    const isCorrect = parseInt(input, 10) === q.answer;
    const newTotal = totalRef.current + 1;
    totalRef.current = newTotal;
    setCorrect(c => c + (isCorrect ? 1 : 0));
    setTotal(newTotal);
    setPhase('answered');
    if (newTotal >= SESSION_LENGTH) {
      autoAdvanceRef.current = setTimeout(() => showSummary(), isCorrect ? 600 : 0);
    } else if (isCorrect) {
      autoAdvanceRef.current = setTimeout(() => next(), 1200);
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

  function handleCellClick(row: number, col: number) {
    if (!question || hint) return;
    if (row * col === question.number) {
      setHint({
        pivotRow: question.table,
        pivotCol: question.multiplier,
        numerator: question.numerator,
        clickedRow: row,
        clickedCol: col,
      });
    }
  }

  function handleRetry() {
    setCorrect(0);
    setTotal(0);
    totalRef.current = 0;
    setEndMs(null);
    setHint(null);
    setPhase('asking');
    next();
  }

  // ── Summary ────────────────────────────────────────────────────────────────

  if (phase === 'summary') {
    return (
      <SummaryOverlay
        correct={correct}
        total={total}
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
  const isCorrect = answered && parseInt(input, 10) === question.answer;
  const isWrong = answered && !isCorrect;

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
          <button
            onClick={handleRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-brand-tint border border-line text-ink-soft hover:text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> {t('exercise.new')}
          </button>
        </div>
      </div>

      {/* Two-column layout: exercise left, table right */}
      <div className="flex flex-col md:flex-row gap-3 items-start">

        {/* ── LEFT: exercise ─────────────────────────────────────────── */}
        <div className="w-full md:w-[280px] shrink-0 space-y-2.5">

          {/* Question card */}
          <div className={`bg-white border-2 rounded-2xl p-4 shadow-sm transition-colors ${
            !answered ? 'border-line'
              : isCorrect ? 'border-correct-line bg-correct-bg'
              : 'border-wrong-line bg-wrong-bg'
          }`}>

            {/* Equation row */}
            <div className="flex items-center justify-center gap-3 flex-wrap mb-3">
              <Fraction numerator={question.numerator} denominator={question.table} size="lg" highlightDenominator={!!hint} />
              <span className="font-fredoka font-semibold text-xl text-ink-soft">van</span>
              <span
                className="font-fredoka font-bold text-4xl rounded-lg px-1 transition-colors"
                style={hint ? { color: '#92400e', backgroundColor: '#fbbf24' } : { color: 'var(--color-ink)' }}
              >
                {question.number}
              </span>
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

            {/* Hint after answering */}
            {answered && (
              <p className="text-center text-xs font-semibold text-ink-soft mb-2">
                {question.number} : {question.table} × {question.numerator} = {question.answer}
              </p>
            )}

            {/* Feedback icon */}
            {answered && (
              <div className="flex justify-center mb-2">
                {isCorrect
                  ? <CheckCircle className="w-6 h-6 text-correct-line" />
                  : <XCircle className="w-6 h-6 text-wrong-line" />
                }
              </div>
            )}

            {answered && isCorrect && (
              <p className="text-center text-xs font-semibold text-correct-line">{t('exercise.autoNext')}</p>
            )}
          </div>

          {/* NumPad + buttons */}
          {!answered && (
            <div className="space-y-2">
              <NumPad value={input} onChange={setInput} maxLength={4} />
              <button
                onClick={submit}
                disabled={input === ''}
                className="w-full py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-bold text-base rounded-xl transition-colors"
              >
                {t('exercise.check')}
              </button>
            </div>
          )}

          {answered && isWrong && (
            <button
              onClick={next}
              className="w-full py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors"
            >
              {t('exercise.nextArrow')}
            </button>
          )}

          {/* Strategy tip */}
          <div className="bg-white border border-line rounded-xl px-4 py-2.5 shadow-sm">
            <p className="text-[11px] font-semibold text-ink-soft leading-snug">
              <span className="text-ink font-bold">Tip: </span>
              {question.number} : {question.table} × {question.numerator}
              {' — '}
              {question.number} {t('exercise.tafelbreukenDivideBy')} {question.table}
              {question.numerator > 1 ? ` ${t('exercise.tafelbreukenTakeAnd')} ${question.numerator} ${t('exercise.tafelbreukenTakeSuffix')}` : '.'}
            </p>
          </div>
        </div>

        {/* ── RIGHT: hint table ───────────────────────────────────────── */}
        <div className="w-full min-w-0 space-y-1.5">
          {!hint && (
            <p className="text-xs font-semibold text-ink-soft">
              Klik op <span className="font-bold text-ink">{question.number}</span> {t('exercise.tafelbreukenClickForHint')}
            </p>
          )}
          {hint && (
            <p className="text-xs font-semibold text-ink-soft leading-snug">
              {question.number} = <span className="text-ink font-bold">{hint.pivotRow}</span> × <span className="text-ink font-bold">{hint.pivotCol}</span>
              {question.numerator > 1 && (
                <> &nbsp;→&nbsp; tel <span className="text-ink font-bold">{hint.numerator}</span> stappen in de tafel van <span className="text-ink font-bold">{hint.pivotCol}</span></>
              )}
            </p>
          )}
          <HintTable question={question} hint={hint} onCellClick={handleCellClick} />
        </div>
      </div>
    </div>
  );
}
