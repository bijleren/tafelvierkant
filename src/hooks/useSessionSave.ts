import { supabase } from '../lib/supabase';
import type { ExerciseType, GameMode, TafeltestQuestion } from '../lib/types';

export interface SessionSnapshot {
  studentId: string;
  schoolId: string;
  exerciseType: ExerciseType;
  gameMode: GameMode;
  selectedTables: number[];
  halfTable: boolean;
  elapsedMs: number;
  correctCount: number;
  totalActive: number;
  mistakeCount: number;
}

export interface TafeltestSnapshot {
  studentId: string;
  schoolId: string;
  selectedTables: number[];
  tableSecondFactor: boolean;
  elapsedMs: number;
  questions: TafeltestQuestion[];
  completed: boolean;
  tableUsed?: boolean;
}

const MIN_DURATION_MS = 30_000;

const GUEST_STUDENT_ID = '07677ae0-fb5c-4344-9231-ef2762de207f';
const GUEST_SCHOOL_ID  = 'cbd93368-7c73-45b5-984a-bba9ff590663';

export async function saveExerciseTablesquareSession(
  snapshot: SessionSnapshot,
  completed: boolean,
): Promise<void> {
  const {
    exerciseType, gameMode,
    selectedTables, halfTable, elapsedMs,
    correctCount, totalActive, mistakeCount,
  } = snapshot;

  const studentId = snapshot.studentId || GUEST_STUDENT_ID;
  const schoolId  = snapshot.schoolId  || GUEST_SCHOOL_ID;
  if (exerciseType === 'view') return;
  if (elapsedMs < MIN_DURATION_MS) return;

  const duration_seconds = Math.round(elapsedMs / 1000);
  const attempted = correctCount + mistakeCount;
  const completion_pct = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
  const avg_seconds_per_answer = correctCount > 0
    ? parseFloat((elapsedMs / (correctCount * 1000)).toFixed(2))
    : null;

  await supabase.from('exercise_tablesquare_sessions').insert({
    student_id: studentId,
    school_id: schoolId,
    exercise_type: exerciseType,
    game_mode: exerciseType === 'quiz' ? null : gameMode,
    tables_selected: selectedTables,
    half_table: halfTable,
    duration_seconds,
    total_questions: totalActive,
    correct_answers: correctCount,
    mistake_count: mistakeCount,
    completion_pct,
    avg_seconds_per_answer,
    completed,
  });
}

async function saveTafeltestLike(
  table: 'tafeltest_sessions' | 'deeltest_sessions',
  snapshot: TafeltestSnapshot,
): Promise<void> {
  const { selectedTables, tableSecondFactor, elapsedMs, questions, completed, tableUsed = false } = snapshot;

  const studentId = snapshot.studentId || GUEST_STUDENT_ID;
  const schoolId  = snapshot.schoolId  || GUEST_SCHOOL_ID;
  if (!completed && elapsedMs < MIN_DURATION_MS) return;

  const answered = questions.filter(q => q.correct !== null);
  const correctCount = answered.filter(q => q.correct === true).length;
  const mistakeCount = answered.filter(q => q.correct === false).length;
  const duration_seconds = Math.round(elapsedMs / 1000);

  const timings = answered
    .filter(q => q.correct === true && q.elapsedMs !== null)
    .map(q => q.elapsedMs as number);
  const avg_seconds_per_answer = timings.length > 0
    ? parseFloat((timings.reduce((a, b) => a + b, 0) / (timings.length * 1000)).toFixed(2))
    : null;

  await supabase.from(table).insert({
    student_id: studentId,
    school_id: schoolId,
    tables_selected: selectedTables,
    table_second_factor: tableSecondFactor,
    duration_seconds,
    total_questions: questions.length,
    correct_count: correctCount,
    mistake_count: mistakeCount,
    avg_seconds_per_answer,
    questions_json: questions,
    completed,
    table_used: tableUsed,
  });
}

export async function saveTafeltestSession(snapshot: TafeltestSnapshot): Promise<void> {
  return saveTafeltestLike('tafeltest_sessions', snapshot);
}

export async function saveDeeltestSession(snapshot: TafeltestSnapshot): Promise<void> {
  return saveTafeltestLike('deeltest_sessions', snapshot);
}
