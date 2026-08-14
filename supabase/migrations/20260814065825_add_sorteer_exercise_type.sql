/*
# Add 'sorteer' exercise type

1. Changes
- Expands the CHECK constraint on exercise_tablesquare_sessions.exercise_type
  to include 'sorteer' alongside all existing exercise types.
2. Security
- No RLS or policy changes — only the CHECK constraint is modified.
3. Notes
- The constraint is dropped and re-added idempotently.
*/

ALTER TABLE exercise_tablesquare_sessions
  DROP CONSTRAINT IF EXISTS exercise_tablesquare_sessions_exercise_type_check;

ALTER TABLE exercise_tablesquare_sessions
  ADD CONSTRAINT exercise_tablesquare_sessions_exercise_type_check
  CHECK (exercise_type IN (
    'square', 'quiz', 'view', 'tafeltest', 'deeltest',
    'herkenning', 'breuken', 'tafelbreuken', 'volgorde',
    'patronen', 'aanvullen', 'zoek-fout', 'hoeveel_vakjes',
    'breuk_oppervlakte', 'breuken_vergelijken',
    'calc_solve', 'calc_sequence', 'sorteer'
  ));
