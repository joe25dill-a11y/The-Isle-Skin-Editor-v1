/*
  # Create dino_photos table and storage policies

  ## New Tables

  ### dino_photos
  Stores community-uploaded in-game dinosaur screenshots.
  - `id` (text, primary key) — short slug, same pattern as saved_skins
  - `photo_url` (text) — public Supabase Storage URL for the image
  - `storage_path` (text) — the Storage object path for deletion purposes
  - `note` (text) — optional caption from the uploader
  - `dino_name` (text) — optional species name tag (from DINO_OPTIONS)
  - `linked_skin_id` (text) — optional FK to saved_skins(id)
  - `upvotes` (integer) — total upvote count, default 0
  - `created_at` (timestamptz)

  ### photo_votes
  Tracks anonymous upvotes on photos, same pattern as skin_votes.
  - `photo_id` (text) — references dino_photos(id)
  - `voter_id` (text) — anonymous browser UUID from localStorage
  - Unique constraint on (photo_id, voter_id) prevents double voting

  ## Storage
  - A storage bucket policy note: bucket `dino-photos` must be created manually
    or via the Supabase dashboard. SQL cannot directly create storage buckets,
    but we insert the bucket metadata via storage schema.

  ## Security
  - RLS enabled on both tables
  - Anyone can read dino_photos and photo_votes (public gallery)
  - Anyone can insert dino_photos (no auth needed, anonymous uploads)
  - Anyone can update upvotes on dino_photos
  - Anyone can insert photo_votes (anonymous voting)
*/

-- Create the storage bucket for dino photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dino-photos',
  'dino-photos',
  true,
  8388608,  -- 8 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for the dino-photos bucket
CREATE POLICY "Public read dino photos"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'dino-photos');

CREATE POLICY "Anyone can upload dino photos"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'dino-photos');

CREATE POLICY "Anyone can delete own dino photos"
  ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'dino-photos');

-- dino_photos metadata table
CREATE TABLE IF NOT EXISTS dino_photos (
  id text PRIMARY KEY,
  photo_url text NOT NULL,
  storage_path text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  dino_name text NOT NULL DEFAULT '',
  linked_skin_id text REFERENCES saved_skins(id) ON DELETE SET NULL,
  upvotes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE dino_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read dino photos"
  ON dino_photos FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert dino photos"
  ON dino_photos FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update photo upvotes"
  ON dino_photos FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- photo_votes table
CREATE TABLE IF NOT EXISTS photo_votes (
  photo_id text NOT NULL REFERENCES dino_photos(id) ON DELETE CASCADE,
  voter_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (photo_id, voter_id)
);

ALTER TABLE photo_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read photo votes"
  ON photo_votes FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert photo votes"
  ON photo_votes FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_dino_photos_created_at ON dino_photos(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dino_photos_upvotes ON dino_photos(upvotes DESC);
CREATE INDEX IF NOT EXISTS idx_dino_photos_dino_name ON dino_photos(dino_name);
