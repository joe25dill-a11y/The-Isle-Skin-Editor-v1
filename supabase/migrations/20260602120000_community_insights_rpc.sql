/*
  # Community insights RPC

  Returns aggregated public stats from saved_skins plus anonymous activity
  signals (preset popularity). Callable by anon/authenticated clients.
  activity_events remains insert-only for clients; this function reads it via SECURITY DEFINER.
*/

CREATE OR REPLACE FUNCTION get_community_insights(p_skin_limit integer DEFAULT 40)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_trending jsonb;
  v_stats jsonb;
  v_suggested_bias jsonb;
  v_top_presets jsonb;
  v_total integer;
  v_top_dino integer;
  v_top_mode text;
BEGIN
  p_skin_limit := LEAST(GREATEST(COALESCE(p_skin_limit, 40), 1), 100);

  SELECT COALESCE(jsonb_agg(row_to_json(t)::jsonb ORDER BY t.upvotes DESC, t.created_at DESC), '[]'::jsonb)
  INTO v_trending
  FROM (
    SELECT id, name, description, seed, mode, dino_index, is_female,
           glitch_channels, skin_json, upvotes, created_at
    FROM saved_skins
    ORDER BY upvotes DESC, created_at DESC
    LIMIT p_skin_limit
  ) t;

  SELECT COUNT(*)::integer INTO v_total FROM saved_skins;

  SELECT dino_index INTO v_top_dino
  FROM saved_skins
  GROUP BY dino_index
  ORDER BY COUNT(*) DESC
  LIMIT 1;

  SELECT mode INTO v_top_mode
  FROM saved_skins
  GROUP BY mode
  ORDER BY COUNT(*) DESC
  LIMIT 1;

  SELECT jsonb_build_object(
    'totalSkins', v_total,
    'topDinoIndex', v_top_dino,
    'topMode', v_top_mode,
    'modeCounts', COALESCE((
      SELECT jsonb_object_agg(mode, cnt)
      FROM (SELECT mode, COUNT(*)::integer AS cnt FROM saved_skins GROUP BY mode) m
    ), '{}'::jsonb),
    'dinoCounts', COALESCE((
      SELECT jsonb_object_agg(dino_index::text, cnt)
      FROM (SELECT dino_index, COUNT(*)::integer AS cnt FROM saved_skins GROUP BY dino_index) d
    ), '{}'::jsonb),
    'totalUpvotes', COALESCE((SELECT SUM(upvotes)::integer FROM saved_skins), 0)
  ) INTO v_stats;

  -- Weighted average brightness / negativity / saturation from saved skins
  SELECT jsonb_build_object(
    'brightness', COALESCE(ROUND(AVG(
      CASE
        WHEN (skin_json->'BodyColor'->>'R')::numeric BETWEEN 0 AND 1
          THEN ((skin_json->'BodyColor'->>'R')::numeric * 100)
        WHEN (skin_json->'BodyColor'->>'R')::numeric BETWEEN 1 AND 3000
          THEN ((skin_json->'BodyColor'->>'R')::numeric / 3000.0 * 100)
        ELSE 50
      END
    )), 50),
    'negativity', COALESCE(ROUND(AVG(
      CASE WHEN mode = 'glitch' THEN 75 ELSE 25 END
    )), 50),
    'saturation', COALESCE(ROUND(AVG(
      CASE WHEN mode = 'albino' THEN 25 ELSE 55 END
    )), 50)
  ) INTO v_suggested_bias
  FROM saved_skins
  WHERE skin_json IS NOT NULL AND skin_json <> '{}'::jsonb;

  IF v_suggested_bias IS NULL THEN
    v_suggested_bias := '{"brightness":50,"negativity":50,"saturation":50}'::jsonb;
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('name', preset_name, 'count', cnt) ORDER BY cnt DESC), '[]'::jsonb)
  INTO v_top_presets
  FROM (
    SELECT preset_name, COUNT(*)::integer AS cnt
    FROM activity_events
    WHERE event = 'preset_apply' AND preset_name IS NOT NULL AND preset_name <> ''
    GROUP BY preset_name
    ORDER BY cnt DESC
    LIMIT 8
  ) p;

  RETURN jsonb_build_object(
    'trending', v_trending,
    'stats', v_stats,
    'suggested_bias', v_suggested_bias,
    'top_presets', v_top_presets
  );
END;
$$;

REVOKE ALL ON FUNCTION get_community_insights(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_community_insights(integer) TO anon, authenticated;
