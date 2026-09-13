import { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Trophy, RefreshCw, Check, X, Eye, EyeOff } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';
import NumPad from './NumPad';

// ─── Table square with highlight ──────────────────────────────────────────────

function TableSquare({ highlightRow, highlightCol, onCellClick, disabled }: {
  highlightRow: number | null;
  highlightCol: number | null;
  onCellClick: (value: number) => void;
  disabled: boolean;
}) {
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

  const clickableCls = disabled
    ? 'cursor-default'
    : 'cursor-pointer hover:ring-2 hover:ring-brand/40 hover:brightness-95 active:scale-95';

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <div style={{ zoom: zoom as number, width: TABLE_PX }}>
        <table className="border-collapse rounded-xl overflow-hidden bg-white shadow-sm" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td className="w-[38px] h-[38px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">×</td>
              {AXIS.map(j => (
                <td key={j} style={{ backgroundColor: headerBg(j), transition: 'background-color 0.2s' }}
                  onClick={() => !disabled && onCellClick(j)}
                  className={`w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none transition-all ${clickableCls}`}>{j}</td>
              ))}
            </tr>
            {AXIS.map(i => (
              <tr key={i}>
                <td style={{ backgroundColor: headerBg(i), transition: 'background-color 0.2s' }}
                  onClick={() => !disabled && onCellClick(i)}
                  className={`w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none transition-all ${clickableCls}`}>{i}</td>
                {AXIS.map(j => (
                  <td key={j} style={{ backgroundColor: cellBg(i, j), transition: 'background-color 0.2s' }}
                    onClick={() => !disabled && onCellClick(i * j)}
                    className={`w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka font-semibold text-sm leading-none text-ink select-none transition-all ${clickableCls}`}>{i * j}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export interface RekentaalProps {
  selectedTables: number[];
  onCorrect?: () => void;
  onMistake?: () => void;
}

type Operation = 'multiply' | 'divide';

interface Question {
  a: number;
  b: number;
  op: Operation;
  answer: number;
  sentence: string;
}

type Lang = 'nl' | 'en' | 'fr';

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Word banks per language ──────────────────────────────────────────────────

const MUL_WORDS: Record<Lang, string[]> = {
  nl: ['maal', 'keer', 'vermenigvuldig', 'vermenigvuldigen', 'groepen van'],
  en: ['times', 'multiplied by', 'groups of'],
  fr: ['fois', 'multiplié par', 'groupes de'],
};

const DIV_WORDS: Record<Lang, string[]> = {
  nl: ['deel', 'gedeeld door', 'delen', 'verdelen door'],
  en: ['divided by', 'share between'],
  fr: ['divisé par', 'partagé entre'],
};

const NUM_WORDS: Record<Lang, Record<number, string>> = {
  nl: { 1: 'één', 2: 'twee', 3: 'drie', 4: 'vier', 5: 'vijf', 6: 'zes', 7: 'zeven', 8: 'acht', 9: 'negen', 10: 'tien' },
  en: { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' },
  fr: { 1: 'un', 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept', 8: 'huit', 9: 'neuf', 10: 'dix' },
};

function numToWord(n: number, lang: Lang): string {
  return NUM_WORDS[lang][n] ?? String(n);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function generateQuestion(tables: number[], lang: Lang): Question {
  const table = pickRandom(tables.length > 0 ? tables : [2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const factor = Math.floor(Math.random() * 10) + 1; // 1..10
  const isMultiply = Math.random() < 0.5;

  if (isMultiply) {
    const word = pickRandom(MUL_WORDS[lang]);
    const a = table;
    const b = factor;
    const answer = a * b;
    const sentence = `${capitalize(numToWord(a, lang))} ${word} ${numToWord(b, lang)}`;
    return { a, b, op: 'multiply', answer, sentence };
  } else {
    const word = pickRandom(DIV_WORDS[lang]);
    const product = table * factor;
    const a = product;
    const b = table;
    const answer = factor;
    const sentence = `${capitalize(numToWord(a, lang))} ${word} ${numToWord(b, lang)}`;
    return { a, b, op: 'divide', answer, sentence };
  }
}

function generateBatch(tables: number[], lang: Lang, count: number): Question[] {
  return Array.from({ length: count }, () => generateQuestion(tables, lang));
}

const QUESTIONS_PER_ROUND = 10;

// ─── Summary overlay ──────────────────────────────────────────────────────────

function SummaryOverlay({ correct, total, wrongClicks, elapsedMs, onRetry, onNew, t }: {
  correct: number;
  total: number;
  wrongClicks: number;
  elapsedMs: number;
  onRetry: () => void;
  onNew: () => void;
  t: (key: string) => string;
}) {
  const secs = Math.round(elapsedMs / 1000);
  const mins = Math.floor(secs / 60);
  const timeStr = mins > 0 ? `${mins}m ${secs % 60}s` : `${secs}s`;
  const perfect = wrongClicks === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden animate-slide-up">
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white border border-brand-soft flex items-center justify-center shadow-sm mx-auto mb-3">
            <Trophy className="w-7 h-7 text-brand" />
          </div>
          <h2 className="font-fredoka font-bold text-2xl text-ink">{t('exercise.done')}</h2>
          <p className={`font-fredoka font-semibold text-lg mt-0.5 ${perfect ? 'text-ok-line' : 'text-brand'}`}>
            {perfect ? t('exercise.flawless') : `${wrongClicks} ${wrongClicks === 1 ? t('exercise.volgordeFaultSg') : t('exercise.volgordeFaultPl')}`}
          </p>
        </div>
        <div className="px-6 py-4 border-b border-line grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="font-fredoka font-bold text-2xl text-ink">{correct}/{total}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.correct')}</p>
          </div>
          <div>
            <p className="font-fredoka font-bold text-2xl text-ink">{timeStr}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.time')}</p>
          </div>
          <div>
            <p className={`font-fredoka font-bold text-2xl ${wrongClicks === 0 ? 'text-ok-line' : 'text-wrong-line'}`}>{wrongClicks}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.errors')}</p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <button onClick={onRetry}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm">
            <RotateCcw className="w-4 h-4" />{t('exercise.retry')}
          </button>
          <button onClick={onNew}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors">
            <RefreshCw className="w-4 h-4" />{t('exercise.newTable')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function RekentaalExercise({ selectedTables, onCorrect, onMistake }: RekentaalProps) {
  const { t, lang } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const typedLang: Lang = (lang === 'fr' ? 'fr' : lang === 'en' ? 'en' : 'nl') as Lang;

  const initialBatch = useRef(generateBatch(tables, typedLang, QUESTIONS_PER_ROUND));
  const [questions, setQuestions] = useState<Question[]>(initialBatch.current);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [wrongClicks, setWrongClicks] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);
  const [startMs, setStartMs] = useState<number | null>(null);
  const [endMs, setEndMs] = useState<number | null>(null);
  const [revealedAnswer, setRevealedAnswer] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    inputRef.current?.focus();
  }, [currentIndex]);

  useEffect(() => {
    return () => { if (feedbackTimer.current) clearTimeout(feedbackTimer.current); };
  }, []);

  const handleSubmit = useCallback(() => {
    if (done || feedback !== null || inputValue.trim() === '') return;
    const typed = parseInt(inputValue, 10);
    if (isNaN(typed)) return;

    if (startMs === null) setStartMs(Date.now());

    if (typed === currentQuestion.answer) {
      setFeedback('correct');
      setCorrectCount(c => c + 1);
      onCorrect?.();
      feedbackTimer.current = setTimeout(() => {
        setFeedback(null);
        setInputValue('');
        setRevealedAnswer(null);
        if (currentIndex + 1 >= questions.length) {
          setDone(true);
          setEndMs(Date.now());
        } else {
          setCurrentIndex(i => i + 1);
        }
      }, 800);
    } else {
      setFeedback('wrong');
      setWrongClicks(w => w + 1);
      setRevealedAnswer(currentQuestion.answer);
      onMistake?.();
      feedbackTimer.current = setTimeout(() => {
        setFeedback(null);
        setInputValue('');
        setRevealedAnswer(null);
        if (currentIndex + 1 >= questions.length) {
          setDone(true);
          setEndMs(Date.now());
        } else {
          setCurrentIndex(i => i + 1);
        }
      }, 2000);
    }
  }, [done, feedback, inputValue, startMs, currentQuestion, currentIndex, questions.length, onCorrect, onMistake]);

  const handleTableClick = useCallback((value: number) => {
    if (done || feedback !== null) return;
    if (startMs === null) setStartMs(Date.now());

    if (value === currentQuestion.answer) {
      setFeedback('correct');
      setCorrectCount(c => c + 1);
      onCorrect?.();
      feedbackTimer.current = setTimeout(() => {
        setFeedback(null);
        setInputValue('');
        setRevealedAnswer(null);
        if (currentIndex + 1 >= questions.length) {
          setDone(true);
          setEndMs(Date.now());
        } else {
          setCurrentIndex(i => i + 1);
        }
      }, 800);
    } else {
      setFeedback('wrong');
      setWrongClicks(w => w + 1);
      setRevealedAnswer(currentQuestion.answer);
      onMistake?.();
      feedbackTimer.current = setTimeout(() => {
        setFeedback(null);
        setInputValue('');
        setRevealedAnswer(null);
        if (currentIndex + 1 >= questions.length) {
          setDone(true);
          setEndMs(Date.now());
        } else {
          setCurrentIndex(i => i + 1);
        }
      }, 2000);
    }
  }, [done, feedback, startMs, currentQuestion, currentIndex, questions.length, onCorrect, onMistake]);

  function startNew() {
    const batch = generateBatch(tables, typedLang, QUESTIONS_PER_ROUND);
    setQuestions(batch);
    setCurrentIndex(0);
    setInputValue('');
    setFeedback(null);
    setWrongClicks(0);
    setCorrectCount(0);
    setDone(false);
    setStartMs(null);
    setEndMs(null);
    setRevealedAnswer(null);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
  }

  function startNewTables() {
    const newTable = pickRandom(tables);
    const batch = generateBatch([newTable, ...tables.filter(t => t !== newTable)], typedLang, QUESTIONS_PER_ROUND);
    setQuestions(batch);
    setCurrentIndex(0);
    setInputValue('');
    setFeedback(null);
    setWrongClicks(0);
    setCorrectCount(0);
    setDone(false);
    setStartMs(null);
    setEndMs(null);
    setRevealedAnswer(null);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
  }

  const elapsedMs = startMs ? (endMs ?? Date.now()) - startMs : 0;
  const progress = questions.length > 0 ? (currentIndex / questions.length) * 100 : 0;

  return (
    <div className="space-y-3">
      {/* Progress bar */}
      <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
        <div className="h-1.5 bg-line">
          <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-bold text-ink-soft uppercase tracking-wide">
            {t('exercise.question')} {currentIndex + 1} / {questions.length}
          </span>
          <div className="flex items-center gap-3">
            {wrongClicks > 0 && (
              <span className="text-sm font-bold text-wrong-line">
                {wrongClicks} {wrongClicks === 1 ? t('exercise.volgordeFaultSg') : t('exercise.volgordeFaultPl')}
              </span>
            )}
            <span className="text-sm font-bold text-ink-soft tabular-nums">
              {correctCount}/{questions.length}
            </span>
          </div>
        </div>
      </div>

      {/* Row 1: sentence card */}
      <div className={`bg-white border-2 rounded-2xl shadow-sm p-6 transition-colors ${
        feedback === 'correct' ? 'border-green-300 bg-green-50' :
        feedback === 'wrong' ? 'border-red-300 bg-red-50' :
        'border-line'
      }`}>
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide text-center mb-4">
          {t('exercise.rekentaalTranslate')}
        </p>
        <p className="font-fredoka font-bold text-2xl sm:text-3xl text-ink text-center leading-snug">
          {currentQuestion?.sentence}
        </p>
        <p className="font-fredoka font-bold text-xl text-ink-soft text-center mt-2">
          = ?
        </p>

        {/* Feedback indicator */}
        {feedback === 'correct' && (
          <div className="flex items-center justify-center gap-2 mt-4">
            <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
              <Check className="w-5 h-5 text-white" />
            </div>
            <span className="font-fredoka font-bold text-lg text-green-600">{currentQuestion.answer}</span>
          </div>
        )}
        {feedback === 'wrong' && (
          <div className="flex items-center justify-center gap-2 mt-4">
            <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center">
              <X className="w-5 h-5 text-white" />
            </div>
            <span className="font-fredoka font-bold text-lg text-red-600">
              {t('exercise.rekentaalCorrect')}: {revealedAnswer}
            </span>
          </div>
        )}
      </div>

      {/* Row 2: keypad + table square side by side */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Left: answer input + keypad */}
        <div className="sm:flex-1 min-w-0">
          <div className="bg-white border border-line rounded-2xl shadow-sm p-4">
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
              <div className="flex items-center justify-center gap-3 mb-3">
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="none"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value.replace(/[^0-9]/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); handleSubmit(); }
                  }}
                  maxLength={3}
                  placeholder="?"
                  className="w-24 h-16 text-center font-fredoka font-bold text-3xl border-2 border-brand-soft bg-brand-tint rounded-xl focus:outline-none focus:border-brand text-ink"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  disabled={inputValue.trim() === '' || feedback !== null}
                  className="h-16 px-6 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-semibold text-lg rounded-xl transition-colors"
                >
                  OK
                </button>
              </div>
            </form>
            <NumPad value={inputValue} onChange={setInputValue} maxLength={3} />
          </div>
        </div>

        {/* Right: table square */}
        <div className="sm:w-[440px] sm:flex-shrink-0">
          <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-ink-soft">
                {currentQuestion?.op === 'multiply'
                  ? `${t('exercise.tableOf')} ${currentQuestion.a}`
                  : `${currentQuestion.answer} = ${currentQuestion.b} × ?`}
              </p>
              <button
                onClick={() => setShowTable(s => !s)}
                className="flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-dark transition-colors"
              >
                {showTable ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showTable ? t('exercise.calcHideTable') : t('exercise.calcShowTable')}
              </button>
            </div>
            {showTable && (
              <TableSquare
                highlightRow={currentQuestion?.op === 'multiply' ? currentQuestion.a : currentQuestion?.answer ?? null}
                highlightCol={currentQuestion?.op === 'multiply' ? currentQuestion.b : currentQuestion?.b ?? null}
                onCellClick={handleTableClick}
                disabled={feedback !== null || done}
              />
            )}
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex justify-center gap-2.5">
        <button onClick={startNew}
          className="flex items-center gap-2 px-5 py-2.5 bg-white border border-line text-brand-dark font-fredoka font-semibold text-sm rounded-xl shadow-sm hover:bg-brand-tint transition-colors">
          <RotateCcw className="w-4 h-4" /> {t('exercise.retry')}
        </button>
        <button onClick={startNewTables}
          className="flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-sm rounded-xl shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4" /> {t('exercise.newTable')}
        </button>
      </div>

      {/* Summary overlay */}
      {done && (
        <SummaryOverlay
          correct={correctCount}
          total={questions.length}
          wrongClicks={wrongClicks}
          elapsedMs={elapsedMs}
          onRetry={startNew}
          onNew={startNewTables}
          t={t}
        />
      )}
    </div>
  );
}
