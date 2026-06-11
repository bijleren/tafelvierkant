/*
  lookup_student_by_code RPC
  SECURITY DEFINER so anon users can authenticate via student_code + pin_code
  without needing direct SELECT access to the students table.
  Returns status 'ok' | 'not_found' | 'wrong_pin' plus student fields on 'ok'.
*/

CREATE OR REPLACE FUNCTION lookup_student_by_code(p_code text, p_pin text)
RETURNS TABLE(
  status text,
  id uuid,
  first_name text,
  last_name text,
  color text,
  profile_picture_url text,
  school_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student students%ROWTYPE;
BEGIN
  SELECT * INTO v_student
  FROM students
  WHERE student_code = upper(p_code)
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'not_found'::text, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::uuid;
    RETURN;
  END IF;

  IF v_student.pin_code IS DISTINCT FROM p_pin THEN
    RETURN QUERY SELECT 'wrong_pin'::text, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::uuid;
    RETURN;
  END IF;

  RETURN QUERY SELECT
    'ok'::text,
    v_student.id,
    v_student.first_name,
    v_student.last_name,
    v_student.color,
    v_student.profile_picture_url,
    v_student.school_id;
END;
$$;

GRANT EXECUTE ON FUNCTION lookup_student_by_code(text, text) TO anon, authenticated;
