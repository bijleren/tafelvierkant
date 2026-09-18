import { useState, useRef, useEffect, useCallback } from 'react';
import {
  DndContext, PointerSensor, useSensor, useSensors,
  useDraggable, useDroppable,
  type DragEndEvent,
} from '@dnd-kit/core';
import { RotateCcw, RefreshCw, Trophy, Check, X, Eye, EyeOff } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';

export interface SorteerProps {
  selectedTables: number[];
  onCorrect?: () => void;
  onMistake?: () => void;
}

const AXIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TABLE_PX = 418;

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Shared table square ─────────────────────────────────────────────────────

function TableSquare({ highlightTable }: { highlightTable?: number }) {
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
    return n === highlightTable ? '#5c3a10' : '#946B29';
  }
  function cellBg(row: number, col: number) {
    if (highlightTable !== undefined) {
      const inTable = row === highlightTable || col === highlightTable;
      if (inTable) return '#fef3c7';
    }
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

// ─── Draggable tile ───────────────────────────────────────────────────────────

function DraggableTile({ id, value }: { id: string; value: number }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, opacity: isDragging ? 0.4 : 1 }}
      {...attributes}
      {...listeners}
      className="h-12 w-12 flex items-center justify-center rounded-xl border-2 border-[#e0d4bb] bg-white font-fredoka font-bold text-base text-ink select-none transition-colors cursor-grab active:cursor-grabbing flex-shrink-0 touch-none"
    >
      {value}
    </div>
  );
}

// ─── Droppable zone ───────────────────────────────────────────────────────────

function DroppableZone({ id, children, className, highlight }: { id: string; children: React.ReactNode; className?: string; highlight?: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={className}
      style={{ outline: isOver || highlight ? '2px dashed #946B29' : '2px dashed transparent', outlineOffset: '2px', transition: 'outline-color 0.15s' }}
    >
      {children}
    </div>
  );
}

// ─── Summary overlay ──────────────────────────────────────────────────────────

