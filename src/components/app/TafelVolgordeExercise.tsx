import { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Trophy, RefreshCw } from 'lucide-react';

export type Direction = 'oplopend' | 'aflopend';
export type Difficulty = 'eenvoudig' | 'moeilijk';

export interface VolgordeProps {
  selectedTables: number[];
  directions: Direction[];
  difficulty: Difficulty;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Chip {
  id: string;
  value: number;
  isTarget: boolean;
  targetStep: number | null; // 0-9 index into the steps array
}

type ChipStatus = 'pending' | 'correct' | 'wrong';

// ─── Sequence generation ──────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateSequence(table: number, direction: Direction, difficulty: Difficulty): Chip[] {
  const steps = direction === 'oplopend'
    ? Array.from({ length: 10 }, (_, i) => (i + 1) * table)
    : Array.from({ length: 10 }, (_, i) => (10 - i) * table);

  const tableMax = table * 10;
  const targetSet = new Set(steps);
  // Track used values globally so no duplicates across all distractor groups
  const usedValues = new Set<number>(steps);

  function pickDistractors(stepIdx: number, count: number): number[] {
    // Distractors stay within the table's range (1..tableMax).
    // Only the LAST step's distractors may go up to tableMax+5,
    // because by then most in-range numbers are already claimed.
    const rangeMax = stepIdx === steps.length - 1 ? tableMax + 5 : tableMax;
    const result: number[] = [];
    const maxTries = count * 40;
    let tries = 0;
    while (result.length < count && tries < maxTries) {
      tries++;
      const v = 1 + Math.floor(Math.random() * rangeMax);
      if (usedValues.has(v)) continue;
      if (difficulty === 'eenvoudig' && targetSet.has(v)) continue;
      result.push(v);
      usedValues.add(v);
    }
    return result;
  }

  const chips: Chip[] = [];
  for (let si = 0; si < steps.length; si++) {
    const count = 2 + Math.floor(Math.random() * 4); // 2–5 distractors per step
    const distractors = pickDistractors(si, count);
    distractors.forEach((v, di) => {
      chips.push({ id: `d-${si}-${di}`, value: v, isTarget: false, targetStep: null });
    });
    chips.push({ id: `t-${si}`, value: steps[si], isTarget: true, targetStep: si });
  }

  // Shuffle all chips so targets aren't predictably at end of each group
  const shuffled = shuffle(chips);

  // Always place the first target at exactly position leadCount (0–3).
  // Remove it from wherever shuffle put it, then re-insert at leadCount.
  const leadCount = Math.floor(Math.random() * 4);
  const firstTargetIdx = shuffled.findIndex(c => c.targetStep === 0);
  const [firstTarget] = shuffled.splice(firstTargetIdx, 1);
  shuffled.splice(leadCount, 0, firstTarget);

