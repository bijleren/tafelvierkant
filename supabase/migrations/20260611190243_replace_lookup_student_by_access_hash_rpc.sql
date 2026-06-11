/*
# Replace lookup_student_by_access_hash RPC function

Drops the old version (different return signature) and recreates it with the
correct columns needed by the kiosk QR login flow.

The function is SECURITY DEFINER so it bypasses RLS and avoids the
URL-query-param `+`-as-space encoding bug that breaks direct .eq() lookups.
*/

DROP FUNCTION IF EXISTS lookup_student_by_access_hash(text);

CREATE FUNCTION lookup_student_by_access_hash(p_hash text)
RETURNS TABLE(
  id uuid,
  first_name text,
  last_name text,
  color text,
  profile_picture_url text,
  school_id uuid
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, first_name, last_name, color, profile_picture_url, school_id
  FROM students
  WHERE access_hash = p_hash
    AND is_active = true;
$$;

GRANT EXECUTE ON FUNCTION lookup_student_by_access_hash(text) TO anon, authenticated;
