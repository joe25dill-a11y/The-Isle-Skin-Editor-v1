import { describe, it, expect } from 'vitest';
import { predictRenderResult } from './colorKnowledge';
import { matchAestheticTemplate, skinMatchesCanonicalPreset } from './aestheticPresets';
import { SKIN_PRESETS } from './presets';

function presetSkin(name: string) {
  const preset = SKIN_PRESETS.find(p => p.name === name);
  if (!preset) throw new Error(`missing preset ${name}`);
  return preset.skin;
}

describe('matchAestheticTemplate', () => {
  it('identifies Pink Glitter, Lichen, Blue Marauder, and Amethyst captures', () => {
    expect(matchAestheticTemplate(presetSkin('Pink Glitter'))).toBe('pink_glitter');
    expect(matchAestheticTemplate(presetSkin('Lichen'))).toBe('lichen');
    expect(matchAestheticTemplate(presetSkin('Blue Marauder'))).toBe('blue_marauder');
    expect(matchAestheticTemplate(presetSkin('Amethyst'))).toBe('amethyst');
  });

  it('skinMatchesCanonicalPreset is true for exact captures', () => {
    const pink = presetSkin('Pink Glitter');
    expect(skinMatchesCanonicalPreset(pink, 'pink_glitter')).toBe(true);
    expect(skinMatchesCanonicalPreset(pink, 'lichen')).toBe(false);
  });

  it('skinMatchesCanonicalPreset tolerates tiny float drift on giga values', () => {
    const amethyst = presetSkin('Amethyst');
    const drifted = {
      ...amethyst,
      BodyColor: { ...amethyst.BodyColor, R: amethyst.BodyColor.R * (1 + 1e-12) },
    };
    expect(skinMatchesCanonicalPreset(drifted, 'amethyst')).toBe(true);
  });
});

describe('predictRenderResult', () => {
  it('Pink Glitter includes pattern and reference tags', () => {
    const skin = presetSkin('Pink Glitter');
    const result = predictRenderResult(skin, 'Tyrannosaurus Rex');
    expect(result.overallEffect).toMatch(/Pattern:/i);
    expect(result.overallEffect).toMatch(/Pink Glitter|canonical capture/i);
    expect(result.aestheticTags).toContain('reference capture');
  });

  it('Lichen includes moss pattern and canonical match', () => {
    const skin = presetSkin('Lichen');
    const result = predictRenderResult(skin, 'Tyrannosaurus Rex');
    expect(result.overallEffect).toMatch(/Pattern:/i);
    expect(result.aestheticTags).toContain('reference capture');
    const display = result.channels.find(c => c.channel === 'MaleDisplayColor');
    expect(display?.visualResult).toMatch(/lichen|moss|giga|green/i);
  });

  it('Blue Marauder includes pattern and B-accent mix', () => {
    const skin = presetSkin('Blue Marauder');
    const result = predictRenderResult(skin, 'Carnotaurus');
    expect(result.overallEffect).toMatch(/Pattern:/i);
    expect(result.aestheticTags).toContain('reference capture');
    const body = result.channels.find(c => c.channel === 'BodyColor');
    expect(body?.visualResult).toMatch(/blue marauder|murky|murky|B/i);
  });
});
