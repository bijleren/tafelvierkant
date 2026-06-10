import { useState, useCallback, useEffect, useRef } from 'react';
import type { ExerciseType, GameMode, HalfTablePosition, CellState, QuizItem, SelectionMode, AnswerRange } from '../lib/types';
import { ANSWER_RANGES } from '../lib/types';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function cellIsActive(
  row: number, col: number,
  tables: number[], halfTable: boolean, halfPos: HalfTablePosition,
  selectionMode: SelectionMode, selectedAnswerRanges: AnswerRange[],
): boolean {
  if (halfTable) {
    if (halfPos === 'top-left' && row > col) return false;
    if (halfPos === 'bottom-right' && row < col) return false;
  }
  if (selectionMode === 'answers') {
    if (selectedAnswerRanges.length === 0) return false;
    const product = row * col;
    return selectedAnswerRanges.some(rangeKey => {
      const range = ANSWER_RANGES.find(r => r.key === rangeKey);
      return range ? product >= range.min && product <= range.max : false;
    });
  }
  if (tables.length === 0) return false;
  return tables.includes(row) || tables.includes(col);
}

export interface TimerBridge {
  start: () => void;
  stop: () => void;
  reset: () => void;
  increment: () => void;
  setCount: (n: number) => void;
  fire: () => void;
  onComplete?: () => void;
}

