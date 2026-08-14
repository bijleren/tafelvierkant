/*
# Split 'sorteer' into three separate exercise types

1. Changes
- Replaces the single 'sorteer' exercise type in the CHECK constraint
  on exercise_tablesquare_sessions.exercise_type with three distinct types:
  'sorteer_volgorde', 'sorteer_thuis', 'sorteer_tafel'.
2. Security
- No RLS or policy changes — only the CHECK constraint is modified.
3. Notes
- The constraint is dropped and re-added idempotently.
- Any existing rows with exercise_type = 'sorteer' would be rejected by the
  new constraint; however no such rows are expected since the feature was
  just added and not yet used.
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
    'calc_solve', 'calc_sequence',
    'sorteer_volgorde', 'sorteer_thuis', 'sorteer_tafel'
  ));
