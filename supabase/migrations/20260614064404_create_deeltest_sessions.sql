CREATE TABLE deeltest_sessions (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id             uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  school_id              uuid NOT NULL,
  tables_selected        int2[] NOT NULL,
  table_second_factor    boolean NOT NULL DEFAULT true,
  duration_seconds       int4 NOT NULL,
  total_questions        int2 NOT NULL,
  correct_count          int2 NOT NULL,
  mistake_count          int2 NOT NULL DEFAULT 0,
  avg_seconds_per_answer numeric(5,2),
  questions_json         jsonb NOT NULL DEFAULT '[]',
  completed              boolean NOT NULL DEFAULT false,
  created_at             timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_deeltest_sessions_student
  ON deeltest_sessions (student_id, created_at DESC);

ALTER TABLE deeltest_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_deeltest_sessions" ON deeltest_sessions
  FOR SELECT TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );

CREATE POLICY "insert_deeltest_sessions" ON deeltest_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );

CREATE POLICY "update_deeltest_sessions" ON deeltest_sessions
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

CREATE POLICY "delete_deeltest_sessions" ON deeltest_sessions
  FOR DELETE TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM user_schools
      WHERE user_id = auth.uid() AND status = 'approved' AND is_active = true
    )
  );

CREATE POLICY "anon_kiosk_insert_deeltest_sessions"
  ON deeltest_sessions
  FOR INSERT TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = student_id
        AND students.school_id = deeltest_sessions.school_id
        AND students.is_active = true
        AND students.access_hash IS NOT NULL
    )
  );

CREATE POLICY "anon_kiosk_select_deeltest_sessions"
  ON deeltest_sessions
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = student_id
        AND students.is_active = true
        AND students.access_hash IS NOT NULL
    )
  );