  return shuffled;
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
    if ((row === table && col === table) || (highlighted !== null && row === highlighted && col === highlighted)) return '#fbbf24';
    if (inTable || inHighlight) return '#fef3c7';
    return row === col ? '#fef3dc' : '#ffffff';
  }
  function cellColor(row: number, col: number) {
    if (row === highlighted && col === highlighted) return '#78350f';
    if (row === highlighted || col === highlighted) return '#4a3f2e';
    return '#4a3f2e';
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
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm cursor-pointer hover:brightness-125 select-none"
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
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm cursor-pointer hover:brightness-125 select-none"
                >
                  {i}
                </td>
                {AXIS.map(j => (
                  <td
                    key={j}
                    style={{ backgroundColor: cellBg(i, j), color: cellColor(i, j), transition: 'background-color 0.2s' }}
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

// ─── Summary overlay ──────────────────────────────────────────────────────────

function SummaryOverlay({
  table,
  direction,
  wrongClicks,
  elapsedMs,
  onRetry,
  onNew,
}: {
  table: number;
  direction: Direction;
  wrongClicks: number;
  elapsedMs: number;
  onRetry: () => void;
  onNew: () => void;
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
          <h2 className="font-fredoka font-bold text-2xl text-ink">Klaar!</h2>
          <p className={`font-fredoka font-semibold text-lg mt-0.5 ${perfect ? 'text-ok-line' : 'text-brand'}`}>
            {perfect ? 'Foutloos!' : `${wrongClicks} ${wrongClicks === 1 ? 'fout' : 'fouten'}`}
          </p>
        </div>
        <div className="px-6 py-4 border-b border-line grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="font-fredoka font-bold text-2xl text-ink">{table}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">Tafel</p>
          </div>
          <div>
            <p className="font-fredoka font-bold text-2xl text-ink">{timeStr}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">Tijd</p>
          </div>
          <div>
            <p className={`font-fredoka font-bold text-2xl ${wrongClicks === 0 ? 'text-ok-line' : 'text-wrong-line'}`}>{wrongClicks}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">Fouten</p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <button
            onClick={onRetry}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Opnieuw (tafel {table}, {direction})
          </button>
          <button
            onClick={onNew}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Nieuwe tafel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function TafelVolgordeExercise({ selectedTables, directions, difficulty }: VolgordeProps) {
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const dirs = directions.length > 0 ? directions : ['oplopend'] as Direction[];

  function pickRandom<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const [table, setTable] = useState(() => pickRandom(tables));
  const [direction, setDirection] = useState<Direction>(() => pickRandom(dirs));
  const [chips, setChips] = useState<Chip[]>(() => generateSequence(pickRandom(tables), pickRandom(dirs), difficulty));
  const [statuses, setStatuses] = useState<Map<string, ChipStatus>>(() => new Map());
  const [nextTargetStep, setNextTargetStep] = useState(0);
  const [wrongClicks, setWrongClicks] = useState(0);
  const [done, setDone] = useState(false);
  const [startMs, setStartMs] = useState<number | null>(null);
  const [endMs, setEndMs] = useState<number | null>(null);
  const [highlighted, setHighlighted] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const wrongTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Scroll next pending target into center view
  const scrollToNextPending = useCallback((afterStep: number) => {
    const nextChip = chips.find(c => c.isTarget && c.targetStep === afterStep);
    if (!nextChip) return;
    const el = chipRefs.current.get(nextChip.id);
    if (el) {
      requestAnimationFrame(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      });
    }
  }, [chips]);

  function handleChipClick(chip: Chip) {
    if (done) return;
    const currentStatus = statuses.get(chip.id);
    if (currentStatus === 'correct') return;

    const isNextTarget = chip.isTarget && chip.targetStep === nextTargetStep;

    if (isNextTarget) {
      // Start timer on first correct click
      if (startMs === null) setStartMs(Date.now());
      // Correct click
      setStatuses(prev => new Map(prev).set(chip.id, 'correct'));
      const newStep = nextTargetStep + 1;
      setNextTargetStep(newStep);
      if (newStep >= 10) {
        setDone(true);
        setEndMs(Date.now());
      } else {
        scrollToNextPending(newStep);
      }
    } else {
      // Wrong click — flash red then reset
      if (currentStatus === 'wrong') return;
      setWrongClicks(w => w + 1);
      setStatuses(prev => new Map(prev).set(chip.id, 'wrong'));
      const t = setTimeout(() => {
        setStatuses(prev => {
          const next = new Map(prev);
          next.delete(chip.id);
          return next;
        });
        wrongTimers.current.delete(chip.id);
      }, 450);
      wrongTimers.current.set(chip.id, t);
    }
  }

  useEffect(() => {
    // Scroll to the first target chip on mount
    scrollToNextPending(0);
  }, [scrollToNextPending]);

  useEffect(() => {
    return () => {
      wrongTimers.current.forEach(t => clearTimeout(t));
    };
  }, []);

  function startNew(t: number, d: Direction) {
    setTable(t);
    setDirection(d);
    const newChips = generateSequence(t, d, difficulty);
    setChips(newChips);
    setStatuses(new Map());
    setNextTargetStep(0);
    setWrongClicks(0);
    setDone(false);
    setStartMs(null);
    setEndMs(null);
    chipRefs.current.clear();
    wrongTimers.current.forEach(timer => clearTimeout(timer));
    wrongTimers.current.clear();
  }

  function handleRetry() {
    startNew(table, direction);
  }

  function handleNew() {
    const newTable = pickRandom(tables);
    const newDir = pickRandom(dirs);
    startNew(newTable, newDir);
  }

  const steps = direction === 'oplopend'
    ? Array.from({ length: 10 }, (_, i) => (i + 1) * table)
    : Array.from({ length: 10 }, (_, i) => (10 - i) * table);

  function getChipStyle(chip: Chip, status: ChipStatus | undefined): React.CSSProperties & { className?: string } {
    if (status === 'correct') return { backgroundColor: '#d6f0d6', borderColor: '#86efac', color: '#166534' };
    if (status === 'wrong') return { backgroundColor: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' };
    return { backgroundColor: '#ffffff', borderColor: '#e0d4bb', color: '#4a3f2e' };
  }

  return (
    <div className="space-y-3">

      {/* Header: table info + progress */}
      <div className="bg-white border border-line rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="font-fredoka font-bold text-base text-ink">
              Tafel van {table}
              <span className="ml-2 text-sm font-semibold text-ink-soft capitalize">({direction})</span>
            </span>
            <span className="text-xs font-semibold text-ink-soft capitalize">
              Verwarrers: {difficulty}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {wrongClicks > 0 && (
            <span className="text-sm font-bold text-wrong-line">{wrongClicks} {wrongClicks === 1 ? 'fout' : 'fouten'}</span>
          )}
          <div className="flex items-center gap-1.5">
            {steps.map((_, i) => (
              <div
                key={i}
                className="w-2.5 h-2.5 rounded-full transition-colors"
                style={{
                  backgroundColor: i < nextTargetStep ? '#86efac' : i === nextTargetStep ? '#946B29' : '#e0d4bb',
                }}
              />
            ))}
          </div>
          <span className="text-sm font-bold text-ink-soft tabular-nums">{nextTargetStep}/10</span>
        </div>
      </div>

      {/* Horizontal chip scroll */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-3 overflow-hidden">
        <p className="text-xs font-semibold text-ink-soft mb-2.5">
          Klik de getallen van tafel {table} in volgorde ({direction})
        </p>
        <div
          ref={scrollRef}
          className="flex flex-row gap-2 overflow-x-auto pb-2"
          style={{ scrollbarWidth: 'thin', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
        >
          {chips.map(chip => {
            const status = statuses.get(chip.id);
            const style = getChipStyle(chip, status);
            const isNextTarget = chip.isTarget && chip.targetStep === nextTargetStep && !done;
            return (
              <button
                key={chip.id}
                ref={el => {
                  if (el) chipRefs.current.set(chip.id, el);
                  else chipRefs.current.delete(chip.id);
                }}
                onClick={() => handleChipClick(chip)}
                disabled={status === 'correct' || done}
                style={{
                  backgroundColor: style.backgroundColor,
                  borderColor: isNextTarget ? '#946B29' : style.borderColor,
                  color: style.color,
                  boxShadow: isNextTarget ? '0 0 0 2px #946B2940' : undefined,
                  transform: status === 'wrong' ? 'scale(0.95)' : 'scale(1)',
                  transition: 'background-color 0.15s, border-color 0.15s, transform 0.1s, box-shadow 0.15s',
                  flexShrink: 0,
                  minWidth: '3.5rem',
                }}
                className={`h-14 w-14 flex items-center justify-center rounded-xl border-2 font-fredoka font-bold text-lg select-none
                  ${status === 'correct' ? 'cursor-default' : 'cursor-pointer hover:brightness-95 active:scale-95'}
                `}
              >
                {chip.value}
              </button>
            );
          })}
          {/* Spacer so last chip isn't flush against edge */}
          <div className="w-4 flex-shrink-0" />
        </div>
      </div>

      {/* Next target hint */}
      {!done && nextTargetStep < 10 && (
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-semibold text-ink-soft">
            Zoek nu:{' '}
            <span
              className="font-bold text-ink px-1.5 py-0.5 rounded-md text-sm"
              style={{ backgroundColor: '#fef3c7', color: '#78350f' }}
            >
              {steps[nextTargetStep]}
            </span>
          </span>
          <span className="text-xs text-ink-soft">
            (stap {nextTargetStep + 1} van 10)
          </span>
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

      {/* Done overlay */}
      {done && (
        <SummaryOverlay
          table={table}
          direction={direction}
          wrongClicks={wrongClicks}
          elapsedMs={startMs ? (endMs ?? Date.now()) - startMs : 0}
          onRetry={handleRetry}
          onNew={handleNew}
        />
      )}
    </div>
  );
}
