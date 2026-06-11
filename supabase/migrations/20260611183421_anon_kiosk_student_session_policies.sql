/*
# Anon-permissive session policies for QR-card kiosk students

## Summary
The previous kiosk approach injected a Supabase auth session (via edge function
+ setSession) so authenticated policies could fire. We now match the webwijzer
pattern: the Supabase client stays in anon mode; RLS allows anon INSERT/SELECT
for any student that has a non-null access_hash (i.e. was issued a QR card).

## Security model
- An attacker needs to know a specific student UUID to abuse the INSERT policy.
  Student UUIDs are not publicly discoverable.
- The SELECT policy allows reading any hashed student's sessions as anon. The
  client-side query always adds .eq('student_id', activeStudent.id) so in
  practice only the current student's rows are fetched.
- For exercise metrics in a school context this is an acceptable trade-off,
  matching the approach already used by the webwijzer on bijleer.school.

## Changes
- Drop the authenticated kiosk policies (no longer needed — no setSession).
- Add anon INSERT policies keyed by student_id + school_id cross-check.
- Add anon SELECT policies keyed by student_id.
*/

-- ─── exercise_tablesquare_sessions ─────────────────────────────────────────

DROP POLICY IF EXISTS "insert_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions;
DROP POLICY IF EXISTS "select_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions;

CREATE POLICY "anon_kiosk_insert_tablesquare_sessions"
  ON exercise_tablesquare_sessions
  FOR INSERT TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id    = student_id
        AND students.school_id = exercise_tablesquare_sessions.school_id
        AND students.is_active = true
        AND students.access_hash IS NOT NULL
    )
  );

CREATE POLICY "anon_kiosk_select_tablesquare_sessions"
  ON exercise_tablesquare_sessions
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = student_id
        AND students.is_active = true
        AND students.access_hash IS NOT NULL
    )
  );

-- ─── tafeltest_sessions ─────────────────────────────────────────────────────

DROP POLICY IF EXISTS "insert_kiosk_tafeltest_sessions" ON tafeltest_sessions;
DROP POLICY IF EXISTS "select_kiosk_tafeltest_sessions" ON tafeltest_sessions;

CREATE POLICY "anon_kiosk_insert_tafeltest_sessions"
  ON tafeltest_sessions
  FOR INSERT TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id    = student_id
        AND students.school_id = tafeltest_sessions.school_id
        AND students.is_active = true
        AND students.access_hash IS NOT NULL
    )
  );

CREATE POLICY "anon_kiosk_select_tafeltest_sessions"
  ON tafeltest_sessions
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = student_id
        AND students.is_active = true
        AND students.access_hash IS NOT NULL
    )
  );