function SummaryOverlay({ correct, wrong, elapsedMs, onRetry, onNew, t }: {
  correct: number; wrong: number; elapsedMs: number; onRetry: () => void; onNew: () => void; t: (key: string) => string;
}) {
  const secs = Math.round(elapsedMs / 1000);
  const mins = Math.floor(secs / 60);
  const timeStr = mins > 0 ? `${mins}m ${secs % 60}s` : `${secs}s`;
  const total = correct + wrong;
  const perfect = wrong === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden animate-slide-up">
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white border border-brand-soft flex items-center justify-center shadow-sm mx-auto mb-3">
            <Trophy className="w-7 h-7 text-brand" />
          </div>
          <h2 className="font-fredoka font-bold text-2xl text-ink">{t('exercise.done')}</h2>
          <p className={`font-fredoka font-semibold text-lg mt-0.5 ${perfect ? 'text-ok-line' : 'text-brand'}`}>
            {perfect ? t('exercise.flawless') : `${correct}/${total}`}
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

// ─── Exercise 1: SorteerVolgorde — drag scrambled multiples into left-to-right order ─

export function SorteerVolgordeExercise({ selectedTables, onCorrect, onMistake }: SorteerProps) {
  const { t } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const [table, setTable] = useState(() => pickRandom(tables));
  const [round, setRound] = useState(0);

  const correctOrder = AXIS.map(m => m * table);
  const [scrambled, setScrambled] = useState(() => shuffle(correctOrder));
  const [placed, setPlaced] = useState<(number | null)[]>(Array(10).fill(null));
  const [feedback, setFeedback] = useState<('correct' | 'wrong' | null)[]>(Array(10).fill(null));
  const [done, setDone] = useState(false);
  const [startMs] = useState(() => Date.now());
  const [endMs, setEndMs] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const firstEmpty = placed.findIndex(p => p === null);

  function handleDragEnd(e: DragEndEvent) {
    const dragId = String(e.active.id);
    const dragIdx = parseInt(dragId.replace('tile-', ''), 10);
    const dropId = String(e.over?.id ?? '');
    if (!dropId.startsWith('slot-')) return;
    const slotIdx = parseInt(dropId.replace('slot-', ''), 10);
    if (placed[slotIdx] !== null) return;

    const value = scrambled[dragIdx];
    const isCorrect = value === correctOrder[slotIdx];

    const newPlaced = [...placed];
    newPlaced[slotIdx] = value;
    setPlaced(newPlaced);

    const newFeedback = [...feedback];
    newFeedback[slotIdx] = isCorrect ? 'correct' : 'wrong';
    setFeedback(newFeedback);

    const newScrambled = scrambled.filter((_, i) => i !== dragIdx);
    setScrambled(newScrambled);

    if (isCorrect) {
      setCorrectCount(c => c + 1);
      onCorrect?.();
      if (newPlaced.every(p => p !== null)) {
        setDone(true);
        setEndMs(Date.now());
      }
    } else {
      setWrongCount(w => w + 1);
      onMistake?.();
      feedbackTimer.current = setTimeout(() => {
        setPlaced(prev => {
          const np = [...prev];
          np[slotIdx] = null;
          return np;
        });
        setFeedback(prev => {
          const nf = [...prev];
          nf[slotIdx] = null;
          return nf;
        });
        setScrambled(prev => [...prev, value]);
      }, 800);
    }
  }

  function startRound(t: number) {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setTable(t);
    const order = AXIS.map(m => m * t);
    setScrambled(shuffle(order));
    setPlaced(Array(10).fill(null));
    setFeedback(Array(10).fill(null));
    setDone(false);
    setEndMs(null);
    setCorrectCount(0);
    setWrongCount(0);
    setRound(r => r + 1);
  }

  function retry() { startRound(table); }
  function newTable() { startRound(pickRandom(tables)); }

  useEffect(() => {
    return () => { if (feedbackTimer.current) clearTimeout(feedbackTimer.current); };
  }, []);

  const elapsedMs = (endMs ?? Date.now()) - startMs;

  return (
    <div className="space-y-3">
      <div className="bg-brand-tint border border-brand-soft rounded-2xl px-4 py-3">
        <p className="text-sm text-ink leading-snug">{t('exercise.sorteerOrderInstruction')}</p>
      </div>

      <div className="bg-white border border-line rounded-2xl shadow-sm p-4">
        <p className="text-xs font-semibold text-ink-soft mb-2 text-center">{t('exercise.sorteerDragHere')}</p>
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex gap-2 justify-center min-h-[3.5rem]">
            {placed.map((val, i) => (
              <DroppableZone key={`slot-${i}`} id={`slot-${i}`} highlight={i === firstEmpty}>
                <div className="h-12 w-12 flex items-center justify-center rounded-xl border-2 transition-colors"
                  style={{
                    borderColor: feedback[i] === 'correct' ? '#86efac' : feedback[i] === 'wrong' ? '#ef4444' : val === null ? '#e0d4bb' : '#946B29',
                    backgroundColor: feedback[i] === 'correct' ? '#d6f0d6' : feedback[i] === 'wrong' ? '#f7d9d2' : val === null ? '#faf8f4' : '#fffbf5',
                  }}>
                  {val !== null && (
                    <span className="font-fredoka font-bold text-base"
                      style={{ color: feedback[i] === 'correct' ? '#166534' : feedback[i] === 'wrong' ? '#991b1b' : '#4a3f2e' }}>
                      {val}
                    </span>
                  )}
                  {val === null && (
                    <span className="text-xs font-semibold text-ink-soft/40">{i + 1}</span>
                  )}
                </div>
              </DroppableZone>
            ))}
          </div>

          {scrambled.length > 0 && !done && (
            <div className="mt-4 pt-3 border-t border-line">
              <p className="text-xs font-semibold text-ink-soft mb-2 text-center">{t('exercise.sorteerDragFrom')}</p>
              <div className="flex gap-2 justify-center flex-wrap">
                {scrambled.map((val, i) => (
                  <DraggableTile key={`tile-${i}`} id={`tile-${i}`} value={val} />
                ))}
              </div>
            </div>
          )}
        </DndContext>
      </div>

      <div className="flex justify-center gap-2.5">
        <button onClick={retry}
          className="flex items-center gap-2 px-5 py-2.5 bg-white border border-line text-brand-dark font-fredoka font-semibold text-sm rounded-xl shadow-sm hover:bg-brand-tint transition-colors">
          <RotateCcw className="w-4 h-4" /> {t('exercise.retry')}
        </button>
        <button onClick={newTable}
          className="flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-sm rounded-xl shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4" /> {t('exercise.newTable')}
        </button>
      </div>

      <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
        <p className="text-xs font-semibold text-ink-soft mb-2 text-center">
          {t('exercise.tableOf')} {table}
        </p>
        <TableSquare highlightTable={table} />
      </div>

      {done && (
        <SummaryOverlay key={`summary-${round}`} correct={correctCount} wrong={wrongCount} elapsedMs={elapsedMs} onRetry={retry} onNew={newTable} t={t} />
      )}
    </div>
  );
}

// ─── Exercise 2: SorteerThuis — sort numbers into "belongs to table" vs "not" ──

export function SorteerThuisExercise({ selectedTables, onCorrect, onMistake }: SorteerProps) {
  const { t } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const [table, setTable] = useState(() => pickRandom(tables));
  const [round, setRound] = useState(0);

  const tableProducts = new Set(AXIS.map(m => m * table));
  const allProducts = new Set<number>();
  for (const r of AXIS) for (const c of AXIS) allProducts.add(r * c);

  function generateRound() {
    const inTable = shuffle([...tableProducts]).slice(0, 5);
    const notInTable = shuffle([...allProducts].filter(p => !tableProducts.has(p))).slice(0, 5);
    return shuffle([...inTable, ...notInTable]);
  }

  const [items, setItems] = useState(() => generateRound());
  const [placed, setPlaced] = useState<Record<number, 'yes' | 'no' | null>>({});
  const [feedback, setFeedback] = useState<Record<number, 'correct' | 'wrong' | null>>({});
  const [done, setDone] = useState(false);
  const [startMs] = useState(() => Date.now());
  const [endMs, setEndMs] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const feedbackTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const remaining = items.filter(v => placed[v] == null);

  function handleDragEnd(e: DragEndEvent) {
    const value = parseInt(String(e.active.id).replace('val-', ''), 10);
    const dropId = String(e.over?.id ?? '');
    if (dropId !== 'drop-yes' && dropId !== 'drop-no') return;
    if (placed[value] != null) return;

    const choice: 'yes' | 'no' = dropId === 'drop-yes' ? 'yes' : 'no';
    const isCorrect = (choice === 'yes') === tableProducts.has(value);

    setPlaced(prev => ({ ...prev, [value]: choice }));
    setFeedback(prev => ({ ...prev, [value]: isCorrect ? 'correct' : 'wrong' }));

    if (isCorrect) {
      setCorrectCount(c => c + 1);
      onCorrect?.();
    } else {
      setWrongCount(w => w + 1);
      onMistake?.();
      const timer = setTimeout(() => {
        setPlaced(prev => ({ ...prev, [value]: null }));
        setFeedback(prev => ({ ...prev, [value]: null }));
      }, 1000);
      feedbackTimers.current.push(timer);
    }

    const allPlaced = items.every(v => ({ ...placed, [value]: choice })[v] != null);
    if (allPlaced && isCorrect) {
      setDone(true);
      setEndMs(Date.now());
    }
  }

  function startRound(t: number) {
    feedbackTimers.current.forEach(clearTimeout);
    feedbackTimers.current = [];
    setTable(t);
    const tp = new Set(AXIS.map(m => m * t));
    const inTable = shuffle([...tp]).slice(0, 5);
    const notInTable = shuffle([...allProducts].filter(p => !tp.has(p))).slice(0, 5);
    setItems(shuffle([...inTable, ...notInTable]));
    setPlaced({});
    setFeedback({});
    setDone(false);
    setEndMs(null);
    setCorrectCount(0);
    setWrongCount(0);
    setRound(r => r + 1);
  }

  function retry() { startRound(table); }
  function newTable() { startRound(pickRandom(tables)); }

  useEffect(() => {
    return () => { feedbackTimers.current.forEach(clearTimeout); };
  }, []);

  const elapsedMs = (endMs ?? Date.now()) - startMs;

  return (
    <div className="space-y-3">
      <div className="bg-brand-tint border border-brand-soft rounded-2xl px-4 py-3">
        <p className="text-sm text-ink leading-snug">{t('exercise.sorteerBelongsInstruction')}</p>
      </div>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-2 gap-3">
          <DroppableZone id="drop-yes" className="bg-white border border-line rounded-2xl shadow-sm p-4 min-h-[6rem]">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center">
                <Check className="w-4 h-4 text-green-600" />
              </div>
              <span className="font-fredoka font-bold text-sm text-ink">{t('exercise.sorteerBelongsTo')} {table}</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {items.filter(v => placed[v] === 'yes').map(v => (
                <div key={v} className="h-10 w-10 flex items-center justify-center rounded-lg border-2 font-fredoka font-bold text-sm"
                  style={{
                    backgroundColor: feedback[v] === 'correct' ? '#d6f0d6' : feedback[v] === 'wrong' ? '#f7d9d2' : '#fffbf5',
                    borderColor: feedback[v] === 'correct' ? '#86efac' : feedback[v] === 'wrong' ? '#ef4444' : '#946B29',
                    color: feedback[v] === 'correct' ? '#166534' : feedback[v] === 'wrong' ? '#991b1b' : '#4a3f2e',
                  }}>
                  {v}
                </div>
              ))}
            </div>
          </DroppableZone>

          <DroppableZone id="drop-no" className="bg-white border border-line rounded-2xl shadow-sm p-4 min-h-[6rem]">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center">
                <X className="w-4 h-4 text-red-500" />
              </div>
              <span className="font-fredoka font-bold text-sm text-ink">{t('exercise.sorteerNotBelongsTo')} {table}</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {items.filter(v => placed[v] === 'no').map(v => (
                <div key={v} className="h-10 w-10 flex items-center justify-center rounded-lg border-2 font-fredoka font-bold text-sm"
                  style={{
                    backgroundColor: feedback[v] === 'correct' ? '#d6f0d6' : feedback[v] === 'wrong' ? '#f7d9d2' : '#fffbf5',
                    borderColor: feedback[v] === 'correct' ? '#86efac' : feedback[v] === 'wrong' ? '#ef4444' : '#946B29',
                    color: feedback[v] === 'correct' ? '#166534' : feedback[v] === 'wrong' ? '#991b1b' : '#4a3f2e',
                  }}>
                  {v}
                </div>
              ))}
            </div>
          </DroppableZone>
        </div>

        {remaining.length > 0 && !done && (
          <div className="bg-white border border-line rounded-2xl shadow-sm p-4">
            <p className="text-xs font-semibold text-ink-soft mb-2 text-center">{t('exercise.sorteerDragFrom')}</p>
            <div className="flex gap-2 justify-center flex-wrap">
              {remaining.map(v => (
                <DraggableTile key={`val-${v}`} id={`val-${v}`} value={v} />
              ))}
            </div>
          </div>
        )}
      </DndContext>

      <div className="flex justify-center gap-2.5">
        <button onClick={retry}
          className="flex items-center gap-2 px-5 py-2.5 bg-white border border-line text-brand-dark font-fredoka font-semibold text-sm rounded-xl shadow-sm hover:bg-brand-tint transition-colors">
          <RotateCcw className="w-4 h-4" /> {t('exercise.retry')}
        </button>
        <button onClick={newTable}
          className="flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-sm rounded-xl shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4" /> {t('exercise.newTable')}
        </button>
      </div>

      <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
        <p className="text-xs font-semibold text-ink-soft mb-2 text-center">
          {t('exercise.tableOf')} {table}
        </p>
        <TableSquare highlightTable={table} />
      </div>

      {done && (
        <SummaryOverlay key={`summary-${round}`} correct={correctCount} wrong={wrongCount} elapsedMs={elapsedMs} onRetry={retry} onNew={newTable} t={t} />
      )}
    </div>
  );
}

// ─── Exercise 3: SorteerTafel — drag numbers into the correct table (3 containers) ─

export function SorteerTafelExercise({ selectedTables, onCorrect, onMistake }: SorteerProps) {
  const { t } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const [round, setRound] = useState(0);
  const [showTable, setShowTable] = useState(false);

  function pickThree(arr: number[]): number[] {
    return shuffle(arr).slice(0, Math.min(3, arr.length));
  }

  function generateSortItems(tables: number[]): number[] {
    const result: number[] = [];
    const used = new Set<number>();
    for (const table of tables) {
      const products = AXIS.map(m => m * table).filter(p => !used.has(p));
      const picked = shuffle(products).slice(0, 5);
      picked.forEach(p => { used.add(p); result.push(p); });
    }
    return shuffle(result);
  }

  const [roundTables, setRoundTables] = useState(() => pickThree(tables));
  const [items, setItems] = useState(() => generateSortItems(roundTables));
  const [placed, setPlaced] = useState<Record<number, number | null>>({});
  const [feedback, setFeedback] = useState<Record<number, 'correct' | 'wrong' | null>>({});
  const [done, setDone] = useState(false);
  const [startMs] = useState(() => Date.now());
  const [endMs, setEndMs] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const feedbackTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const remaining = items.filter(v => placed[v] == null);

  function handleDragEnd(e: DragEndEvent) {
    const value = parseInt(String(e.active.id).replace('val-', ''), 10);
    const dropId = String(e.over?.id ?? '');
    if (!dropId.startsWith('drop-table-')) return;
    if (placed[value] != null) return;

    const dropTable = parseInt(dropId.replace('drop-table-', ''), 10);
    const isCorrect = AXIS.some(m => m * dropTable === value);

    setPlaced(prev => ({ ...prev, [value]: dropTable }));
    setFeedback(prev => ({ ...prev, [value]: isCorrect ? 'correct' : 'wrong' }));

    if (isCorrect) {
      setCorrectCount(c => c + 1);
      onCorrect?.();
    } else {
      setWrongCount(w => w + 1);
      onMistake?.();
      const timer = setTimeout(() => {
        setPlaced(prev => ({ ...prev, [value]: null }));
        setFeedback(prev => ({ ...prev, [value]: null }));
      }, 1000);
      feedbackTimers.current.push(timer);
    }

    const allPlaced = items.every(v => ({ ...placed, [value]: dropTable })[v] != null);
    if (allPlaced && isCorrect) {
      setDone(true);
      setEndMs(Date.now());
    }
  }

  function startRound() {
    feedbackTimers.current.forEach(clearTimeout);
    feedbackTimers.current = [];
    const newTables = pickThree(tables);
    setRoundTables(newTables);
    setItems(generateSortItems(newTables));
    setPlaced({});
    setFeedback({});
    setDone(false);
    setEndMs(null);
    setCorrectCount(0);
    setWrongCount(0);
    setRound(r => r + 1);
  }

  function retry() { startRound(); }

  useEffect(() => {
    return () => { feedbackTimers.current.forEach(clearTimeout); };
  }, []);

  const elapsedMs = (endMs ?? Date.now()) - startMs;

  return (
    <div className="space-y-3">
      <div className="bg-brand-tint border border-brand-soft rounded-2xl px-4 py-3">
        <p className="text-sm text-ink leading-snug">{t('exercise.sorteerSortInstruction')}</p>
      </div>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {roundTables.map(table => (
            <DroppableZone key={table} id={`drop-table-${table}`} className="bg-white border border-line rounded-2xl shadow-sm p-3 min-h-[8rem]">
              <div className="flex items-center justify-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-brand-tint border border-brand-soft flex items-center justify-center">
                  <span className="font-fredoka font-bold text-sm text-brand">{table}</span>
                </div>
                <span className="font-fredoka font-semibold text-xs text-ink-soft">{t('exercise.tableOf')} {table}</span>
              </div>
              <div className="flex gap-1.5 flex-wrap justify-center">
                {items.filter(v => placed[v] === table).map(v => (
                  <div key={v} className="h-10 w-10 flex items-center justify-center rounded-lg border-2 font-fredoka font-bold text-sm"
                    style={{
                      backgroundColor: feedback[v] === 'correct' ? '#d6f0d6' : feedback[v] === 'wrong' ? '#f7d9d2' : '#fffbf5',
                      borderColor: feedback[v] === 'correct' ? '#86efac' : feedback[v] === 'wrong' ? '#ef4444' : '#946B29',
                      color: feedback[v] === 'correct' ? '#166534' : feedback[v] === 'wrong' ? '#991b1b' : '#4a3f2e',
                    }}>
                    {v}
                  </div>
                ))}
              </div>
            </DroppableZone>
          ))}
        </div>

        {remaining.length > 0 && !done && (
          <div className="bg-white border border-line rounded-2xl shadow-sm p-4">
            <p className="text-xs font-semibold text-ink-soft mb-2 text-center">{t('exercise.sorteerDragFrom')}</p>
            <div className="flex gap-2 justify-center flex-wrap">
              {remaining.map(v => (
                <DraggableTile key={`val-${v}`} id={`val-${v}`} value={v} />
              ))}
            </div>
          </div>
        )}
      </DndContext>

      <div className="flex justify-center">
        <button onClick={retry}
          className="flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-sm rounded-xl shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4" /> {t('exercise.new')}
        </button>
      </div>

      <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-ink-soft">
            {t('exercise.calcShowTable')}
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
          <TableSquare />
        )}
      </div>

      {done && (
        <SummaryOverlay key={`summary-${round}`} correct={correctCount} wrong={wrongCount} elapsedMs={elapsedMs} onRetry={retry} onNew={retry} t={t} />
      )}
    </div>
  );
}

// Keep default export for backwards compat (not used but prevents import errors)
export default { SorteerVolgordeExercise, SorteerThuisExercise, SorteerTafelExercise };
