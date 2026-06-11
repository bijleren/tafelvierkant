-- Allow unauthenticated (anon) users to insert sessions for the fixed guest student
CREATE POLICY "insert_guest_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR INSERT TO anon
  WITH CHECK (
    student_id = '07677ae0-fb5c-4344-9231-ef2762de207f'
    AND school_id = 'cbd93368-7c73-45b5-984a-bba9ff590663'
  );

CREATE POLICY "insert_guest_tafeltest_sessions" ON tafeltest_sessions
  FOR INSERT TO anon
  WITH CHECK (
    student_id = '07677ae0-fb5c-4344-9231-ef2762de207f'
    AND school_id = 'cbd93368-7c73-45b5-984a-bba9ff590663'
  );
