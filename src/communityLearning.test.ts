import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  estimateBiasFromSkin,
  aggregateCommunityBias,
  mergeWithCommunityBias,
  computeStatsFromSkins,
} from './communityLearning';
import { getPersonalSuggestions, recordPersonalAction, loadPersonalProfile } from './personalLearning';
import { DEFAULT_BIAS, DINO_OPTIONS, NONE_GLITCH } from './skinGenerator';
import type { SavedSkin } from './supabase';

const sampleSkin = {
  BodyColor: { R: 1500, G: 800, B: 600, A: 3000 },
  FlankColor: { R: 1200, G: 900, B: 700, A: 3000 },
  UnderbellyColor: { R: 2000, G: 1800, B: 1600, A: 3000 },
  MarkingsColor: { R: 400, G: 200, B: 100, A: 3000 },
  Detail1Color: { R: 500, G: 500, B: 500, A: 3000 },
  EyesColor: { R: 100, G: 100, B: 100, A: 3000 },
  MaleDisplayColor: { R: 800, G: 200, B: 200, A: 3000 },
  SkinVariation: 3,
  PatternIndex: 1,
  bIsFemale: false,
};

function mockSaved(overrides: Partial<SavedSkin> = {}): SavedSkin {
  return {
    id: 'abc12345',
    name: 'Test Skin',
    description: '',
    seed: 42,
    mode: 'normal',
    dino_index: 0,
    is_female: false,
    glitch_channels: NONE_GLITCH,
    skin_json: sampleSkin,
    upvotes: 1,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('estimateBiasFromSkin', () => {
  it('returns higher negativity for glitch skins', () => {
    const normal = estimateBiasFromSkin(sampleSkin, 'normal');
    const glitch = estimateBiasFromSkin(sampleSkin, 'glitch');
    expect(glitch.negativity).toBeGreaterThan(normal.negativity);
  });

  it('clamps values to 0–100', () => {
    const b = estimateBiasFromSkin(sampleSkin, 'normal');
    expect(b.brightness).toBeGreaterThanOrEqual(0);
    expect(b.brightness).toBeLessThanOrEqual(100);
    expect(b.saturation).toBeGreaterThanOrEqual(0);
    expect(b.saturation).toBeLessThanOrEqual(100);
  });
});

describe('aggregateCommunityBias', () => {
  it('returns default bias for empty list', () => {
    expect(aggregateCommunityBias([])).toEqual(DEFAULT_BIAS);
  });

  it('weights higher-upvote skins more', () => {
    const low = mockSaved({ upvotes: 0 });
    const high = mockSaved({
      upvotes: 10,
      skin_json: {
        ...sampleSkin,
        BodyColor: { R: 2800, G: 2800, B: 2800, A: 3000 },
      },
    });
    const agg = aggregateCommunityBias([low, high]);
    const soloHigh = aggregateCommunityBias([high]);
    expect(agg.brightness).toBeGreaterThan(estimateBiasFromSkin(sampleSkin, 'normal').brightness - 20);
    expect(Math.abs(agg.brightness - soloHigh.brightness)).toBeLessThan(15);
  });
});

describe('mergeWithCommunityBias', () => {
  it('blends user and community bias', () => {
    const user = { brightness: 0, negativity: 0, saturation: 0 };
    const community = { brightness: 100, negativity: 100, saturation: 100 };
    const merged = mergeWithCommunityBias(user, community, 0.5);
    expect(merged).toEqual({ brightness: 50, negativity: 50, saturation: 50 });
  });
});

describe('computeStatsFromSkins', () => {
  it('finds top dino and mode', () => {
    const stats = computeStatsFromSkins([
      mockSaved({ dino_index: 2, mode: 'glitch' }),
      mockSaved({ dino_index: 2, mode: 'normal' }),
      mockSaved({ dino_index: 5, mode: 'glitch' }),
    ]);
    expect(stats.topDinoIndex).toBe(2);
    expect(stats.totalSkins).toBe(3);
    expect(stats.modeCounts.glitch).toBe(2);
  });
});

describe('personalLearning', () => {
  const store = new Map<string, string>();
  const key = 'isle-learning-profile';

  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds suggestions after enough actions', () => {
    store.set(key, JSON.stringify({
      dinoCounts: { '4': 5 },
      modeCounts: { glitch: 3 },
      presetCounts: {},
      biasSamples: [{ brightness: 80, negativity: 20, saturation: 70 }],
      rerollCount: 10,
      saveCount: 0,
      exportCount: 0,
      lastUpdated: new Date().toISOString(),
    }));
    const tips = getPersonalSuggestions(DINO_OPTIONS);
    expect(tips.length).toBeGreaterThan(1);
    expect(tips.some(t => t.dinoIndex === 4)).toBe(true);
  });

  it('records reroll actions', () => {
    recordPersonalAction({ action: 'reroll', dinoIndex: 1, mode: 'normal', bias: DEFAULT_BIAS });
    const profile = loadPersonalProfile();
    expect(profile.rerollCount).toBeGreaterThanOrEqual(1);
    expect(profile.dinoCounts['1']).toBeGreaterThanOrEqual(1);
  });
});
