import { useState, useEffect, useRef } from 'react';
import { Calculator, RotateCcw, Trophy, RefreshCw, Lightbulb } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';
import NumPad from './NumPad';

interface Props {
  selectedTables: number[];
  onCorrect?: () => void;
  onMistake?: () => void;
}

interface Question {
  row: number;
  col: number;
  answer: number;
}

const TOTAL_QUESTIONS = 10;

function generateQuestions(tables: number[]): Question[] {
  const row = tables[Math.floor(Math.random() * tables.length)];
  return Array.from({ length: TOTAL_QUESTIONS }, (_, i) => {
    const col = i + 1;
    return { row, col, answer: row * col };
  });
}

function TableSquare({ highlightRow, highlightCol }: { highlightRow: number | null; highlightCol: number | null }) {
  const AXIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const TABLE_PX = 418;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setZoom(Math.min(1, entry.contentRect.width / TABLE_PX));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function headerBg(n: number) {
    return n === highlightRow || n === highlightCol ? '#5c3a10' : '#946B29';
  }
  function cellBg(row: number, col: number) {
    const isAnswer = highlightRow !== null && highlightCol !== null &&
      row === highlightRow && col === highlightCol;
    if (isAnswer) return '#fbbf24';
    const inHighlight = row === highlightRow || col === highlightCol;
    if (inHighlight) return '#fef3c7';
    return row === col ? '#fef3dc' : '#ffffff';
  }

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <div style={{ zoom: zoom as number, width: TABLE_PX }}>
        <table className="border-collapse rounded-xl overflow-hidden bg-white shadow-sm" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td className="w-[38px] h-[38px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">×</td>
              {AXIS.map(j => (
                <td key={j} style={{ backgroundColor: headerBg(j), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none">{j}</td>
              ))}
            </tr>
            {AXIS.map(i => (
              <tr key={i}>
                <td style={{ backgroundColor: headerBg(i), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none">{i}</td>
                {AXIS.map(j => (
                  <td key={j} style={{ backgroundColor: cellBg(i, j), transition: 'background-color 0.2s' }}
                    className="w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka font-semibold text-sm leading-none text-ink">{i * j}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SummaryOverlay({ correct, wrong, elapsedMs, onRetry, onNew, t }: {
  correct: number; wrong: number; elapsedMs: number; onRetry: () => void; onNew: () => void; t: (key: string) => string;
}) {
  const secs = Math.round(elapsedMs / 1000);
  const mins = Math.floor(secs / 60);
  const timeStr = mins > 0 ? `${mins}m ${secs % 60}s` : `${secs}s`;
  const total = correct + wrong;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden animate-slide-up">
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white border border-brand-soft flex items-center justify-center shadow-sm mx-auto mb-3">
            <Trophy className="w-7 h-7 text-brand" />
          </div>
          <h2 className="font-fredoka font-bold text-2xl text-ink">{t('exercise.done')}</h2>
          <p className={`font-fredoka font-semibold text-lg mt-0.5 ${wrong === 0 ? 'text-ok-line' : 'text-brand'}`}>
            {wrong === 0 ? t('exercise.flawless') : `${correct}/${total}`}
          </p>
        </div>
        <div className="px-6 py-4 border-b border-line grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="font-fredoka font-bold text-2xl text-ok-line">{correct}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.good')}</p>
          </div>
          <div>
            <p className="font-fredoka font-bold text-2xl text-wrong-line">{wrong}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.errors')}</p>
          </div>
          <div>
            <p className="font-fredoka font-bold text-2xl text-ink">{timeStr}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.time')}</p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <button onClick={onRetry}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm">
            <RotateCcw className="w-4 h-4" />{t('exercise.retry')}
          </button>
          <button onClick={onNew}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors">
            <RefreshCw className="w-4 h-4" />{t('exercise.new')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CalculatorSolveExercise({ selectedTables, onCorrect, onMistake }: Props) {
  const { t } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];

  const initialQuestions = useRef(generateQuestions(tables));
  const [questions, setQuestions] = useState(initialQuestions.current);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [done, setDone] = useState(false);
  const [startMs, setStartMs] = useState<number | null>(null);
  const [endMs, setEndMs] = useState<number | null>(null);
  const [highlightKeypad, setHighlightKeypad] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = questions[currentIndex];
  const progress = ((currentIndex) / TOTAL_QUESTIONS) * 100;
  const unitDigits = Array.from(new Set(
    questions.map(q => String(q.answer % 10))
  ));
  const answerStr = String(current.answer);
  const tensPart = answerStr.length > 1 ? answerStr.slice(0, -1) : '';
  const correctUnit = answerStr.slice(-1);

  useEffect(() => {
    inputRef.current?.focus();
  }, [currentIndex]);

  useEffect(() => {
    return () => { if (feedbackTimer.current) clearTimeout(feedbackTimer.current); };
  }, []);

  function checkAnswer(val: string) {
    if (val.trim() === '' || feedback !== null) return;
    if (startMs === null) setStartMs(Date.now());

    const isCorrect = val === correctUnit;

    setFeedback(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) {
      setCorrectCount(c => c + 1);
      onCorrect?.();
    } else {
      setWrongCount(w => w + 1);
      onMistake?.();
    }

    feedbackTimer.current = setTimeout(() => {
      setFeedback(null);
      setInputValue('');
      if (isCorrect) {
        if (currentIndex + 1 >= TOTAL_QUESTIONS) {
          setDone(true);
          setEndMs(Date.now());
        } else {
          setCurrentIndex(i => i + 1);
        }
      }
    }, isCorrect ? 500 : 1200);
  }

  function handleInputChange(v: string) {
    setInputValue(v);
    if (v.length === 1 && feedback === null) {
      checkAnswer(v);
    }
  }

  function startNew() {
    const newQs = generateQuestions(tables);
    setQuestions(newQs);
    setCurrentIndex(0);
    setInputValue('');
    setFeedback(null);
    setCorrectCount(0);
    setWrongCount(0);
    setDone(false);
    setStartMs(null);
    setEndMs(null);
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="bg-white border border-line rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-brand" />
          <span className="font-fredoka font-bold text-base text-ink">{t('exercise.calcSolveTitle')}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-ink-soft tabular-nums">{currentIndex + 1}/{TOTAL_QUESTIONS}</span>
          <div className="flex items-center gap-1.5">
            {Array(TOTAL_QUESTIONS).fill(0).map((_, i) => (
              <div key={i} className="w-2.5 h-2.5 rounded-full transition-colors"
                style={{ backgroundColor: i < currentIndex ? '#86efac' : i === currentIndex ? '#946B29' : '#e0d4bb' }} />
            ))}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-line rounded-full overflow-hidden">
        <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      {/* Explanation banner */}
      <div className="bg-brand-tint border border-brand-soft rounded-2xl px-4 py-3 flex items-start gap-2.5">
        <Lightbulb className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm text-ink leading-snug">{t('exercise.calcExplanation')}</p>
          <p className="text-sm text-ink-soft leading-snug">{t('exercise.calcKeypadExplanation')}</p>
        </div>
      </div>

      {/* Two-column layout: calculator left, table square right */}
      <div className="flex flex-col lg:flex-row gap-3">
        {/* Calculator panel */}
        <div className="lg:w-72 lg:flex-shrink-0">
          <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-3">
            <form onSubmit={e => { e.preventDefault(); checkAnswer(inputValue); }}>
              {/* Equation */}
              <div className="flex items-center justify-center gap-2 py-1">
                <span className="font-fredoka font-bold text-3xl text-ink">{current.col}</span>
                <span className="font-fredoka font-bold text-2xl text-ink-soft">×</span>
                <span className="font-fredoka font-bold text-3xl text-ink">{current.row}</span>
                <span className="font-fredoka font-bold text-2xl text-ink-soft">=</span>

                <input
                  ref={inputRef}
                  type="text"
                  inputMode="none"
                  value={inputValue}
                  onChange={e => handleInputChange(e.target.value)}
                  maxLength={1}
                  autoComplete="off"
                  className="absolute opacity-0 w-0 h-0 pointer-events-none"
                />
                <div
                  onClick={() => inputRef.current?.focus()}
                  className="h-12 rounded-xl border-2 flex items-center justify-center cursor-pointer select-none transition-colors px-2 min-w-[3rem]"
                  style={{
                    backgroundColor: feedback === 'correct' ? '#d6f0d6' : feedback === 'wrong' ? '#f7d9d2' : '#1a1a2e',
                    borderColor: feedback === 'correct' ? '#4CAF50' : feedback === 'wrong' ? '#D9663F' : '#3a3a5e',
                  }}
                >
                  <span className="font-fredoka font-bold text-2xl flex items-baseline">
                    {tensPart && (
                      <span style={{
                        color: feedback === 'correct' ? '#166534' : feedback === 'wrong' ? '#991b1b' : '#0f0',
                        opacity: feedback === null ? 0.4 : 1,
                      }}>
                        {tensPart}
                      </span>
                    )}
                    <span style={{
                      color: feedback === 'correct' ? '#166534' : feedback === 'wrong' ? '#991b1b' : '#0f0',
                    }}>
                      {inputValue || (feedback === null ? <span style={{ opacity: 0.3 }}>_</span> : '')}
                    </span>
                  </span>
                </div>
              </div>

              {/* NumPad */}
              <div className="pt-1">
                <NumPad value={inputValue} onChange={handleInputChange} maxLength={1} highlightedDigits={highlightKeypad ? unitDigits : []} />
              </div>
            </form>

            {/* Highlight toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={highlightKeypad}
                onChange={e => setHighlightKeypad(e.target.checked)}
                className="w-4 h-4 accent-brand"
              />
              <span className="text-sm text-ink-soft">{t('exercise.calcHighlightKeypad')}</span>
            </label>
          </div>
        </div>

        {/* Table square panel */}
        <div className="flex-1 min-w-0">
          <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
            <p className="text-xs font-semibold text-ink-soft mb-2 text-center">
              {t('exercise.tableOf')} {current.row} — {current.col}×{current.row} = {current.answer}
            </p>
            <TableSquare highlightRow={current.row} highlightCol={current.col} />
          </div>
        </div>
      </div>

      {/* Done overlay */}
      {done && (
        <SummaryOverlay
          correct={correctCount}
          wrong={wrongCount}
          elapsedMs={startMs ? (endMs ?? Date.now()) - startMs : 0}
          onRetry={startNew}
          onNew={startNew}
          t={t}
        />
      )}
    </div>
  );
}