export function useTableGame() {
  const [selectedTables, setSelectedTables] = useState<number[]>([1,2,3,4,5,6,7,8,9,10]);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('tables');
  const [selectedAnswerRanges, setSelectedAnswerRanges] = useState<AnswerRange[]>(['1-20', '21-50', '51-100']);
  const [halfTable, setHalfTable] = useState(false);
  const [halfPos, setHalfPos] = useState<HalfTablePosition>('top-left');
  const [highlightMode, setHighlightMode] = useState(false);
  const [exerciseType, setExerciseType] = useState<ExerciseType>('square');
  const [gameMode, setGameMode] = useState<GameMode>(1);
  const [cells, setCells] = useState<Map<string, CellState>>(new Map());
  const [bank, setBank] = useState<Array<{ id: string; value: number }>>([]);
  const [cellFeedback, setCellFeedback] = useState<Map<string, 'correct' | 'wrong'>>(new Map());
  const [contextVisible, setContextVisible] = useState(false);
  const [quizPool, setQuizPool] = useState<QuizItem[]>([]);
  const [quizCurrent, setQuizCurrent] = useState<QuizItem | null>(null);
  const [quizShowAll, setQuizShowAll] = useState(false);
  const [mistakeCount, setMistakeCount] = useState(0);

  const bridge = useRef<TimerBridge | null>(null);

  const buildCellMap = useCallback(() => {
    const map = new Map<string, CellState>();
    for (let r = 1; r <= 10; r++) {
      for (let c = 1; c <= 10; c++) {
        if (cellIsActive(r, c, selectedTables, halfTable, halfPos, selectionMode, selectedAnswerRanges)) {
          map.set(`${r}-${c}`, { row: r, col: c, correct: r * c, placedValue: null, locked: false });
        }
      }
    }
    return map;
  }, [selectedTables, halfTable, halfPos, selectionMode, selectedAnswerRanges]);

  const buildBank = useCallback((map: Map<string, CellState>) => {
    const vals: number[] = [];
    map.forEach(c => vals.push(c.correct));
    return shuffle(vals).map((v, i) => ({ id: `t${i}-${v}-${Date.now()}`, value: v }));
  }, []);

  const flash = useCallback((key: string, type: 'correct' | 'wrong', persist = false) => {
    setCellFeedback(prev => new Map(prev).set(key, type));
    if (!persist) {
      setTimeout(() => setCellFeedback(prev => { const n = new Map(prev); n.delete(key); return n; }), 1400);
    }
  }, []);

  // ——— init helpers ———
  const initSquare = useCallback(() => {
    const map = buildCellMap();
    setCells(map);
    setBank(buildBank(map));
    setCellFeedback(new Map());
    setContextVisible(false);
  }, [buildCellMap, buildBank]);

  const initQuiz = useCallback(() => {
    const map = buildCellMap();
    setCells(map);
    const pool: QuizItem[] = [];
    map.forEach(c => pool.push({ row: c.row, col: c.col, answer: c.correct, done: false }));
    const sh = shuffle(pool);
    setQuizPool(sh);
    setQuizCurrent(sh[0] ?? null);
    setCellFeedback(new Map());
  }, [buildCellMap]);

  const initView = useCallback(() => {
    const map = buildCellMap();
    setCells(map);
    setCellFeedback(new Map());
  }, [buildCellMap]);

  const reset = useCallback(() => {
    bridge.current?.reset();
    setMistakeCount(0);
    if (exerciseType === 'square') initSquare();
    else if (exerciseType === 'quiz') initQuiz();
    else initView();
  }, [exerciseType, initSquare, initQuiz, initView]);

  // Re-initialise when config changes
  useEffect(() => { reset(); }, [selectedTables, halfTable, halfPos, exerciseType, gameMode, selectionMode, selectedAnswerRanges]); // eslint-disable-line react-hooks/exhaustive-deps

  const isActive = useCallback(
    (row: number, col: number) => cellIsActive(row, col, selectedTables, halfTable, halfPos, selectionMode, selectedAnswerRanges),
    [selectedTables, halfTable, halfPos, selectionMode, selectedAnswerRanges],
  );

  // ——— Square: place tile ———
  const placeTile = useCallback((
    tileId: string, tileValue: number, targetKey: string, fromCellKey?: string,
  ) => {
    bridge.current?.start();

    setCells(prev => {
      const next = new Map(prev);
      const target = next.get(targetKey);
      if (!target || target.locked) return prev;

      const isCorrect = tileValue === target.correct;

      if (gameMode === 1) {
        if (!isCorrect) {
          flash(targetKey, 'wrong');
          setMistakeCount(n => n + 1);
          return prev;
        }
        next.set(targetKey, { ...target, placedValue: tileValue, locked: true });
        flash(targetKey, 'correct');
        bridge.current?.increment();
        setBank(b => b.filter(t => t.id !== tileId));
        if (fromCellKey) {
          const src = next.get(fromCellKey);
          if (src) next.set(fromCellKey, { ...src, placedValue: null, locked: false });
        }
        const allDone = [...next.values()].every(c => c.locked);
        if (allDone && next.size > 0) {
          setTimeout(() => {
            bridge.current?.stop();
            bridge.current?.fire();
            bridge.current?.onComplete?.();
          }, 50);
        }
        return next;
      }

      // mode 2 or 3
      const displaced = target.placedValue;
      next.set(targetKey, { ...target, placedValue: tileValue, locked: false });

      if (fromCellKey && fromCellKey !== targetKey) {
        const src = next.get(fromCellKey);
        if (src) {
          next.set(fromCellKey, { ...src, placedValue: displaced, locked: false });
        }
      } else {
        setBank(b => b.filter(t => t.id !== tileId));
        if (displaced !== null) {
          setBank(b => [...b, { id: `ret-${Date.now()}-${displaced}`, value: displaced }]);
        }
      }

      if (isCorrect) flash(targetKey, 'correct');
      else if (gameMode === 2) { flash(targetKey, 'wrong', true); setMistakeCount(n => n + 1); }

      if (gameMode === 2 && isCorrect) bridge.current?.increment();

      return next;
    });
  }, [gameMode, flash]);

  const validateAll = useCallback(() => {
    let count = 0;
    const fb = new Map<string, 'correct' | 'wrong'>();
    cells.forEach((cell, key) => {
      if (cell.placedValue !== null) {
        if (cell.placedValue === cell.correct) { fb.set(key, 'correct'); count++; }
        else fb.set(key, 'wrong');
      }
    });
    setCellFeedback(fb);
    bridge.current?.setCount(count);
  }, [cells]);

  // ——— Quiz: cell click ———
  const advanceQuiz = useCallback((pool: QuizItem[]) => {
    const remaining = pool.filter(p => !p.done);
    if (remaining.length === 0) {
      setQuizCurrent(null);
      bridge.current?.stop();
      bridge.current?.fire();
      bridge.current?.onComplete?.();
    } else {
      setQuizCurrent(remaining[Math.floor(Math.random() * remaining.length)]);
    }
  }, []);

  const handleQuizCellClick = useCallback((row: number, col: number) => {
    if (!quizCurrent) return;
    bridge.current?.start();
    const key = `${row}-${col}`;
    const match =
      (row === quizCurrent.row && col === quizCurrent.col) ||
      (row === quizCurrent.col && col === quizCurrent.row);

    if (match) {
      setQuizPool(prev => {
        const next = prev.map(p =>
          (p.row === row && p.col === col) || (p.row === col && p.col === row)
            ? { ...p, done: true } : p
        );
        bridge.current?.increment();
        flash(key, 'correct');
        setTimeout(() => advanceQuiz(next), 400);
        return next;
      });
    } else {
      flash(key, 'wrong');
      setMistakeCount(n => n + 1);
    }
  }, [quizCurrent, flash, advanceQuiz]);

  const filledCount = [...cells.values()].filter(c => c.placedValue !== null).length;
  const totalActive = cells.size;

  return {
    selectedTables, setSelectedTables,
    selectionMode, setSelectionMode,
    selectedAnswerRanges, setSelectedAnswerRanges,
    halfTable, setHalfTable,
    halfPos, setHalfPos,
    highlightMode, setHighlightMode,
    exerciseType, setExerciseType,
    gameMode, setGameMode,
    cells, bank,
    cellFeedback,
    contextVisible, setContextVisible,
    quizPool, quizCurrent, quizShowAll, setQuizShowAll,
    handleQuizCellClick,
    placeTile, validateAll, reset,
    filledCount, totalActive,
    isActive,
    bridge,
    mistakeCount,
  };
}
