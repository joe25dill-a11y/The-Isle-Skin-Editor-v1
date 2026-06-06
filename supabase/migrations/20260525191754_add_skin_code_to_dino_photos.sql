/*
  # Add skin_code column to dino_photos

  ## Summary
  Adds an optional skin_code column to the dino_photos table so users can
  attach a raw skin JSON string directly to a community photo upload.

  ## Changes
  - dino_photos: new nullable text column `skin_code`
    - Stores the full skin JSON string (the same format pasted into the game)
    - Null when the uploader did not attach a code
    - No size limit enforced at DB level (skin codes are typically ~500 chars)

  ## Notes
  - No RLS changes needed — existing policies already cover the full row
  - Backwards compatible: existing rows get skin_code = NULL automatically
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'dino_photos' AND column_name = 'skin_code'
  ) THEN
    ALTER TABLE dino_photos ADD COLUMN skin_code text DEFAULT NULL;
  END IF;
END $$;
