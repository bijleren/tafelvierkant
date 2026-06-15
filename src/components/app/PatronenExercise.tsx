import { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, RefreshCw, Trophy } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';

export interface PatronenProps {
  selectedTables: number[];
  onCorrect?: () => void;
}

// ─── Reference table ──────────────────────────────────────────────────────────

const TABLE_PX = 418;
const AXIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function ReferenceTable({
  table,
  highlighted,
  onHighlight,
}: {
  table: number;
  highlighted: number | null;
  onHighlight: (t: number) => void;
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

  function headerBg(n: number) {
    if (n === table) return '#5c3a10';
    if (n === highlighted) return '#5c3a10';
    return '#946B29';
  }
  function cellBg(row: number, col: number) {
    const inTable = row === table || col === table;
    const inHighlight = row === highlighted || col === highlighted;
    const isCornerTable = row === table && col === table;
    const isCornerHighlight = highlighted !== null && row === highlighted && col === highlighted;
    if (isCornerTable || isCornerHighlight) return '#fbbf24';
    if (inTable || inHighlight) return '#fef3c7';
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
                <td
                  key={j}
                  onClick={() => onHighlight(j)}
                  style={{ backgroundColor: headerBg(j), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm cursor-pointer select-none"
                >
                  {j}
                </td>
              ))}
            </tr>
            {AXIS.map(i => (
              <tr key={i}>
                <td
                  onClick={() => onHighlight(i)}
                  style={{ backgroundColor: headerBg(i), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm cursor-pointer select-none"
                >
                  {i}
                </td>
                {AXIS.map(j => (
                  <td
                    key={j}
                    style={{ backgroundColor: cellBg(i, j), transition: 'background-color 0.2s' }}
                    className="w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka font-semibold text-sm leading-none text-ink"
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

// ─── Input cell ───────────────────────────────────────────────────────────────

interface InputCellProps {
  idx: number;
  multiplier: number;
  value: string;
  confirmed: boolean;
  active: boolean;
  ghost: string | null;
  onChange: (v: string) => void;
  onFocus: () => void;
  inputRef: (el: HTMLInputElement | null) => void;
}

function InputCell({ multiplier, value, confirmed, active, ghost, onChange, onFocus, inputRef }: InputCellProps) {
  const borderColor = confirmed ? '#86efac' : active ? '#946B29' : '#e0d4bb';
  const bg = confirmed ? '#f0fdf4' : active ? '#fffbf5' : '#ffffff';
  const textColor = confirmed ? '#166534' : '#4a3f2e';

  return (
    <div
      className="relative flex items-center rounded-xl transition-all overflow-hidden"
      style={{
        width: '100%',
        height: '2.75rem',
        border: `2px solid ${borderColor}`,
        backgroundColor: bg,
        boxShadow: active ? '0 0 0 3px rgba(148,107,41,0.15)' : confirmed ? '0 0 0 3px rgba(134,239,172,0.3)' : 'none',
        transition: 'border-color 0.15s, background-color 0.15s, box-shadow 0.15s',
      }}
    >
      {/* Visual display layer — always rendered on top of the invisible input */}
      <div className="absolute inset-0 flex items-center justify-end pr-2 pointer-events-none select-none">
        {confirmed ? (
          <span className="font-fredoka font-bold text-xl" style={{ color: textColor }}>{value}</span>
        ) : (value || ghost) ? (
          <span className="font-fredoka font-bold text-xl flex items-baseline">
            {value && <span style={{ color: textColor }}>{value}</span>}
            {/* Ghost units digit stays visible while student hasn't yet typed it */}
            {ghost && !confirmed && (
              <span style={{ color: '#c4b59a', opacity: 0.85 }}>{ghost}</span>
            )}
          </span>
        ) : (
          /* ×multiplier placeholder when completely empty */
          <span className="font-fredoka font-semibold text-sm" style={{ color: '#c4b59a' }}>×{multiplier}</span>
        )}
      </div>
      {/* Invisible input — captures keystrokes and caret position */}
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        value={value}
        readOnly={confirmed}
        onFocus={onFocus}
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
        className="w-full h-full bg-transparent outline-none caret-brand"
        style={{ color: 'transparent', caretColor: '#946B29' }}
        tabIndex={active ? 0 : -1}
        aria-label={`${multiplier} maal`}
      />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function PatronenExercise({ selectedTables, onCorrect }: PatronenProps) {
  const { t } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];

  function pickRandom<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const [table, setTable] = useState(() => pickRandom(tables));
  const [inputs, setInputs] = useState<string[]>(Array(10).fill(''));
  const [confirmed, setConfirmed] = useState<boolean[]>(Array(10).fill(false));
  const [activeIdx, setActiveIdx] = useState(0);
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [startMs] = useState(() => Date.now());
  const [endMs, setEndMs] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const countdownRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>(Array(10).fill(null));
  const confirmTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const answers = AXIS.map(m => m * table);
  const isEven = table % 2 === 0;

  // Ghost: for even tables, position j (5-9) shows ones digit of answers[j]
  // once position j-5 is confirmed and inputs[j] is empty
  function getGhost(j: number): string | null {
    if (!isEven) return null;
    if (j < 5) return null;
    if (!confirmed[j - 5]) return null;
    if (confirmed[j]) return null;
    return String(answers[j] % 10);
  }

  const focusField = useCallback((idx: number) => {
    setTimeout(() => {
      inputRefs.current[idx]?.focus();
    }, 30);
  }, []);

  useEffect(() => {
    focusField(0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Drive NumPad: update the active input value
  function handleNumPadChange(v: string) {
    if (done) return;
    handleChange(activeIdx, v);
  }

  function handleChange(idx: number, v: string) {
    if (confirmed[idx] || done) return;
    const cleaned = v.replace(/\D/g, '').slice(0, 3);
    const newInputs = [...inputs];
    newInputs[idx] = cleaned;
    setInputs(newInputs);

    // Check if the value is correct
    if (parseInt(cleaned, 10) === answers[idx]) {
      const newConfirmed = [...confirmed];
      newConfirmed[idx] = true;
      setConfirmed(newConfirmed);
      onCorrect?.();

      const allDone = newConfirmed.every(Boolean);
      if (allDone) {
        setDone(true);
        setEndMs(Date.now());
        setCountdown(3);
      } else {
        // Find next unconfirmed
        const next = newConfirmed.findIndex((c, i) => !c && i > idx) ?? -1;
        if (next !== -1) {
          setActiveIdx(next);
          focusField(next);
        }
      }
    }
  }

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) { startNew(pickRandom(tables)); return; }
    countdownRef.current = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000);
    return () => { if (countdownRef.current) clearTimeout(countdownRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  function startNew(t: number) {
    if (countdownRef.current) { clearTimeout(countdownRef.current); countdownRef.current = null; }
    setCountdown(null);
    setTable(t);
    setInputs(Array(10).fill(''));
    setConfirmed(Array(10).fill(false));
    setActiveIdx(0);
    setDone(false);
    setEndMs(null);
    confirmTimers.current.forEach(clearTimeout);
    confirmTimers.current = [];
    setTimeout(() => focusField(0), 50);
  }

  function handleRetry() { startNew(table); }
  function handleNext() { startNew(pickRandom(tables)); }

  const numPadValue = inputs[activeIdx] ?? '';

  const secs = Math.round(((endMs ?? Date.now()) - startMs) / 1000);
  const mins = Math.floor(secs / 60);
  const timeStr = mins > 0 ? `${mins}m ${secs % 60}s` : `${secs}s`;

  const confirmedCount = confirmed.filter(Boolean).length;

  return (
    <div className="space-y-3">

      {/* Header */}
      <div className="bg-white border border-line rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3">
        <div>
          <span className="font-fredoka font-bold text-base text-ink">{t('exercise.tableOf')} {table}</span>
          {isEven && (
            <span className="ml-2 text-xs font-semibold px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
              {t('exercise.patronenPatternActive')}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-ink-soft tabular-nums">{confirmedCount}/10</span>
          <div className="flex gap-0.5">
            {Array(10).fill(0).map((_, i) => (
              <div key={i} className="w-2 h-2 rounded-full transition-colors" style={{
                backgroundColor: confirmed[i] ? '#86efac' : i === activeIdx && !done ? '#946B29' : '#e0d4bb',
              }} />
            ))}
          </div>
        </div>
      </div>

      {/* Inputs (left) + NumPad (right) — each 50% */}
      <div className="flex gap-3 items-start">

        {/* Two rows of inputs */}
        <div className="w-1/2 bg-white border border-line rounded-2xl shadow-sm p-3 space-y-2">
          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map(i => (
              <InputCell
                key={i}
                idx={i}
                multiplier={i + 1}
                value={inputs[i]}
                confirmed={confirmed[i]}
                active={activeIdx === i && !done}
                ghost={getGhost(i)}
                onChange={v => handleChange(i, v)}
                onFocus={() => { if (!confirmed[i] && !done) setActiveIdx(i); }}
                inputRef={el => { inputRefs.current[i] = el; }}
              />
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[5, 6, 7, 8, 9].map(i => (
              <InputCell
                key={i}
                idx={i}
                multiplier={i + 1}
                value={inputs[i]}
                confirmed={confirmed[i]}
                active={activeIdx === i && !done}
                ghost={getGhost(i)}
                onChange={v => handleChange(i, v)}
                onFocus={() => { if (!confirmed[i] && !done) setActiveIdx(i); }}
                inputRef={el => { inputRefs.current[i] = el; }}
              />
            ))}
          </div>
        </div>

        {/* NumPad */}
        {!done && (
          <div className="w-1/2 bg-white border border-line rounded-2xl shadow-sm p-2.5">
            <div className="grid grid-cols-6 gap-1.5">
              {['0','1','2','3','4','5'].map(d => (
                <button
                  key={d}
                  type="button"
                  onMouseDown={e => { e.preventDefault(); }}
                  onClick={() => {
                    if (numPadValue.length < 3) handleNumPadChange(numPadValue + d);
                  }}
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
                  onClick={() => {
                    if (numPadValue.length < 3) handleNumPadChange(numPadValue + d);
                  }}
                  className="h-11 rounded-xl border border-line bg-white font-fredoka font-bold text-base text-ink hover:bg-brand-tint hover:border-brand-soft active:scale-95 transition-all select-none"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onMouseDown={e => { e.preventDefault(); }}
                onClick={() => handleNumPadChange(numPadValue.slice(0, -1))}
                className="col-span-2 h-11 rounded-xl border border-line bg-white text-ink-soft hover:bg-red-50 hover:border-red-200 hover:text-red-500 active:scale-95 transition-all select-none flex items-center justify-center text-lg"
              >
                ⌫
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Done banner */}
      {done && (
        <div className="bg-white border-2 border-correct-line rounded-2xl shadow-sm p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-green-50 border border-green-200 flex items-center justify-center flex-shrink-0">
              <Trophy className="w-6 h-6 text-correct-line" />
            </div>
            <div>
              <p className="font-fredoka font-bold text-lg text-ink">{t('exercise.done')}</p>
              <p className="text-sm font-semibold text-ink-soft">
                {t('exercise.tableOf')} {table} {t('exercise.patronenCompletedIn')} {timeStr}
              </p>
            </div>
          </div>
          <div className="flex gap-2.5">
            <button
              onClick={handleRetry}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white hover:bg-brand-tint border border-line text-ink font-fredoka font-semibold text-sm rounded-xl transition-colors"
            >
              <RotateCcw className="w-4 h-4" /> {t('exercise.retry')}
            </button>
            <button
              onClick={handleNext}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-white font-fredoka font-bold text-sm rounded-xl transition-colors shadow-sm ${
                countdown !== null ? 'bg-ok-line hover:bg-green-700' : 'bg-brand hover:bg-brand-dark'
              }`}
            >
              <RefreshCw className="w-4 h-4" />
              {countdown !== null ? countdown : t('exercise.newTable')}
            </button>
          </div>
        </div>
      )}

      {/* Reference table */}
      <div className="space-y-1.5">
        <ReferenceTable
          table={table}
          highlighted={highlighted}
          onHighlight={n => setHighlighted(prev => prev === n ? null : n)}
        />
        <p className="text-xs font-semibold text-ink-soft px-1">
          {t('exercise.tableOf')} {table} {t('exercise.patronenTableNote')}
        </p>
      </div>
    </div>
  );
}
