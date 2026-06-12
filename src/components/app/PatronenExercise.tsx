import { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, RefreshCw, Trophy } from 'lucide-react';

export interface PatronenProps {
  selectedTables: number[];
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

function InputCell({ idx, multiplier, value, confirmed, active, ghost, onChange, onFocus, inputRef }: InputCellProps) {
  const borderColor = confirmed ? '#86efac' : active ? '#946B29' : '#e0d4bb';
  const bg = confirmed ? '#f0fdf4' : active ? '#fffbf5' : '#ffffff';
  const textColor = confirmed ? '#166534' : '#4a3f2e';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className="relative flex items-center justify-center rounded-xl transition-all"
        style={{
          width: '100%',
          aspectRatio: '1',
          border: `2px solid ${borderColor}`,
          backgroundColor: bg,
          boxShadow: active ? '0 0 0 3px rgba(148,107,41,0.15)' : confirmed ? '0 0 0 3px rgba(134,239,172,0.3)' : 'none',
          transition: 'border-color 0.15s, background-color 0.15s, box-shadow 0.15s',
        }}
      >
        {/* Ghost digit overlay — visible when empty and not confirmed */}
        {ghost && !value && !confirmed && (
          <span
            className="absolute inset-0 flex items-center justify-center font-fredoka font-bold text-xl pointer-events-none select-none"
            style={{ color: '#c4b59a', opacity: 0.7 }}
          >
            {ghost}
          </span>
        )}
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
          className="w-full h-full bg-transparent text-center font-fredoka font-bold text-xl outline-none caret-brand"
          style={{ color: textColor, lineHeight: 1 }}
          tabIndex={active ? 0 : -1}
          aria-label={`${multiplier} maal`}
        />
      </div>
      <span className="text-[11px] font-bold text-ink-soft select-none">×{multiplier}</span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function PatronenExercise({ selectedTables }: PatronenProps) {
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
    if (inputs[j] || confirmed[j]) return null;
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

      const allDone = newConfirmed.every(Boolean);
      if (allDone) {
        setDone(true);
        setEndMs(Date.now());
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

  function startNew(t: number) {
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
          <span className="font-fredoka font-bold text-base text-ink">Tafel van {table}</span>
          {isEven && (
            <span className="ml-2 text-xs font-semibold px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
              patroon actief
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

      {/* Input grid */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-4">

        {/* Pattern hint for even tables */}
        {isEven && (
          <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            <span className="text-amber-600 text-sm mt-0.5">✦</span>
            <p className="text-xs font-semibold text-amber-800 leading-relaxed">
              Patroon: de laatste cijfers van rij 1 en rij 2 zijn hetzelfde. Zodra je het goed hebt, zie je alvast een grijs cijfer in de rij eronder.
            </p>
          </div>
        )}

        {/* Row 1: ×1 – ×5 */}
        <div className="space-y-1">
          <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">Rij 1 — ×1 t/m ×5</p>
          <div className="grid grid-cols-5 gap-2">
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
        </div>

        {/* Divider with pattern arrow for even tables */}
        <div className="relative flex items-center gap-3">
          <div className="flex-1 h-px bg-line" />
          {isEven && (
            <span className="text-[11px] font-bold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 flex-shrink-0">
              ↕ zelfde laatste cijfer
            </span>
          )}
          <div className="flex-1 h-px bg-line" />
        </div>

        {/* Row 2: ×6 – ×10 */}
        <div className="space-y-1">
          <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">Rij 2 — ×6 t/m ×10</p>
          <div className="grid grid-cols-5 gap-2">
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
      </div>

      {/* NumPad */}
      {!done && (
        <div className="bg-white border border-line rounded-2xl shadow-sm p-3 space-y-2">
          <p className="text-xs font-semibold text-ink-soft">
            {table} × {activeIdx + 1} = <span className="font-bold text-ink">?</span>
          </p>
          <div className="flex gap-1.5">
            {['1','2','3','4','5','6','7','8','9','0'].map(d => (
              <button
                key={d}
                type="button"
                onMouseDown={e => { e.preventDefault(); }}
                onClick={() => {
                  if (numPadValue.length < 3) handleNumPadChange(numPadValue + d);
                }}
                className="flex-1 h-11 rounded-xl border border-line bg-white font-fredoka font-bold text-base text-ink hover:bg-brand-tint hover:border-brand-soft active:scale-95 transition-all select-none"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onMouseDown={e => { e.preventDefault(); }}
              onClick={() => handleNumPadChange(numPadValue.slice(0, -1))}
              className="w-11 h-11 rounded-xl border border-line bg-white text-ink-soft hover:bg-red-50 hover:border-red-200 hover:text-red-500 active:scale-95 transition-all select-none flex items-center justify-center text-lg"
            >
              ⌫
            </button>
          </div>
        </div>
      )}

      {/* Done banner */}
      {done && (
        <div className="bg-white border-2 border-correct-line rounded-2xl shadow-sm p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-green-50 border border-green-200 flex items-center justify-center flex-shrink-0">
              <Trophy className="w-6 h-6 text-correct-line" />
            </div>
            <div>
              <p className="font-fredoka font-bold text-lg text-ink">Klaar!</p>
              <p className="text-sm font-semibold text-ink-soft">
                Tafel van {table} voltooid in {timeStr}
              </p>
            </div>
          </div>
          <div className="flex gap-2.5">
            <button
              onClick={handleRetry}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white hover:bg-brand-tint border border-line text-ink font-fredoka font-semibold text-sm rounded-xl transition-colors"
            >
              <RotateCcw className="w-4 h-4" /> Opnieuw
            </button>
            <button
              onClick={handleNext}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-sm rounded-xl transition-colors shadow-sm"
            >
              <RefreshCw className="w-4 h-4" /> Nieuwe tafel
            </button>
          </div>
        </div>
      )}

      {/* Reference table */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-ink-soft px-1">
          Tafel van {table} is al gemarkeerd — klik op een as om een andere tafel te vergelijken
        </p>
        <ReferenceTable
          table={table}
          highlighted={highlighted}
          onHighlight={n => setHighlighted(prev => prev === n ? null : n)}
        />
      </div>
    </div>
  );
}
