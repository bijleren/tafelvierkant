import { useState, useRef, useEffect } from 'react';
import { RotateCcw, Trophy, RefreshCw } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';

export type Direction = 'oplopend' | 'aflopend';
export type Difficulty = 'eenvoudig' | 'moeilijk';

export interface VolgordeProps {
  selectedTables: number[];
  directions: Direction[];
  difficulty: Difficulty;
  onCorrect?: () => void;
  onMistake?: () => void;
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
    ? Array.from({ length: 11 }, (_, i) => i * table)
    : Array.from({ length: 11 }, (_, i) => (10 - i) * table);

  const tableMax = table * 10;
  const targetSet = new Set(steps);
  const usedValues = new Set<number>(steps);

  function pickDistractors(slotIdx: number, count: number): number[] {
    const rangeMax = slotIdx >= steps.length - 2 ? tableMax + 5 : tableMax;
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
    return shuffle(result);
  }

  // Layout: T0 [distractors] T1 [distractors] T2 ... T9
  // Targets are always in strict order. Distractors only fill the gaps between them.
  const chips: Chip[] = [];
  for (let si = 0; si < steps.length; si++) {
    chips.push({ id: `t-${si}`, value: steps[si], isTarget: true, targetStep: si });
    if (si < steps.length - 1) {
      const count = Math.floor(Math.random() * 7); // 0–6 distractors between consecutive targets
      pickDistractors(si, count).forEach((v, di) => {
        chips.push({ id: `d-${si}-${di}`, value: v, isTarget: false, targetStep: null });
      });
    }
  }

  return chips;
}

// ─── Reference table ──────────────────────────────────────────────────────────

