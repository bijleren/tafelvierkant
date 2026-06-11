DROP FUNCTION IF EXISTS lookup_student_by_code(text, text);

CREATE FUNCTION lookup_student_by_code(p_code text, p_pin text)
RETURNS TABLE(
  status text,
  id uuid,
  first_name text,
  last_name text,
  color text,
  profile_picture_url text,
  school_id uuid,
  school_name text,
  organization_type text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student students%ROWTYPE;
  v_school_name text;
  v_org_type text;
BEGIN
  SELECT * INTO v_student
  FROM students
  WHERE student_code = upper(p_code)
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'not_found'::text, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- Only enforce pin check when a pin has been set for this student
  IF v_student.pin_code IS NOT NULL AND v_student.pin_code IS DISTINCT FROM p_pin THEN
    RETURN QUERY SELECT 'wrong_pin'::text, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  SELECT name, organization_type::text INTO v_school_name, v_org_type
  FROM schools WHERE id = v_student.school_id;

  RETURN QUERY SELECT
    'ok'::text,
    v_student.id,
    v_student.first_name,
    v_student.last_name,
    v_student.color,
    v_student.profile_picture_url,
    v_student.school_id,
    v_school_name,
    v_org_type;
END;
$$;

GRANT EXECUTE ON FUNCTION lookup_student_by_code(text, text) TO anon, authenticated;
