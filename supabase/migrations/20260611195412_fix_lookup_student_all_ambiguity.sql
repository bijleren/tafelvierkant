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
  v_student_id            uuid;
  v_student_first_name    text;
  v_student_last_name     text;
  v_student_color         text;
  v_student_pic           text;
  v_student_school_id     uuid;
  v_student_pin_code      text;
  v_student_is_active     boolean;
  v_school_name           text;
  v_school_org_type       text;
BEGIN
  SELECT
    s.id, s.first_name, s.last_name, s.color, s.profile_picture_url,
    s.school_id, s.pin_code, s.is_active
  INTO
    v_student_id, v_student_first_name, v_student_last_name, v_student_color,
    v_student_pic, v_student_school_id, v_student_pin_code, v_student_is_active
  FROM students s
  WHERE s.student_code = upper(p_code)
    AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'not_found'::text, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  IF v_student_pin_code IS NOT NULL AND v_student_pin_code IS DISTINCT FROM p_pin THEN
    RETURN QUERY SELECT 'wrong_pin'::text, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  SELECT sc.name::text, sc.organization_type::text
  INTO v_school_name, v_school_org_type
  FROM schools sc
  WHERE sc.id = v_student_school_id;

  RETURN QUERY SELECT
    'ok'::text,
    v_student_id,
    v_student_first_name,
    v_student_last_name,
    v_student_color,
    v_student_pic,
    v_student_school_id,
    v_school_name,
    v_school_org_type;
END;
$$;

GRANT EXECUTE ON FUNCTION lookup_student_by_code(text, text) TO anon, authenticated;
