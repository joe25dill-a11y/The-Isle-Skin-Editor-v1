import { createClient } from '@supabase/supabase-js';
import { IsleSkin, GlitchChannels, SkinMode } from './skinGenerator';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || 'https://placeholder.supabase.co';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || 'placeholder';

export const isSupabaseConfigured =
  supabaseUrl !== 'https://placeholder.supabase.co' && supabaseAnonKey !== 'placeholder';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export class SupabaseError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'SupabaseError';
  }
}

export interface SavedSkin {
  id: string;
  name: string;
  description: string;
  seed: number;
  mode: SkinMode;
  dino_index: number;
  is_female: boolean;
  glitch_channels: GlitchChannels;
  skin_json: IsleSkin;
  upvotes: number;
  created_at: string;
}

export type VoteResult = 'ok' | 'duplicate' | 'error';

export type ReportResult = 'ok' | 'duplicate' | 'error';

export type ReportReason = 'inappropriate' | 'spam' | 'offensive' | 'not_game_content' | 'other';

let memoryVoterId: string | null = null;

export function getVoterId(): string {
  const key = 'isle_voter_id';
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    if (!memoryVoterId) {
      memoryVoterId = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    }
    return memoryVoterId;
  }
}

export function generateSlug(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let slug = '';
  for (let i = 0; i < 8; i++) slug += chars[Math.floor(Math.random() * chars.length)];
  return slug;
}

export async function saveSkin(params: {
  name: string;
  description: string;
  seed: number;
  mode: SkinMode;
  dinoIndex: number;
  isFemale: boolean;
  glitchChannels: GlitchChannels;
  skinJson: IsleSkin;
}): Promise<SavedSkin> {
  const id = generateSlug();
  const { data, error } = await supabase.rpc('save_skin_public', {
    p_session_id: getVoterId(),
    p_id: id,
    p_name: params.name,
    p_description: params.description,
    p_seed: params.seed,
    p_mode: params.mode,
    p_dino_index: params.dinoIndex,
    p_is_female: params.isFemale,
    p_glitch_channels: params.glitchChannels,
    p_skin_json: params.skinJson,
  });
  if (error) throw new SupabaseError(error.message, error);
  if (!data) throw new SupabaseError('Failed to save skin');
  return data as SavedSkin;
}

export async function fetchGallerySkins(orderBy: 'created_at' | 'upvotes' = 'created_at', limit = 24): Promise<SavedSkin[]> {
  const { data, error } = await supabase
    .from('saved_skins')
    .select('*')
    .order(orderBy, { ascending: false })
    .limit(limit);
  if (error) throw new SupabaseError(error.message, error);
  return (data ?? []) as SavedSkin[];
}

export async function fetchSkinById(id: string): Promise<SavedSkin | null> {
  const { data, error } = await supabase
    .from('saved_skins')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new SupabaseError(error.message, error);
  return data as SavedSkin | null;
}

export async function voteSkin(skinId: string): Promise<VoteResult> {
  try {
    const voterId = getVoterId();
    const { data, error } = await supabase.rpc('vote_skin', {
      p_skin_id: skinId,
      p_voter_id: voterId,
    });
    if (error) return 'error';
    return data === true ? 'ok' : 'duplicate';
  } catch {
    return 'error';
  }
}

export async function fetchMyVotes(skinIds: string[]): Promise<Set<string>> {
  if (skinIds.length === 0) return new Set();
  const voterId = getVoterId();
  const { data, error } = await supabase.rpc('get_my_skin_votes', {
    p_voter_id: voterId,
    p_skin_ids: skinIds,
  });
  if (error) throw new SupabaseError(error.message, error);
  return new Set((data ?? []) as string[]);
}

// ── Dino Photos ───────────────────────────────────────────────────────────────

export interface DinoPhoto {
  id: string;
  photo_url: string;
  storage_path: string;
  note: string;
  dino_name: string;
  linked_skin_id: string | null;
  skin_code: string | null;
  upvotes: number;
  created_at: string;
}

export async function uploadDinoPhoto(params: {
  file: File;
  note: string;
  dinoName: string;
  linkedSkinId: string | null;
  skinCode: string | null;
}): Promise<DinoPhoto> {
  const form = new FormData();
  form.append('file', params.file);
  form.append('note', params.note);
  form.append('dinoName', params.dinoName);
  form.append('sessionId', getVoterId());
  if (params.linkedSkinId) form.append('linkedSkinId', params.linkedSkinId);
  if (params.skinCode) form.append('skinCode', params.skinCode);

  const { data, error } = await supabase.functions.invoke('upload-dino-photo', {
    body: form,
  });

  const body = data as { photo?: DinoPhoto; error?: string; code?: string } | null;

  if (body?.error) {
    throw new SupabaseError(body.error);
  }
  if (error) {
    const msg = body?.error ?? error.message ?? 'Upload failed';
    throw new SupabaseError(msg, error);
  }
  if (!body?.photo) {
    throw new SupabaseError('Failed to save photo record');
  }
  return body.photo;
}

export async function fetchDinoPhotos(orderBy: 'created_at' | 'upvotes' = 'created_at', limit = 30): Promise<DinoPhoto[]> {
  const { data, error } = await supabase
    .from('dino_photos')
    .select('*')
    .order(orderBy, { ascending: false })
    .limit(limit);
  if (error) throw new SupabaseError(error.message, error);
  return (data ?? []) as DinoPhoto[];
}

export async function votePhoto(photoId: string): Promise<VoteResult> {
  try {
    const voterId = getVoterId();
    const { data, error } = await supabase.rpc('vote_photo', {
      p_photo_id: photoId,
      p_voter_id: voterId,
    });
    if (error) return 'error';
    return data === true ? 'ok' : 'duplicate';
  } catch {
    return 'error';
  }
}

export async function fetchMyPhotoVotes(photoIds: string[]): Promise<Set<string>> {
  if (photoIds.length === 0) return new Set();
  const voterId = getVoterId();
  const { data, error } = await supabase.rpc('get_my_photo_votes', {
    p_voter_id: voterId,
    p_photo_ids: photoIds,
  });
  if (error) throw new SupabaseError(error.message, error);
  return new Set((data ?? []) as string[]);
}

export async function reportContent(
  contentType: 'skin' | 'photo',
  contentId: string,
  reason: ReportReason,
  details = '',
): Promise<ReportResult> {
  try {
    const { data, error } = await supabase.rpc('report_content', {
      p_session_id: getVoterId(),
      p_content_type: contentType,
      p_content_id: contentId,
      p_reason: reason,
      p_details: details,
    });
    if (error) return 'error';
    return data === true ? 'ok' : 'duplicate';
  } catch {
    return 'error';
  }
}
