export type ExerciseType = 'square' | 'quiz' | 'view' | 'tafeltest' | 'deeltest' | 'herkenning' | 'breuken' | 'tafelbreuken' | 'volgorde' | 'patronen' | 'aanvullen' | 'zoek-fout' | 'hoeveel_vakjes' | 'breuk_oppervlakte' | 'breuken_vergelijken' | 'calc_solve' | 'calc_sequence' | 'sorteer_volgorde' | 'sorteer_thuis' | 'sorteer_tafel' | 'liniaal' | 'rekentaal';
export type GameMode = 1 | 2 | 3;
export type HalfTablePosition = 'top-left' | 'bottom-right';
export type SelectionMode = 'tables' | 'answers';
export type AnswerRange = '1-20' | '21-50' | '51-100';

export const ANSWER_RANGES: { key: AnswerRange; label: string; min: number; max: number }[] = [
  { key: '1-20',   label: '1 – 20',   min: 1,  max: 20  },
  { key: '21-50',  label: '21 – 50',  min: 21, max: 50  },
  { key: '51-100', label: '51 – 100', min: 51, max: 100 },
];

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