const TABLE_PX = 418;
const AXIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function ReferenceTable({
  table,
  stepMultiplier,
}: {
  table: number;
  stepMultiplier: number | null;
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
    return n === table ? '#5c3a10' : '#946B29';
  }
  function cellBg(row: number, col: number) {
    const inTable = row === table || col === table;
    // Highlight only the specific step cell within the active table's row/column
    const isStep = stepMultiplier !== null &&
      ((row === table && col === stepMultiplier) || (row === stepMultiplier && col === table));
    if (isStep) return '#fbbf24';
    if (inTable) return '#fef3c7';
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

// ─── Summary overlay ──────────────────────────────────────────────────────────

function SummaryOverlay({
  table,
  direction,
  wrongClicks,
  elapsedMs,
  onRetry,
  onNew,
  t,
}: {
  table: number;
  direction: Direction;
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
            <p className="font-fredoka font-bold text-2xl text-ink">{table}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.volgordeTable')}</p>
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
          <button
            onClick={onRetry}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            {`${t('exercise.retry')} (${t('exercise.volgordeTable').toLowerCase()} ${table}, ${direction})`}
          </button>
          <button
            onClick={onNew}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            {t('exercise.newTable')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function TafelVolgordeExercise({ selectedTables, directions, difficulty, onCorrect, onMistake }: VolgordeProps) {
  const { t } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const dirs = directions.length > 0 ? directions : ['oplopend'] as Direction[];

  function pickRandom<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Compute initial table + direction once so both state and chips use the same values
  const initial = useRef({ table: pickRandom(tables), direction: pickRandom(dirs) as Direction });
  const [table, setTable] = useState(initial.current.table);
  const [direction, setDirection] = useState<Direction>(initial.current.direction);
  const [chips, setChips] = useState<Chip[]>(() => generateSequence(initial.current.table, initial.current.direction, difficulty));
  const [statuses, setStatuses] = useState<Map<string, ChipStatus>>(() => new Map());
  const [nextTargetStep, setNextTargetStep] = useState(0);
  const [wrongClicks, setWrongClicks] = useState(0);
  const [done, setDone] = useState(false);
  const [startMs, setStartMs] = useState<number | null>(null);
  const [endMs, setEndMs] = useState<number | null>(null);
  const [stepMultiplier, setStepMultiplier] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const wrongTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  function handleChipClick(chip: Chip) {
    if (done) return;
    const currentStatus = statuses.get(chip.id);
    if (currentStatus === 'correct') return;

    // Highlight the step cell within the active table
    if (table > 0) {
      const mult = chip.value / table;
      if (Number.isInteger(mult) && mult >= 1 && mult <= 10) setStepMultiplier(mult);
    }

    const isNextTarget = chip.isTarget && chip.targetStep === nextTargetStep;

    if (isNextTarget) {
      // Start timer on first correct click
      if (startMs === null) setStartMs(Date.now());
      // Correct click
      setStatuses(prev => new Map(prev).set(chip.id, 'correct'));
      onCorrect?.();
      const newStep = nextTargetStep + 1;
      setNextTargetStep(newStep);
      if (newStep >= 11) {
        setDone(true);
        setEndMs(Date.now());
      }
    } else {
      // Wrong click — flash red then reset
      if (currentStatus === 'wrong') return;
      setWrongClicks(w => w + 1);
      onMistake?.();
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
    setStepMultiplier(null);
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
    ? Array.from({ length: 11 }, (_, i) => i * table)
    : Array.from({ length: 11 }, (_, i) => (10 - i) * table);

  // Before the first correct click, highlight step-0 chip and grey the rest
  const awaitingStart = nextTargetStep === 0 && !done;

  function getChipStyle(chip: Chip, status: ChipStatus | undefined): { style: React.CSSProperties; pulse: boolean } {
    if (status === 'correct') return { style: { backgroundColor: '#d6f0d6', borderColor: '#86efac', color: '#166534' }, pulse: false };
    if (status === 'wrong') return { style: { backgroundColor: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' }, pulse: false };
    if (awaitingStart) {
      if (chip.targetStep === 0) {
        return { style: { backgroundColor: '#dcfce7', borderColor: '#4ade80', color: '#166534' }, pulse: true };
      }
      return { style: { backgroundColor: '#f3f0eb', borderColor: '#d4cfc5', color: '#b0a898' }, pulse: false };
    }
    return { style: { backgroundColor: '#ffffff', borderColor: '#e0d4bb', color: '#4a3f2e' }, pulse: false };
  }

  return (
    <div className="space-y-3">

      {/* Header: table info + progress */}
      <div className="bg-white border border-line rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="font-fredoka font-bold text-base text-ink">
              {`${t('exercise.tableOf')} ${table}`}
              <span className="ml-2 text-sm font-semibold text-ink-soft capitalize">({direction})</span>
            </span>
            <span className="text-xs font-semibold text-ink-soft capitalize">
              {`${t('exercise.volgordeDistr')} ${difficulty}`}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {wrongClicks > 0 && (
            <span className="text-sm font-bold text-wrong-line">{`${wrongClicks} ${wrongClicks === 1 ? t('exercise.volgordeFaultSg') : t('exercise.volgordeFaultPl')}`}</span>
          )}
          <div className="flex items-center gap-1.5">
            {Array(11).fill(0).map((_, i) => (
              <div
                key={i}
                className="w-2.5 h-2.5 rounded-full transition-colors"
                style={{
                  backgroundColor: i < nextTargetStep ? '#86efac' : i === nextTargetStep ? '#946B29' : '#e0d4bb',
                }}
              />
            ))}
          </div>
          <span className="text-sm font-bold text-ink-soft tabular-nums">{nextTargetStep}/11</span>
        </div>
      </div>

      {/* Horizontal chip scroll */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-3 overflow-hidden">
        <p className="text-xs font-semibold text-ink-soft mb-2.5">
          {`${t('exercise.volgordeClickInstruction')} ${table} ${t('exercise.volgordeInOrder')} (${direction})`}
        </p>
        <div
          ref={scrollRef}
          className="flex flex-row gap-2 overflow-x-auto pb-2"
          style={{ scrollbarWidth: 'thin', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
        >
          {chips.map(chip => {
            const status = statuses.get(chip.id);
            const { style, pulse } = getChipStyle(chip, status);
            const isGreyed = awaitingStart && chip.targetStep !== 0 && status !== 'wrong';
            return (
              <button
                key={chip.id}
                ref={el => {
                  if (el) chipRefs.current.set(chip.id, el);
                  else chipRefs.current.delete(chip.id);
                }}
                onClick={() => handleChipClick(chip)}
                disabled={status === 'correct' || done || (isGreyed)}
                style={{
                  backgroundColor: style.backgroundColor,
                  borderColor: style.borderColor,
                  color: style.color,
                  transform: status === 'wrong' ? 'scale(0.95)' : 'scale(1)',
                  transition: 'background-color 0.15s, border-color 0.15s, transform 0.1s, box-shadow 0.15s',
                  flexShrink: 0,
                  minWidth: '3.5rem',
                }}
                className={`h-14 w-14 flex items-center justify-center rounded-xl border-2 font-fredoka font-bold text-lg select-none
                  ${status === 'correct' || isGreyed ? 'cursor-default' : 'cursor-pointer hover:brightness-95 active:scale-95'}
                  ${pulse ? 'animate-pulse' : ''}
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

      {/* Reference table */}
      <div className="space-y-1.5">
        <ReferenceTable
          table={table}
          stepMultiplier={stepMultiplier}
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
          t={t}
        />
      )}
    </div>
  );
}
