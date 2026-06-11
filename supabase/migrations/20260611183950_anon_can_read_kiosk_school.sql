-- Allow anon to read a school's name/type if that school has at least one
-- active kiosk student (access_hash set). Used in the student login page
-- to populate kioskSchool state after QR or code authentication.
CREATE POLICY "anon_read_school_if_has_kiosk_students"
  ON schools
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.school_id = id
        AND students.is_active  = true
        AND students.access_hash IS NOT NULL
    )
  );
