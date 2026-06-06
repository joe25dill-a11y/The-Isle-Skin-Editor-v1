/*
  # Harden RLS — remove permissive UPDATE/DELETE

  Upvotes are handled exclusively by SECURITY DEFINER vote_skin / vote_photo RPCs.
  Anonymous clients can no longer UPDATE arbitrary columns on gallery rows or
  DELETE objects from the dino-photos storage bucket.
*/

DROP POLICY IF EXISTS "Anyone can update upvotes" ON saved_skins;
DROP POLICY IF EXISTS "Anyone can update photo upvotes" ON dino_photos;

DROP POLICY IF EXISTS "Anyone can delete own dino photos" ON storage.objects;
