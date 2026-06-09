export type ExerciseType = 'square' | 'quiz' | 'view' | 'tafeltest' | 'herkenning' | 'breuken';
export type GameMode = 1 | 2 | 3;
export type HalfTablePosition = 'top-left' | 'bottom-right';

export interface CellState {
  row: number;
  col: number;
  correct: number;
  placedValue: number | null;
  locked: boolean;
}

export interface QuizItem {
  row: number;
  col: number;
  answer: number;
  done: boolean;
}

export interface TafeltestQuestion {
  row: number;
  col: number;
  answer: number;
  typed: number | null;
  correct: boolean | null;
  elapsedMs: number | null;
}

export const CELL_COLORS = {
  normal: '#ffffff',
  diagonal: '#f3e9d6',
  inactive: '#ece7dd',
  inactiveDiag: '#d8cbb0',
  over: '#fde68a',
  correct: '#d6f0d6',
  incorrect: '#f7d9d2',
} as const;
