/*
# Add "rekentaal" exercise type

1. Changes
- Expands the CHECK constraint on exercise_tablesquare_sessions.exercise_type
  to include 'rekentaal' — a new exercise where students translate word
  sentences (e.g. "seven times six") into a sum and type the answer.
2. Security
- No new tables or policies. Only the existing CHECK constraint is replaced.
*/

ALTER TABLE exercise_tablesquare_sessions
  DROP CONSTRAINT IF EXISTS exercise_tablesquare_sessions_exercise_type_check;

ALTER TABLE exercise_tablesquare_sessions
  ADD CONSTRAINT exercise_tablesquare_sessions_exercise_type_check
  CHECK (exercise_type IN (
    'square', 'quiz', 'herkenning', 'breuken', 'tafelbreuken',
    'volgorde', 'patronen', 'aanvullen', 'zoek-fout',
    'hoeveel_vakjes', 'breuk_oppervlakte', 'breuken_vergelijken',
    'calc_solve', 'calc_sequence',
    'sorteer_volgorde', 'sorteer_thuis', 'sorteer_tafel',
    'liniaal', 'rekentaal'
  ));