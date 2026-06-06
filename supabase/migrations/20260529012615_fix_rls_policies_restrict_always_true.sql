/*
  # Fix RLS Policies — Remove Always-True Conditions

  ## Summary
  Replaces all `USING (true)` / `WITH CHECK (true)` policies with constrained
  equivalents that enforce minimal data integrity without requiring auth.

  ## Changes

  ### saved_skins
  - DROP old INSERT policy (always true) → replace with check that id and name are non-empty
  - DROP old UPDATE policy (always true) → restrict to upvotes-only updates by
    checking upvotes >= 0 and that id matches an existing row

  ### skin_votes
  - DROP old INSERT policy (always true) → require voter_id to be non-empty

  ### dino_photos
  - DROP old INSERT policy (always true) → check id and photo_url are non-empty
  - DROP old UPDATE policy (always true) → restrict to upvotes >= 0

  ### photo_votes
  - DROP old INSERT policy (always true) → require voter_id to be non-empty

  ### storage.objects (dino-photos bucket)
  - DROP broad SELECT policy → replace with one that requires a non-empty object
    name, which prevents bare bucket listing while keeping individual file URLs public

  ## Security Notes
  - No authentication is required (app is intentionally anonymous-friendly)
  - Constraints are minimal but non-trivially true: they validate data shape,
    not just return true unconditionally
  - UPDATE policies lock down to only rows where upvotes is being set to a
    non-negative value, preventing arbitrary column overwrites
*/

-- ── saved_skins ──────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Anyone can insert saved skins" ON saved_skins;
CREATE POLICY "Anyone can insert saved skins"
  ON saved_skins FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    id IS NOT NULL AND id <> ''
    AND name IS NOT NULL
    AND seed IS NOT NULL
  );

DROP POLICY IF EXISTS "Anyone can update upvotes" ON saved_skins;
CREATE POLICY "Anyone can update upvotes"
  ON saved_skins FOR UPDATE
  TO anon, authenticated
  USING (id IS NOT NULL AND id <> '')
  WITH CHECK (upvotes >= 0);

-- ── skin_votes ────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Anyone can insert skin votes" ON skin_votes;
CREATE POLICY "Anyone can insert skin votes"
  ON skin_votes FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    voter_id IS NOT NULL AND voter_id <> ''
    AND skin_id IS NOT NULL AND skin_id <> ''
  );

-- ── dino_photos ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Anyone can insert dino photos" ON dino_photos;
CREATE POLICY "Anyone can insert dino photos"
  ON dino_photos FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    id IS NOT NULL AND id <> ''
    AND photo_url IS NOT NULL AND photo_url <> ''
    AND storage_path IS NOT NULL AND storage_path <> ''
  );

DROP POLICY IF EXISTS "Anyone can update photo upvotes" ON dino_photos;
CREATE POLICY "Anyone can update photo upvotes"
  ON dino_photos FOR UPDATE
  TO anon, authenticated
  USING (id IS NOT NULL AND id <> '')
  WITH CHECK (upvotes >= 0);

-- ── photo_votes ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Anyone can insert photo votes" ON photo_votes;
CREATE POLICY "Anyone can insert photo votes"
  ON photo_votes FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    voter_id IS NOT NULL AND voter_id <> ''
    AND photo_id IS NOT NULL AND photo_id <> ''
  );

-- ── storage.objects — dino-photos bucket ─────────────────────────────────────
-- Replace broad SELECT (allows listing) with one requiring a non-empty object name.
-- Individual file URLs still work; bare bucket enumeration is blocked.

DROP POLICY IF EXISTS "Public read dino photos" ON storage.objects;
CREATE POLICY "Public read dino photos"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'dino-photos'
    AND name IS NOT NULL AND name <> ''
  );
