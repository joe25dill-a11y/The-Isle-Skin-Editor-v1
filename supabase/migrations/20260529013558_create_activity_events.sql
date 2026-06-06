/*
  # Create activity_events table

  ## Summary
  Adds a lightweight analytics table to track anonymous visitor activity.
  No personally identifiable information is stored — only behavioral signals
  that help understand how people use Isle Skin Lab.

  ## New Tables

  ### activity_events
  Each row represents one trackable action performed by a visitor.

  Columns:
  - `id`         (uuid, pk)         — auto-generated row ID
  - `session_id` (text, not null)   — anonymous session UUID from localStorage (same voter_id pattern)
  - `event`      (text, not null)   — event name, e.g. 'page_view', 'skin_generate', 'preset_apply'
  - `dino_index` (integer)          — which dino was active (null if not applicable)
  - `dino_name`  (text)             — human-readable dino name for convenience
  - `mode`       (text)             — skin mode: normal, albino, glitch (null if not applicable)
  - `seed`       (integer)          — seed used (null if not applicable)
  - `preset_name`(text)             — preset name if event = preset_apply
  - `meta`       (jsonb)            — catch-all for extra context (e.g. rarity, export format)
  - `created_at` (timestamptz)      — when the event occurred

  ## Security
  - RLS enabled
  - Anyone (anon + authenticated) can INSERT events — required for anonymous tracking
  - Only service_role can SELECT events (analytics are internal; visitors cannot read others' activity)
  - INSERT policy requires session_id and event to be non-empty strings

  ## Notes
  - No auth required: all tracking is anonymous, keyed by localStorage session UUID
  - The table is append-only from the client — no UPDATE or DELETE policies
  - Indexes on event + created_at for efficient aggregation queries
*/

CREATE TABLE IF NOT EXISTS activity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  event text NOT NULL,
  dino_index integer DEFAULT NULL,
  dino_name text DEFAULT NULL,
  mode text DEFAULT NULL,
  seed integer DEFAULT NULL,
  preset_name text DEFAULT NULL,
  meta jsonb DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE activity_events ENABLE ROW LEVEL SECURITY;

-- Visitors can write their own events
CREATE POLICY "Anyone can insert activity events"
  ON activity_events FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    session_id IS NOT NULL AND session_id <> ''
    AND event IS NOT NULL AND event <> ''
  );

-- Only server-side (service_role) can read analytics data
-- No SELECT policy for anon/authenticated = no client-side read access

CREATE INDEX IF NOT EXISTS idx_activity_events_event ON activity_events(event);
CREATE INDEX IF NOT EXISTS idx_activity_events_created_at ON activity_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_events_session_id ON activity_events(session_id);
CREATE INDEX IF NOT EXISTS idx_activity_events_dino_index ON activity_events(dino_index);
