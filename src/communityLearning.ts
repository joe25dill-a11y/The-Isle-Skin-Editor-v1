import { GenerationBias, DEFAULT_BIAS, IsleSkin, SkinMode } from './skinGenerator';
import { SavedSkin, fetchGallerySkins, isSupabaseConfigured, supabase, SupabaseError } from './supabase';

export interface CommunityStats {
  totalSkins: number;
  topDinoIndex: number | null;
  topMode: SkinMode | null;
  modeCounts: Record<string, number>;
  dinoCounts: Record<string, number>;
  totalUpvotes: number;
}

export interface CommunityInsights {
  trending: SavedSkin[];
  stats: CommunityStats;
  suggestedBias: GenerationBias;
  topPresets: { name: string; count: number }[];
  fetchedAt: string;
}

function clampBias(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

/** Estimate generation bias from a saved skin's colors and mode. */
export function estimateBiasFromSkin(skinJson: IsleSkin, mode: SkinMode): GenerationBias {
  const channels = [
    skinJson.BodyColor,
    skinJson.FlankColor,
    skinJson.UnderbellyColor,
    skinJson.MarkingsColor,
  ];

  let brightnessSum = 0;
  let brightnessN = 0;
  let spreadSum = 0;
  let negativeCount = 0;
  let channelCount = 0;

  for (const c of channels) {
    for (const v of [c.R, c.G, c.B]) {
      channelCount += 1;
      if (v < 0) negativeCount += 1;
      if (v >= 0 && v <= 1) {
        brightnessSum += v * 100;
        brightnessN += 1;
      } else if (v > 1 && v <= 3000) {
        brightnessSum += (v / 3000) * 100;
        brightnessN += 1;
      }
    }
    const vals = [c.R, c.G, c.B].filter(v => v >= 0 && v <= 3000);
    if (vals.length >= 2) {
      spreadSum += Math.max(...vals) - Math.min(...vals);
    }
  }

  const brightness = brightnessN > 0 ? brightnessSum / brightnessN : 50;
  const avgSpread = spreadSum / Math.max(1, channels.length);
  const saturation = mode === 'albino'
    ? 25
    : clampBias(30 + (avgSpread / 3000) * 70);

  let negativity = mode === 'glitch' ? 70 : 25;
  if (channelCount > 0) {
    negativity = clampBias(negativity + (negativeCount / channelCount) * 40);
  }

  return {
    brightness: clampBias(brightness),
    negativity: clampBias(negativity),
    saturation: clampBias(saturation),
  };
}

/** Weighted average bias from community saves (upvotes + 1 as weight). */
export function aggregateCommunityBias(skins: SavedSkin[]): GenerationBias {
  if (skins.length === 0) return { ...DEFAULT_BIAS };

  let wBrightness = 0;
  let wNegativity = 0;
  let wSaturation = 0;
  let totalWeight = 0;

  for (const s of skins) {
    const w = s.upvotes + 1;
    const b = estimateBiasFromSkin(s.skin_json, s.mode as SkinMode);
    wBrightness += b.brightness * w;
    wNegativity += b.negativity * w;
    wSaturation += b.saturation * w;
    totalWeight += w;
  }

  if (totalWeight === 0) return { ...DEFAULT_BIAS };

  return {
    brightness: clampBias(wBrightness / totalWeight),
    negativity: clampBias(wNegativity / totalWeight),
    saturation: clampBias(wSaturation / totalWeight),
  };
}

export function computeStatsFromSkins(skins: SavedSkin[]): CommunityStats {
  const modeCounts: Record<string, number> = {};
  const dinoCounts: Record<string, number> = {};
  let totalUpvotes = 0;

  for (const s of skins) {
    modeCounts[s.mode] = (modeCounts[s.mode] ?? 0) + 1;
    dinoCounts[String(s.dino_index)] = (dinoCounts[String(s.dino_index)] ?? 0) + 1;
    totalUpvotes += s.upvotes;
  }

  let topDinoIndex: number | null = null;
  let topDinoN = 0;
  for (const [k, n] of Object.entries(dinoCounts)) {
    if (n > topDinoN) { topDinoIndex = Number(k); topDinoN = n; }
  }

  let topMode: SkinMode | null = null;
  let topModeN = 0;
  for (const [k, n] of Object.entries(modeCounts)) {
    if (n > topModeN) { topMode = k as SkinMode; topModeN = n; }
  }

  return {
    totalSkins: skins.length,
    topDinoIndex,
    topMode,
    modeCounts,
    dinoCounts,
    totalUpvotes,
  };
}

/** Blend user bias with community-suggested bias (communityStyle weight 0–1). */
export function mergeWithCommunityBias(
  userBias: GenerationBias,
  communityBias: GenerationBias,
  communityWeight = 0.35,
): GenerationBias {
  const u = 1 - communityWeight;
  return {
    brightness: clampBias(userBias.brightness * u + communityBias.brightness * communityWeight),
    negativity: clampBias(userBias.negativity * u + communityBias.negativity * communityWeight),
    saturation: clampBias(userBias.saturation * u + communityBias.saturation * communityWeight),
  };
}

function insightsFromSkins(skins: SavedSkin[], topPresets: { name: string; count: number }[] = []): CommunityInsights {
  const trending = [...skins].sort((a, b) => b.upvotes - a.upvotes || b.created_at.localeCompare(a.created_at)).slice(0, 12);
  return {
    trending,
    stats: computeStatsFromSkins(skins),
    suggestedBias: aggregateCommunityBias(trending.length > 0 ? trending : skins),
    topPresets,
    fetchedAt: new Date().toISOString(),
  };
}

/** Client-side fetch: aggregates public saved_skins (works without new RPC). */
export async function fetchCommunityInsights(limit = 40): Promise<CommunityInsights | null> {
  if (!isSupabaseConfigured) return null;

  try {
    const { data, error } = await supabase.rpc('get_community_insights', { p_skin_limit: limit });
    if (!error && data) {
      const parsed = data as {
        trending?: SavedSkin[];
        stats?: CommunityStats;
        suggested_bias?: GenerationBias;
        top_presets?: { name: string; count: number }[];
      };
      if (parsed.trending && parsed.stats && parsed.suggested_bias) {
        return {
          trending: parsed.trending,
          stats: parsed.stats,
          suggestedBias: parsed.suggested_bias,
          topPresets: parsed.top_presets ?? [],
          fetchedAt: new Date().toISOString(),
        };
      }
    }
  } catch {
    // fall through to client-side aggregation
  }

  try {
    const skins = await fetchGallerySkins('upvotes', limit);
    return insightsFromSkins(skins);
  } catch (err) {
    if (err instanceof SupabaseError) throw err;
    throw new SupabaseError('Failed to load community insights');
  }
}
