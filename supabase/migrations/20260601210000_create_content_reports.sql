/*
  # Community content reports

  Anonymous users can report gallery skins or photos for moderation review.
  Insert-only via report_content RPC; no client read access.
*/

CREATE TABLE IF NOT EXISTS content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL CHECK (content_type IN ('skin', 'photo')),
  content_id text NOT NULL,
  reporter_session_id text NOT NULL,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (content_type, content_id, reporter_session_id)
);

ALTER TABLE content_reports ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_content_reports_created_at ON content_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_reports_content ON content_reports(content_type, content_id);

CREATE OR REPLACE FUNCTION report_content(
  p_session_id text,
  p_content_type text,
  p_content_id text,
  p_reason text,
  p_details text DEFAULT ''
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_session_id IS NULL OR p_session_id = '' THEN
    RETURN false;
  END IF;
  IF p_content_type NOT IN ('skin', 'photo') THEN
    RETURN false;
  END IF;
  IF p_content_id IS NULL OR p_content_id = '' THEN
    RETURN false;
  END IF;
  IF p_reason IS NULL OR trim(p_reason) = '' THEN
    RETURN false;
  END IF;

  IF p_content_type = 'skin' AND NOT EXISTS (SELECT 1 FROM saved_skins WHERE id = p_content_id) THEN
    RETURN false;
  END IF;
  IF p_content_type = 'photo' AND NOT EXISTS (SELECT 1 FROM dino_photos WHERE id = p_content_id) THEN
    RETURN false;
  END IF;

  IF NOT check_and_increment_rate_limit('report:' || p_session_id, 15, 3600) THEN
    RETURN false;
  END IF;

  INSERT INTO content_reports (content_type, content_id, reporter_session_id, reason, details)
  VALUES (
    p_content_type,
    p_content_id,
    p_session_id,
    left(trim(p_reason), 64),
    left(coalesce(p_details, ''), 500)
  );

  RETURN true;
EXCEPTION
  WHEN unique_violation THEN
    RETURN false;
END;
$$;

GRANT EXECUTE ON FUNCTION report_content(text, text, text, text, text) TO anon, authenticated;
