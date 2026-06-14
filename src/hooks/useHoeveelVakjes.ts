import { useState, useCallback } from 'react';

export interface HoeveelVakjesQuestion {
  row: number;
  col: number;
}

export interface HoeveelVakjesState {
  phase: 'idle' | 'asking' | 'done';
  questions: HoeveelVakjesQuestion[];
  currentIndex: number;
  currentQuestion: HoeveelVakjesQuestion | null;
  correctCount: number;
  mistakeCount: number;
  wrongCell: { row: number; col: number } | null;
  correctCell: { row: number; col: number } | null;
  answering: boolean;
  start: (selectedTables: number[], count?: number) => void;
  submitAnswer: (clickedRow: number, clickedCol: number, onDone?: () => void) => void;
  reset: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function useHoeveelVakjes(): HoeveelVakjesState {
  const [phase, setPhase] = useState<'idle' | 'asking' | 'done'>('idle');
  const [questions, setQuestions] = useState<HoeveelVakjesQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [wrongCell, setWrongCell] = useState<{ row: number; col: number } | null>(null);
  const [correctCell, setCorrectCell] = useState<{ row: number; col: number } | null>(null);
  const [answering, setAnswering] = useState(false);

  const start = useCallback((selectedTables: number[], count = 20) => {
    const pool: HoeveelVakjesQuestion[] = [];
    for (const t of selectedTables) {
      for (let f = 1; f <= 10; f++) {
        pool.push({ row: t, col: f });
      }
    }
    const qs = shuffle(pool).slice(0, Math.min(count, pool.length));
    setQuestions(qs);
    setCurrentIndex(0);
    setCorrectCount(0);
    setMistakeCount(0);
    setWrongCell(null);
    setCorrectCell(null);
    setAnswering(false);
    setPhase('asking');
  }, []);

  const submitAnswer = useCallback((clickedRow: number, clickedCol: number, onDone?: () => void) => {
    setQuestions(prev => {
      const q = prev[currentIndex] ?? null;
      if (!q) return prev;

      const isCorrect =
        (clickedRow === q.row && clickedCol === q.col) ||
        (clickedRow === q.col && clickedCol === q.row);

      if (isCorrect) {
        setCorrectCount(v => v + 1);
        setCorrectCell({ row: clickedRow, col: clickedCol });
        setAnswering(true);
        setTimeout(() => {
          setCorrectCell(null);
          setAnswering(false);
          setCurrentIndex(ci => {
            const next = ci + 1;
            if (next >= prev.length) {
              setPhase('done');
              onDone?.();
            }
            return next;
          });
        }, 500);
      } else {
        setMistakeCount(v => v + 1);
        setWrongCell({ row: clickedRow, col: clickedCol });
        setAnswering(true);
        setTimeout(() => {
          setWrongCell(null);
          setAnswering(false);
        }, 600);
      }
      return prev;
    });
  }, [currentIndex]);

  const reset = useCallback(() => {
    setPhase('idle');
    setQuestions([]);
    setCurrentIndex(0);
    setCorrectCount(0);
    setMistakeCount(0);
    setWrongCell(null);
    setCorrectCell(null);
    setAnswering(false);
  }, []);

  const currentQuestion = phase === 'asking' && questions.length > 0
    ? questions[currentIndex] ?? null
    : null;

  return {
    phase, questions, currentIndex, currentQuestion,
    correctCount, mistakeCount,
    wrongCell, correctCell, answering,
    start, submitAnswer, reset,
  };
}
