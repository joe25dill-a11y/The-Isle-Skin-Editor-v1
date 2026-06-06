/*
  # Atomic vote RPC functions

  Replaces client-side read-then-write upvote logic with a single transaction.
  Returns false when the voter has already voted (unique constraint on vote tables).
*/

CREATE OR REPLACE FUNCTION vote_skin(p_skin_id text, p_voter_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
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
