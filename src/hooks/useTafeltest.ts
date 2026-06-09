import { useState, useCallback, useRef } from 'react';
import type { TafeltestQuestion } from '../lib/types';

// Belgian AZERTY keyboard: unshifted digit characters map to these digits
const AZERTY_MAP: Record<string, string> = {
  '&': '1',
  'é': '2',
  '"': '3',
  "'": '4',
  '(': '5',
  '§': '6',
  'è': '7',
  '!': '8',
  'ç': '9',
  'à': '0',
};

export function normalizeDigitInput(raw: string): string {
  return raw
    .split('')
    .map(ch => AZERTY_MAP[ch] ?? ch)
    .join('')
    .replace(/[^0-9]/g, '');
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildQuestions(tables: number[], secondFactor: boolean): TafeltestQuestion[] {
  const qs: TafeltestQuestion[] = [];
  const seen = new Set<string>();

  for (let r = 1; r <= 10; r++) {
    for (let c = 1; c <= 10; c++) {
      const inTables = secondFactor
        ? tables.includes(c)
        : tables.includes(r) || tables.includes(c);
      if (!inTables) continue;

      const key = `${r}-${c}`;
      if (!seen.has(key)) {
        seen.add(key);
        qs.push({ row: r, col: c, answer: r * c, typed: null, correct: null, elapsedMs: null });
      }
    }
  }
  return shuffle(qs);
}

export type TafeltestPhase = 'asking' | 'done';

export function useTafeltest() {
  const [selectedTables, setSelectedTables] = useState<number[]>([2]);
  const [tableSecondFactor, setTableSecondFactor] = useState(false);
  const [questions, setQuestions] = useState<TafeltestQuestion[]>(() => buildQuestions([2], false));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState<TafeltestPhase>('asking');
  const [inputValue, setInputValue] = useState('');
  const [showTable, setShowTable] = useState(false);
  const questionStartRef = useRef<number>(Date.now());

  const startQuestion = useCallback(() => {
    questionStartRef.current = Date.now();
  }, []);

  const reset = useCallback((tables = selectedTables, sf = tableSecondFactor) => {
    const qs = buildQuestions(tables, sf);
    setQuestions(qs);
    setCurrentIndex(0);
    setPhase('asking');
    setInputValue('');
    questionStartRef.current = Date.now();
  }, [selectedTables, tableSecondFactor]);

  const handleTablesChange = useCallback((tables: number[]) => {
    setSelectedTables(tables);
    reset(tables, tableSecondFactor);
  }, [tableSecondFactor, reset]);

  const handleSecondFactorChange = useCallback((v: boolean) => {
    setTableSecondFactor(v);
    reset(selectedTables, v);
  }, [selectedTables, reset]);

  const handleInputChange = useCallback((raw: string) => {
    setInputValue(normalizeDigitInput(raw));
  }, []);

  const submitAnswer = useCallback((onCorrect: () => void, onComplete: (qs: TafeltestQuestion[]) => void) => {
    const current = questions[currentIndex];
    if (!current) return;

    const elapsedMs = Date.now() - questionStartRef.current;
    const typed = inputValue === '' ? null : parseInt(inputValue, 10);
    const isCorrect = typed !== null && typed === current.answer;

    const updated = questions.map((q, i) =>
      i === currentIndex
        ? { ...q, typed, correct: isCorrect, elapsedMs }
        : q
    );
    setQuestions(updated);
    setInputValue('');

    if (isCorrect) onCorrect();

    const nextIndex = currentIndex + 1;
    if (nextIndex >= updated.length) {
      setPhase('done');
      onComplete(updated);
    } else {
      setCurrentIndex(nextIndex);
      questionStartRef.current = Date.now();
    }
  }, [questions, currentIndex, inputValue]);

  const currentQuestion = phase === 'asking' ? questions[currentIndex] ?? null : null;
  const answeredCount = questions.filter(q => q.correct !== null).length;
  const correctCount = questions.filter(q => q.correct === true).length;
  const mistakeCount = questions.filter(q => q.correct === false).length;
  const totalCount = questions.length;

  return {
    selectedTables,
    tableSecondFactor,
    questions,
    currentIndex,
    currentQuestion,
    phase,
    inputValue,
    showTable, setShowTable,
    answeredCount,
    correctCount,
    mistakeCount,
    totalCount,
    handleTablesChange,
    handleSecondFactorChange,
    handleInputChange,
    submitAnswer,
    startQuestion,
    reset: () => reset(),
  };
}
