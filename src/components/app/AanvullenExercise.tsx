import { useState, useRef, useEffect, useCallback } from 'react';
import { Lightbulb } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';

export interface AanvullenProps {
  selectedTables: number[];
  onCorrect?: () => void;
}

const TABLE_PX = 418;
const AXIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function ReferenceTable({ table, highlightMultiplier }: { table: number; highlightMultiplier: number | null }) {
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

  function headerBg(n: number) {
    return n === table ? '#5c3a10' : '#946B29';
  }
  function cellBg(row: number, col: number) {
    const isAnswer = highlightMultiplier !== null &&
      ((row === table && col === highlightMultiplier) || (row === highlightMultiplier && col === table));
    if (isAnswer) return '#86efac'; // bright green highlight for hint
    const inTable = row === table || col === table;
    if (row === table && col === table) return '#fbbf24';
    if (inTable) return '#fef3c7';
    return row === col ? '#fef3dc' : '#ffffff';
  }

  function cellTextColor(row: number, col: number) {
    const isAnswer = highlightMultiplier !== null &&
      ((row === table && col === highlightMultiplier) || (row === highlightMultiplier && col === table));
    return isAnswer ? '#166534' : '#4a3f2e';
  }

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <div style={{ zoom: zoom as number, width: TABLE_PX }}>
        <table className="border-collapse rounded-xl overflow-hidden bg-white shadow-sm" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td className="w-[38px] h-[38px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">×</td>
              {AXIS.map(j => (
                <td
                  key={j}
                  style={{ backgroundColor: headerBg(j), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none"
                >
                  {j}
                </td>
              ))}
            </tr>
            {AXIS.map(i => (
              <tr key={i}>
                <td
                  style={{ backgroundColor: headerBg(i), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none"
                >
                  {i}
                </td>
                {AXIS.map(j => (
                  <td
                    key={j}
                    style={{ backgroundColor: cellBg(i, j), color: cellTextColor(i, j), transition: 'background-color 0.2s' }}
                    className="w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka font-semibold text-sm leading-none"
                  >
                    {i * j}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface InputCellProps {
  multiplier: number;
  value: string;
  confirmed: boolean;
  active: boolean;
  flash: boolean;
  onChange: (v: string) => void;
  inputRef: (el: HTMLInputElement | null) => void;
}

function InputCell({ multiplier, value, confirmed, active, flash, onChange, inputRef }: InputCellProps) {
  const borderColor = flash ? '#86efac' : confirmed ? '#e0d4bb' : active ? '#946B29' : '#e0d4bb';
  const bg = flash ? '#d6f0d6' : confirmed ? '#fafaf8' : active ? '#fffbf5' : '#ffffff';
  const textColor = flash ? '#166534' : confirmed ? '#9c8c6e' : '#4a3f2e';

  return (
    <div
      className="relative flex items-center rounded-xl transition-all overflow-hidden"
      style={{
        width: '100%',
        height: '2.75rem',
        border: `2px solid ${borderColor}`,
        backgroundColor: bg,
        boxShadow: active && !confirmed ? '0 0 0 3px rgba(148,107,41,0.15)' : flash ? '0 0 0 3px rgba(134,239,172,0.3)' : 'none',
        transition: 'border-color 0.15s, background-color 0.15s, box-shadow 0.15s',
      }}
    >
      <div className="absolute inset-0 flex items-center justify-end pr-2 pointer-events-none select-none">
        {value && (
          <span className="font-fredoka font-bold text-xl" style={{ color: textColor }}>{value}</span>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        value={value}
        readOnly={confirmed}
        onChange={() => {}}
        onKeyDown={e => {
          if (confirmed) { e.preventDefault(); return; }
          const digit = /^[0-9]$/.test(e.key) ? e.key : null;
          const numCode = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
          if (digit || numCode) {
            e.preventDefault();
            const d = digit ?? numCode![1];
            onChange(value.length < 3 ? value + d : value);
          } else if (e.key === 'Backspace') {
            e.preventDefault();
            onChange(value.slice(0, -1));
          } else {
            e.preventDefault();
          }
        }}
        className="w-full h-full bg-transparent outline-none"
        style={{ color: 'transparent', caretColor: '#946B29' }}
        tabIndex={active ? 0 : -1}
        aria-label={`${multiplier} maal`}
      />
    </div>
  );
}

interface Round {
  table: number;
  blankIdx: number;
}

function pickRound(tables: number[], prevTable: number | null): Round {
  const candidates = tables.length > 1 && prevTable !== null
    ? tables.filter(t => t !== prevTable)
    : tables;
  const table = candidates[Math.floor(Math.random() * candidates.length)];
  const blankIdx = Math.floor(Math.random() * 10);
  return { table, blankIdx };
}

export default function AanvullenExercise({ selectedTables, onCorrect }: AanvullenProps) {
  const { t } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];

  const [round, setRound] = useState<Round>(() => pickRound(tables, null));
  const [inputValue, setInputValue] = useState('');
  const [flash, setFlash] = useState(false);
  const [streak, setStreak] = useState(0);
  const [hint, setHint] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { table, blankIdx } = round;
  const answers = AXIS.map(m => m * table);
  const correctAnswer = answers[blankIdx];

  const focusBlank = useCallback(() => {
    setTimeout(() => inputRef.current?.focus(), 30);
  }, []);

  useEffect(() => {
    focusBlank();
  }, [round, focusBlank]);

  useEffect(() => {
    return () => { if (flashTimer.current) clearTimeout(flashTimer.current); };
  }, []);

  function handleChange(v: string) {
    if (flash) return;
    const cleaned = v.replace(/\D/g, '').slice(0, 3);
    setInputValue(cleaned);

    if (parseInt(cleaned, 10) === correctAnswer) {
      setFlash(true);
      setStreak(s => s + 1);
      onCorrect?.();
      flashTimer.current = setTimeout(() => {
        setFlash(false);
        setInputValue('');
        setHint(false);
        setRound(pickRound(tables, table));
      }, 500);
    }
  }

  const displayValues = AXIS.map((_, i) =>
    i === blankIdx ? inputValue : String(answers[i])
  );
  const confirmedStates = AXIS.map((_, i) => i !== blankIdx);
  const flashStates = AXIS.map((_, i) => i === blankIdx && flash);

  return (
    <div className="space-y-3">

      {/* Header */}
      <div className="bg-white border border-line rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-fredoka font-bold text-base text-ink">{t('exercise.tableOf')} {table}</span>
          <span className="font-fredoka font-semibold text-sm text-ink-soft">
            — {table} × {blankIdx + 1} = ?
          </span>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {streak > 0 && (
            <span className="font-fredoka font-bold text-sm text-brand tabular-nums">
              {streak} {t('exercise.aanvullenStreakGood')}
            </span>
          )}
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => setHint(h => !h)}
            title={t('exercise.aanvullenHintTitle')}
            className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-fredoka font-semibold transition-all select-none ${
              hint
                ? 'bg-green-100 border-green-300 text-green-700'
                : 'bg-white border-line text-ink-soft hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {t('exercise.hint')}
          </button>
        </div>
      </div>

      {/* Inputs (left) + NumPad (right) — each 50% */}
      <div className="flex gap-3 items-start">

        <div className="w-1/2 bg-white border border-line rounded-2xl shadow-sm p-3 space-y-2">
          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map(i => (
              <InputCell
                key={i}
                multiplier={i + 1}
                value={displayValues[i]}
                confirmed={confirmedStates[i]}
                active={i === blankIdx && !flash}
                flash={flashStates[i]}
                onChange={v => handleChange(v)}
                inputRef={el => { if (i === blankIdx) inputRef.current = el; }}
              />
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[5, 6, 7, 8, 9].map(i => (
              <InputCell
                key={i}
                multiplier={i + 1}
                value={displayValues[i]}
                confirmed={confirmedStates[i]}
                active={i === blankIdx && !flash}
                flash={flashStates[i]}
                onChange={v => handleChange(v)}
                inputRef={el => { if (i === blankIdx) inputRef.current = el; }}
              />
            ))}
          </div>
        </div>

        {/* NumPad */}
        <div className="w-1/2 bg-white border border-line rounded-2xl shadow-sm p-2.5">
          <div className="grid grid-cols-6 gap-1.5">
            {['0','1','2','3','4','5'].map(d => (
              <button
                key={d}
                type="button"
                onMouseDown={e => { e.preventDefault(); }}
                onClick={() => { if (!flash && inputValue.length < 3) handleChange(inputValue + d); }}
                className="h-11 rounded-xl border border-line bg-white font-fredoka font-bold text-base text-ink hover:bg-brand-tint hover:border-brand-soft active:scale-95 transition-all select-none"
              >
                {d}
              </button>
            ))}
            {['6','7','8','9'].map(d => (
              <button
                key={d}
                type="button"
                onMouseDown={e => { e.preventDefault(); }}
                onClick={() => { if (!flash && inputValue.length < 3) handleChange(inputValue + d); }}
                className="h-11 rounded-xl border border-line bg-white font-fredoka font-bold text-base text-ink hover:bg-brand-tint hover:border-brand-soft active:scale-95 transition-all select-none"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onMouseDown={e => { e.preventDefault(); }}
              onClick={() => { if (!flash) handleChange(inputValue.slice(0, -1)); }}
              className="col-span-2 h-11 rounded-xl border border-line bg-white text-ink-soft hover:bg-red-50 hover:border-red-200 hover:text-red-500 active:scale-95 transition-all select-none flex items-center justify-center text-lg"
            >
              ⌫
            </button>
          </div>
        </div>
      </div>

      {/* Reference table */}
      <ReferenceTable table={table} highlightMultiplier={hint ? blankIdx + 1 : null} />
    </div>
  );
}
