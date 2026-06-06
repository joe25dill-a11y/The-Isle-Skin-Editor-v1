/*
  # Create saved_skins and skin_votes tables

  ## New Tables

  ### saved_skins
  Stores community-saved dinosaur skins from Isle Skin Lab.
  - `id` (text, primary key) — short nanoid slug for URL sharing
  - `name` (text) — user-provided skin name
  - `description` (text) — optional description
  - `seed` (integer) — RNG seed used to generate the base skin
  - `mode` (text) — skin mode: normal, albino, or glitch
  - `dino_index` (integer) — index into DINO_OPTIONS (0–19)
  - `is_female` (boolean) — gender flag
  - `glitch_channels` (jsonb) — per-channel glitch toggle state
  - `skin_json` (jsonb) — full IsleSkin object with all 7 color channels
  - `upvotes` (integer) — total upvote count, default 0
  - `created_at` (timestamptz) — creation timestamp

  ### skin_votes
  Tracks which anonymous voters have upvoted which skins.
  - `skin_id` (text) — references saved_skins(id)
  - `voter_id` (text) — anonymous browser UUID from localStorage
  - `created_at` (timestamptz)
  - Unique constraint on (skin_id, voter_id) prevents double voting

  ## Security
  - RLS enabled on both tables
  - Anyone can read saved_skins (public gallery)
  - Anyone can insert into saved_skins (no auth needed)
  - Anyone can update upvotes on saved_skins (vote counter)
  - Anyone can insert skin_votes (anonymous voting)
  - Anyone can read skin_votes (to check if already voted)
*/

CREATE TABLE IF NOT EXISTS saved_skins (
  id text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  seed integer NOT NULL,
  mode text NOT NULL DEFAULT 'normal',
  dino_index integer NOT NULL DEFAULT 0,
  is_female boolean NOT NULL DEFAULT false,
  glitch_channels jsonb NOT NULL DEFAULT '{}',
  skin_json jsonb NOT NULL DEFAULT '{}',
  upvotes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE saved_skins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read saved skins"
  ON saved_skins FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert saved skins"
  ON saved_skins FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update upvotes"
  ON saved_skins FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS skin_votes (
  skin_id text NOT NULL REFERENCES saved_skins(id) ON DELETE CASCADE,
  voter_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (skin_id, voter_id)
);

ALTER TABLE skin_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read skin votes"
  ON skin_votes FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert skin votes"
  ON skin_votes FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_saved_skins_created_at ON saved_skins(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_skins_upvotes ON saved_skins(upvotes DESC);
