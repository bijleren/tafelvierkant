
CREATE TABLE exercise_tablesquare_sessions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id              uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  school_id               uuid NOT NULL,
  exercise_type           text NOT NULL CHECK (exercise_type IN ('square', 'quiz')),
  game_mode               int2 CHECK (game_mode IN (1, 2, 3)),
  tables_selected         int2[] NOT NULL,
  half_table              boolean NOT NULL DEFAULT false,
  duration_seconds        int4 NOT NULL,
  total_questions         int2 NOT NULL,
  correct_answers         int2 NOT NULL,
  mistake_count           int2 NOT NULL DEFAULT 0,
  completion_pct          int2 NOT NULL,
  avg_seconds_per_answer  numeric(5,2),
  completed               boolean NOT NULL DEFAULT false,
  created_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_exercise_tablesquare_sessions_student
  ON exercise_tablesquare_sessions (student_id, created_at DESC);

ALTER TABLE exercise_tablesquare_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR SELECT TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );

CREATE POLICY "insert_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );

CREATE POLICY "update_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR UPDATE TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  )
  WITH CHECK (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );

CREATE POLICY "delete_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR DELETE TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );
