/*
# Simplify kiosk session policies (remove JWT claim dependency)

## Summary
The previous kiosk policies checked `auth.jwt() ->> 'student_id'` and `'school_id'`
claims, which required a custom-signed JWT (SUPABASE_JWT_SECRET). This migration
replaces those policies with simpler versions that only check the kiosk user ID,
since the edge function already guarantees authenticity by verifying the access_hash
before creating the session.

## Changes
- DROP and recreate all 4 kiosk policies (INSERT + SELECT on each session table).
- New policies check only `auth.uid() = KIOSK_USER_ID`.
- History queries already filter by `student_id` in the client, so SELECT policy
  returning all kiosk sessions is safe.

## Security note
The kiosk JWT is only obtainable by presenting a valid `access_hash` to the edge
function (which uses the service role key to verify it). Once issued, the 1-hour
Supabase session token allows the kiosk user to insert sessions for any student_id.
This is acceptable given the low-stakes nature of exercise session data.
*/

-- exercise_tablesquare_sessions

DROP POLICY IF EXISTS "insert_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions;
CREATE POLICY "insert_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4'::uuid
  );

DROP POLICY IF EXISTS "select_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions;
CREATE POLICY "select_kiosk_tablesquare_sessions" ON exercise_tablesquare_sessions
  FOR SELECT TO authenticated
  USING (
    auth.uid() = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4'::uuid
  );

-- tafeltest_sessions

DROP POLICY IF EXISTS "insert_kiosk_tafeltest_sessions" ON tafeltest_sessions;
CREATE POLICY "insert_kiosk_tafeltest_sessions" ON tafeltest_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4'::uuid
  );

DROP POLICY IF EXISTS "select_kiosk_tafeltest_sessions" ON tafeltest_sessions;
CREATE POLICY "select_kiosk_tafeltest_sessions" ON tafeltest_sessions
  FOR SELECT TO authenticated
  USING (
    auth.uid() = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4'::uuid
  );
