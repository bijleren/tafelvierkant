ALTER TABLE exercise_tablesquare_sessions
  DROP CONSTRAINT IF EXISTS exercise_tablesquare_sessions_exercise_type_check;

ALTER TABLE exercise_tablesquare_sessions
  ADD CONSTRAINT exercise_tablesquare_sessions_exercise_type_check
  CHECK (exercise_type IN (
    'square', 'quiz', 'view', 'herkenning', 'breuken', 'tafelbreuken',
    'volgorde', 'patronen', 'aanvullen', 'zoek-fout', 'hoeveel_vakjes'
  ));
