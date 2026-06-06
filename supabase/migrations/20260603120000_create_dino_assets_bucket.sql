/*
  # Public read-only CDN bucket for 3D skin editor assets (meshes + textures)

  Mirrors GitHub layout: species/{dino-id}/mesh.glb, pattern-*.png, etc.
  Upload via Dashboard/CLI only — no anon INSERT/UPDATE/DELETE policies.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dino-assets',
  'dino-assets',
  true,
  104857600,  -- 100 MB per file (GLBs)
  NULL
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = EXCLUDED.file_size_limit;

DROP POLICY IF EXISTS "Public read dino assets" ON storage.objects;

CREATE POLICY "Public read dino assets"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'dino-assets'
    AND name IS NOT NULL
    AND name <> ''
  );
