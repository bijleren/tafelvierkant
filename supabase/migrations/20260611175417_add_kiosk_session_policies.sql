/*
# Add kiosk INSERT + SELECT policies for session tables

## Summary
Allows the shared kiosk user (0d9d44c0-0d39-454a-8ca0-3a8a693c75d4) to insert and
read exercise sessions when acting on behalf of a specific student via a signed JWT.

## How it works
When a student scans their QR card on a device without a logged-in coach, the app
calls the `mint-student-token` edge function which returns a short-lived JWT containing
`student_id` and `school_id` claims. The Supabase client then uses this JWT as the
auth session. RLS can read those claims via `auth.jwt() ->> 'student_id'`.

## New policies (4 total: INSERT + SELECT on each of 2 tables)
- `insert_kiosk_tablesquare_sessions`: kiosk user may insert exercise sessions
  only when student_id and school_id in the row match the JWT claims.
- `select_kiosk_tablesquare_sessions`: kiosk user may read exercise sessions
  for the student in their JWT (used by the History page).
- `insert_kiosk_tafeltest_sessions`: same for tafeltest sessions.
- `select_kiosk_tafeltest_sessions`: same for tafeltest sessions.

## Security
Inserts are doubly-constrained: the authenticated user must be the kiosk user AND
the row values must match the signed JWT claims. A compromised anon key alone
cannot insert arbitrary sessions because the JWT must be server-signed.
*/

-- exercise_tablesquare_sessions

DROP POLICY IF EXISTS "insert_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions;
CREATE POLICY "insert_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4'::uuid
    AND student_id::text = (auth.jwt() ->> 'student_id')
    AND school_id::text   = (auth.jwt() ->> 'school_id')
  );

DROP POLICY IF EXISTS "select_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions;
CREATE POLICY "select_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR SELECT TO authenticated
  USING (
    auth.uid() = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4'::uuid
    AND student_id::text = (auth.jwt() ->> 'student_id')
  );

-- tafeltest_sessions

DROP POLICY IF EXISTS "insert_kiosk_tafeltest_sessions" ON tafeltest_sessions;
CREATE POLICY "insert_kiosk_tafeltest_sessions" ON tafeltest_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4'::uuid
    AND student_id::text = (auth.jwt() ->> 'student_id')
    AND school_id::text   = (auth.jwt() ->> 'school_id')
  );

DROP POLICY IF EXISTS "select_kiosk_tafeltest_sessions" ON tafeltest_sessions;
CREATE POLICY "select_kiosk_tafeltest_sessions" ON tafeltest_sessions
  FOR SELECT TO authenticated
  USING (
    auth.uid() = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4'::uuid
    AND student_id::text = (auth.jwt() ->> 'student_id')
  );
