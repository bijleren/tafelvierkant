CREATE TABLE IF NOT EXISTS app_ratings (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  app_id        text NOT NULL CHECK (char_length(app_id) BETWEEN 1 AND 100),
  rating        int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment       text CHECK (comment IS NULL OR char_length(comment) <= 2000),
  user_id       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email    text,
  session_ms    bigint,
  url           text,
  user_agent    text,
  locale        text
);

ALTER TABLE app_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth_insert_app_ratings" ON app_ratings FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND rating BETWEEN 1 AND 5
    AND char_length(app_id) BETWEEN 1 AND 100
    AND (comment IS NULL OR char_length(comment) <= 2000)
  );

CREATE POLICY "anon_insert_app_ratings" ON app_ratings FOR INSERT
  TO anon
  WITH CHECK (
    user_id IS NULL
    AND rating BETWEEN 1 AND 5
    AND char_length(app_id) BETWEEN 1 AND 100
    AND (comment IS NULL OR char_length(comment) <= 2000)
  );

CREATE POLICY "admin_select_app_ratings" ON app_ratings FOR SELECT
  TO authenticated
  USING (is_current_user_admin());
