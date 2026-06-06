import { GenerationBias, SkinMode } from './skinGenerator';

const STORAGE_KEY = 'isle-learning-profile';

export type PersonalAction =
  | 'reroll'
  | 'save'
  | 'export'
  | 'copy'
  | 'preset_apply'
  | 'mode_change'
  | 'dino_change'
  | 'gallery_load';

export interface PersonalProfile {
  dinoCounts: Record<string, number>;
  modeCounts: Record<string, number>;
  presetCounts: Record<string, number>;
  biasSamples: GenerationBias[];
  rerollCount: number;
  saveCount: number;
  exportCount: number;
  lastUpdated: string;
}

const EMPTY_PROFILE: PersonalProfile = {
  dinoCounts: {},
  modeCounts: {},
  presetCounts: {},
  biasSamples: [],
  rerollCount: 0,
  saveCount: 0,
  exportCount: 0,
  lastUpdated: new Date(0).toISOString(),
};

export function loadPersonalProfile(): PersonalProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_PROFILE };
    const parsed = JSON.parse(raw) as PersonalProfile;
    return {
      ...EMPTY_PROFILE,
      ...parsed,
      dinoCounts: parsed.dinoCounts ?? {},
      modeCounts: parsed.modeCounts ?? {},
      presetCounts: parsed.presetCounts ?? {},
      biasSamples: Array.isArray(parsed.biasSamples) ? parsed.biasSamples.slice(-20) : [],
    };
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

function savePersonalProfile(profile: PersonalProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...profile,
      biasSamples: profile.biasSamples.slice(-20),
      lastUpdated: new Date().toISOString(),
    }));
  } catch {
    // storage full or private mode
  }
}

export interface RecordPersonalParams {
  action: PersonalAction;
  dinoIndex?: number;
  mode?: SkinMode;
  presetName?: string;
  bias?: GenerationBias;
}

export function recordPersonalAction(params: RecordPersonalParams): PersonalProfile {
  const profile = loadPersonalProfile();

  if (params.dinoIndex !== undefined) {
    const key = String(params.dinoIndex);
    profile.dinoCounts[key] = (profile.dinoCounts[key] ?? 0) + 1;
  }
  if (params.mode) {
    profile.modeCounts[params.mode] = (profile.modeCounts[params.mode] ?? 0) + 1;
  }
  if (params.presetName) {
    profile.presetCounts[params.presetName] = (profile.presetCounts[params.presetName] ?? 0) + 1;
  }
  if (params.bias) {
    profile.biasSamples.push(params.bias);
    if (profile.biasSamples.length > 20) profile.biasSamples = profile.biasSamples.slice(-20);
  }

  switch (params.action) {
    case 'reroll':
      profile.rerollCount += 1;
      break;
    case 'save':
      profile.saveCount += 1;
      break;
    case 'export':
    case 'copy':
      profile.exportCount += 1;
      break;
    default:
      break;
  }

  savePersonalProfile(profile);
  return profile;
}

function topKey(counts: Record<string, number>): string | null {
  let best: string | null = null;
  let bestN = 0;
  for (const [k, n] of Object.entries(counts)) {
    if (n > bestN) { best = k; bestN = n; }
  }
  return best;
}

function averageBias(samples: GenerationBias[]): GenerationBias | null {
  if (samples.length === 0) return null;
  const sum = samples.reduce(
    (acc, b) => ({
      brightness: acc.brightness + b.brightness,
      negativity: acc.negativity + b.negativity,
      saturation: acc.saturation + b.saturation,
    }),
    { brightness: 0, negativity: 0, saturation: 0 },
  );
  const n = samples.length;
  return {
    brightness: Math.round(sum.brightness / n),
    negativity: Math.round(sum.negativity / n),
    saturation: Math.round(sum.saturation / n),
  };
}

export interface PersonalSuggestion {
  id: string;
  message: string;
  dinoIndex?: number;
  mode?: SkinMode;
  bias?: GenerationBias;
}

export function getPersonalSuggestions(
  dinoNames: readonly string[],
): PersonalSuggestion[] {
  const profile = loadPersonalProfile();
  const tips: PersonalSuggestion[] = [];
  const totalActions =
    profile.rerollCount + profile.saveCount + profile.exportCount +
    Object.values(profile.dinoCounts).reduce((a, b) => a + b, 0);

  if (totalActions < 3) {
    tips.push({
      id: 'welcome',
      message: 'Roll a few skins — we\'ll learn what you like and suggest settings here.',
    });
    return tips;
  }

  const topDinoKey = topKey(profile.dinoCounts);
  if (topDinoKey !== null) {
    const idx = Number(topDinoKey);
    const name = dinoNames[idx]?.split(' ')[0] ?? 'your favorite dino';
    tips.push({
      id: 'top-dino',
      message: `You often work on ${name} — try community favorites for that species.`,
      dinoIndex: idx,
    });
  }

  const topMode = topKey(profile.modeCounts) as SkinMode | null;
  if (topMode) {
    tips.push({
      id: 'top-mode',
      message: `You use ${topMode} mode most — popular saved skins can show what works in-game.`,
      mode: topMode,
    });
  }

  const topPreset = topKey(profile.presetCounts);
  if (topPreset) {
    tips.push({
      id: 'top-preset',
      message: `You like the "${topPreset}" preset — pin it for quick access.`,
    });
  }

  const avgBias = averageBias(profile.biasSamples);
  if (avgBias) {
    tips.push({
      id: 'avg-bias',
      message: 'Re-apply your usual color bias from past sessions.',
      bias: avgBias,
    });
  }

  if (profile.rerollCount > 15 && profile.saveCount === 0) {
    tips.push({
      id: 'save-tip',
      message: 'Found one you like? Save it to the gallery — it helps everyone learn what works.',
    });
  }

  return tips.slice(0, 4);
}
