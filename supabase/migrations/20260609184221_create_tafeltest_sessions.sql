
CREATE TABLE tafeltest_sessions (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id             uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  school_id              uuid NOT NULL,
  tables_selected        int2[] NOT NULL,
  table_second_factor    boolean NOT NULL DEFAULT false,
  duration_seconds       int4 NOT NULL,
  total_questions        int2 NOT NULL,
  correct_count          int2 NOT NULL,
  mistake_count          int2 NOT NULL DEFAULT 0,
  avg_seconds_per_answer numeric(5,2),
  questions_json         jsonb NOT NULL DEFAULT '[]',
  completed              boolean NOT NULL DEFAULT false,
  created_at             timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tafeltest_sessions_student
  ON tafeltest_sessions (student_id, created_at DESC);

ALTER TABLE tafeltest_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_tafeltest_sessions" ON tafeltest_sessions
  FOR SELECT TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );

CREATE POLICY "insert_tafeltest_sessions" ON tafeltest_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );

CREATE POLICY "update_tafeltest_sessions" ON tafeltest_sessions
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

CREATE POLICY "delete_tafeltest_sessions" ON tafeltest_sessions
  FOR DELETE TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );
