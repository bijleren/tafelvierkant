-- Helper: check if the current user is a platform admin
CREATE OR REPLACE FUNCTION is_current_user_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid()
      AND raw_user_meta_data->>'role' = 'admin'
  );
$$;

CREATE TABLE IF NOT EXISTS bug_reports (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  type          text NOT NULL CHECK (type IN ('bug', 'suggestie', 'vraag')),
  title         text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description   text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 5000),
  user_id       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email    text,
  url           text,
  user_agent    text,
  viewport      text,
  locale        text,
  ip            text,
  screenshot    text,
  console_errors jsonb,
  status        text NOT NULL DEFAULT 'new',
  notes         text,
  external_notes text
);

ALTER TABLE bug_reports ENABLE ROW LEVEL SECURITY;

-- Authenticated insert: user_id must match caller
CREATE POLICY "auth_insert_bug_reports" ON bug_reports FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'new'
    AND notes IS NULL
    AND type IN ('bug', 'suggestie', 'vraag')
    AND char_length(title) BETWEEN 1 AND 200
    AND char_length(description) BETWEEN 1 AND 5000
  );

-- Anonymous insert: user_id must be null
CREATE POLICY "anon_insert_bug_reports" ON bug_reports FOR INSERT
  TO anon
  WITH CHECK (
    user_id IS NULL
    AND status = 'new'
    AND notes IS NULL
    AND type IN ('bug', 'suggestie', 'vraag')
    AND char_length(title) BETWEEN 1 AND 200
    AND char_length(description) BETWEEN 1 AND 5000
  );

-- Users can read/update/delete their own reports
CREATE POLICY "user_select_own_bug_reports" ON bug_reports FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "user_update_own_bug_reports" ON bug_reports FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "user_delete_own_bug_reports" ON bug_reports FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Platform admin can read and update all reports
CREATE POLICY "admin_select_bug_reports" ON bug_reports FOR SELECT
  TO authenticated
  USING (is_current_user_admin());

CREATE POLICY "admin_update_bug_reports" ON bug_reports FOR UPDATE
  TO authenticated
  USING (is_current_user_admin())
  WITH CHECK (is_current_user_admin());
