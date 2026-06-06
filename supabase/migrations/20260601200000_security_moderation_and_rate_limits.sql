/*
  # Security: rate limits, moderated uploads, vote privacy, flagged evidence

  - Rate-limit helper for vote RPCs and Edge Functions
  - Replace public vote-table SELECT with scoped RPCs
  - Remove anonymous direct photo/skin uploads (Edge Function + save_skin_public RPC)
  - Private flagged_photos table + storage bucket for rejected NSFW evidence
*/

-- ── Rate limits ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS rate_limits (
  rate_key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 0,
  window_start timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION check_and_increment_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_row rate_limits%ROWTYPE;
BEGIN
  IF p_key IS NULL OR p_key = '' OR p_limit <= 0 THEN
    RETURN false;
  END IF;

  SELECT * INTO v_row FROM rate_limits WHERE rate_key = p_key FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO rate_limits (rate_key, count, window_start) VALUES (p_key, 1, v_now);
    RETURN true;
  END IF;

  IF v_now > v_row.window_start + make_interval(secs => p_window_seconds) THEN
    UPDATE rate_limits SET count = 1, window_start = v_now WHERE rate_key = p_key;
    RETURN true;
  END IF;

  IF v_row.count >= p_limit THEN
    RETURN false;
  END IF;

  UPDATE rate_limits SET count = count + 1 WHERE rate_key = p_key;
  RETURN true;
END;
$$;

REVOKE ALL ON rate_limits FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION check_and_increment_rate_limit(text, integer, integer) TO service_role;

-- ── Flagged / quarantined uploads (evidence for moderation) ───────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dino-photos-flagged',
  'dino-photos-flagged',
  false,
  8388608,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS flagged_photos (
  id text PRIMARY KEY,
  storage_path text NOT NULL,
  reason text NOT NULL DEFAULT 'nsfw',
  nsfw_score numeric,
  ip_hash text,
  session_id text,
  note text NOT NULL DEFAULT '',
  dino_name text NOT NULL DEFAULT '',
  original_filename text NOT NULL DEFAULT '',
  content_type text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE flagged_photos ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: evidence readable only via service_role / dashboard.

CREATE INDEX IF NOT EXISTS idx_flagged_photos_created_at ON flagged_photos(created_at DESC);

-- ── Vote privacy: scoped read RPCs ────────────────────────────────────────────

DROP POLICY IF EXISTS "Anyone can read skin votes" ON skin_votes;
DROP POLICY IF EXISTS "Anyone can read photo votes" ON photo_votes;

CREATE OR REPLACE FUNCTION get_my_skin_votes(p_voter_id text, p_skin_ids text[])
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT skin_id FROM skin_votes
  WHERE voter_id = p_voter_id
    AND p_skin_ids IS NOT NULL
    AND cardinality(p_skin_ids) > 0
    AND skin_id = ANY(p_skin_ids);
$$;

CREATE OR REPLACE FUNCTION get_my_photo_votes(p_voter_id text, p_photo_ids text[])
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT photo_id FROM photo_votes
  WHERE voter_id = p_voter_id
    AND p_photo_ids IS NOT NULL
    AND cardinality(p_photo_ids) > 0
    AND photo_id = ANY(p_photo_ids);
$$;

GRANT EXECUTE ON FUNCTION get_my_skin_votes(text, text[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_my_photo_votes(text, text[]) TO anon, authenticated;

-- ── Vote RPCs with rate limits ────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION vote_skin(p_skin_id text, p_voter_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_skin_id IS NULL OR p_skin_id = '' OR p_voter_id IS NULL OR p_voter_id = '' THEN
    RETURN false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM saved_skins WHERE id = p_skin_id) THEN
    RETURN false;
  END IF;
  IF NOT check_and_increment_rate_limit('vote_skin:' || p_voter_id, 60, 3600) THEN
    RETURN false;
  END IF;

  INSERT INTO skin_votes (skin_id, voter_id) VALUES (p_skin_id, p_voter_id);
  UPDATE saved_skins SET upvotes = upvotes + 1 WHERE id = p_skin_id;
  RETURN true;
EXCEPTION
  WHEN unique_violation THEN
    RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION vote_photo(p_photo_id text, p_voter_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_photo_id IS NULL OR p_photo_id = '' OR p_voter_id IS NULL OR p_voter_id = '' THEN
    RETURN false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM dino_photos WHERE id = p_photo_id) THEN
    RETURN false;
  END IF;
  IF NOT check_and_increment_rate_limit('vote_photo:' || p_voter_id, 60, 3600) THEN
    RETURN false;
  END IF;

  INSERT INTO photo_votes (photo_id, voter_id) VALUES (p_photo_id, p_voter_id);
  UPDATE dino_photos SET upvotes = upvotes + 1 WHERE id = p_photo_id;
  RETURN true;
EXCEPTION
  WHEN unique_violation THEN
    RETURN false;
END;
$$;

GRANT EXECUTE ON FUNCTION vote_skin(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION vote_photo(text, text) TO anon, authenticated;

-- ── Public skin save with rate limit ──────────────────────────────────────────

CREATE OR REPLACE FUNCTION save_skin_public(
  p_session_id text,
  p_name text,
  p_description text,
  p_seed integer,
  p_mode text,
  p_dino_index integer,
  p_is_female boolean,
  p_glitch_channels jsonb,
  p_skin_json jsonb,
  p_id text
)
RETURNS saved_skins
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row saved_skins%ROWTYPE;
BEGIN
  IF p_session_id IS NULL OR p_session_id = '' THEN
    RAISE EXCEPTION 'session required';
  END IF;
  IF p_id IS NULL OR p_id = '' OR p_name IS NULL OR trim(p_name) = '' THEN
    RAISE EXCEPTION 'invalid skin data';
  END IF;
  IF NOT check_and_increment_rate_limit('save_skin:' || p_session_id, 10, 3600) THEN
    RAISE EXCEPTION 'rate limit exceeded — try again later';
  END IF;

  INSERT INTO saved_skins (
    id, name, description, seed, mode, dino_index, is_female, glitch_channels, skin_json
  ) VALUES (
    p_id,
    left(trim(p_name), 48),
    left(coalesce(p_description, ''), 200),
    p_seed,
    p_mode,
    p_dino_index,
    p_is_female,
    coalesce(p_glitch_channels, '{}'::jsonb),
    coalesce(p_skin_json, '{}'::jsonb)
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

GRANT EXECUTE ON FUNCTION save_skin_public(text, text, text, integer, text, integer, boolean, jsonb, jsonb, text) TO anon, authenticated;

-- ── Lock down direct uploads (Edge Function uses service_role) ────────────────

DROP POLICY IF EXISTS "Anyone can upload dino photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can insert dino photos" ON dino_photos;
DROP POLICY IF EXISTS "Anyone can insert saved skins" ON saved_skins;
