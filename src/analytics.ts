import { supabase, getVoterId, isSupabaseConfigured } from './supabase';

export type AnalyticsEvent =
  | 'page_view'
  | 'skin_generate'
  | 'skin_reroll'
  | 'preset_apply'
  | 'skin_copy'
  | 'skin_download'
  | 'skin_save'
  | 'skin_export_png'
  | 'mode_change'
  | 'dino_change'
  | 'photo_upload'
  | 'skin_import';

interface EventPayload {
  event: AnalyticsEvent;
  dinoIndex?: number;
  dinoName?: string;
  mode?: string;
  seed?: number;
  presetName?: string;
  meta?: Record<string, unknown>;
}

export function track(payload: EventPayload): void {
  if (!isSupabaseConfigured) return;
  const sessionId = getVoterId();
  supabase.from('activity_events').insert({
    session_id: sessionId,
    event: payload.event,
    dino_index: payload.dinoIndex ?? null,
    dino_name: payload.dinoName ?? null,
    mode: payload.mode ?? null,
    seed: payload.seed ?? null,
    preset_name: payload.presetName ?? null,
    meta: payload.meta ?? null,
  }).then(() => {});
}
