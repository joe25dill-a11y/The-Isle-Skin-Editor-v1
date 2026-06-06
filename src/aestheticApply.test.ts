import { describe, it, expect } from 'vitest';
import { getAestheticTemplate } from './colorKnowledge';
import { generateSkinWithBias, ALL_GLITCH, DEFAULT_BIAS } from './skinGenerator';

const TREX_INDEX = 22;
const CARNO_INDEX = 4;

describe('glitch aesthetic targets use procedural apply (void-style)', () => {
  it('pink_glitter rolls with pattern 2+2 from hints', () => {
    const tmpl = getAestheticTemplate('pink_glitter')!;
    const skin = generateSkinWithBias(42, 'glitch', TREX_INDEX, false, ALL_GLITCH, undefined, DEFAULT_BIAS, {
      channelHints: tmpl.channelHints,
      patternSuggestion: tmpl.patternSuggestion,
    });
    expect(skin.SkinVariation).toBe(2);
    expect(skin.PatternIndex).toBe(2);
    expect(skin.BodyColor.R).toBeGreaterThanOrEqual(6000);
    expect(skin.BodyColor.R).toBeLessThanOrEqual(9999);
  });

  it.each(['pink_glitter', 'lichen', 'blue_marauder', 'amethyst'] as const)(
    '%s varies colors across seeds but keeps pattern',
    (target) => {
      const tmpl = getAestheticTemplate(target)!;
      const dino = target === 'blue_marauder' ? CARNO_INDEX : TREX_INDEX;
      const female = target === 'lichen';
      const hints = { channelHints: tmpl.channelHints, patternSuggestion: tmpl.patternSuggestion };
      const a = generateSkinWithBias(1001, 'glitch', dino, female, ALL_GLITCH, undefined, DEFAULT_BIAS, hints);
      const b = generateSkinWithBias(2002, 'glitch', dino, female, ALL_GLITCH, undefined, DEFAULT_BIAS, hints);
      expect(a.SkinVariation).toBe(tmpl.patternSuggestion!.skinVariation);
      expect(b.SkinVariation).toBe(tmpl.patternSuggestion!.skinVariation);
      expect(a.PatternIndex).toBe(tmpl.patternSuggestion!.patternIndex);
      expect(b.PatternIndex).toBe(tmpl.patternSuggestion!.patternIndex);
      const sameBody =
        a.BodyColor.R === b.BodyColor.R &&
        a.BodyColor.G === b.BodyColor.G &&
        a.BodyColor.B === b.BodyColor.B;
      expect(sameBody).toBe(false);
    },
  );

  it('lichen rolls with pattern 5+3 from hints', () => {
    const tmpl = getAestheticTemplate('lichen')!;
    const skin = generateSkinWithBias(99, 'glitch', TREX_INDEX, true, ALL_GLITCH, undefined, DEFAULT_BIAS, {
      channelHints: tmpl.channelHints,
      patternSuggestion: tmpl.patternSuggestion,
    });
    expect(skin.SkinVariation).toBe(5);
    expect(skin.PatternIndex).toBe(3);
  });

  it('blue_marauder rolls with pattern 1+1 from hints', () => {
    const tmpl = getAestheticTemplate('blue_marauder')!;
    const skin = generateSkinWithBias(7, 'glitch', CARNO_INDEX, false, ALL_GLITCH, undefined, DEFAULT_BIAS, {
      channelHints: tmpl.channelHints,
      patternSuggestion: tmpl.patternSuggestion,
    });
    expect(skin.SkinVariation).toBe(1);
    expect(skin.PatternIndex).toBe(1);
  });

  it('amethyst rolls with pattern 3+2 from hints', () => {
    const tmpl = getAestheticTemplate('amethyst')!;
    const skin = generateSkinWithBias(11, 'glitch', TREX_INDEX, false, ALL_GLITCH, undefined, DEFAULT_BIAS, {
      channelHints: tmpl.channelHints,
      patternSuggestion: tmpl.patternSuggestion,
    });
    expect(skin.SkinVariation).toBe(3);
    expect(skin.PatternIndex).toBe(2);
    expect(skin.FlankColor.R).toBeGreaterThanOrEqual(50000000);
    expect(skin.FlankColor.B).toBeGreaterThanOrEqual(50000000);
  });

  it('void_glitch still uses pattern 5+8', () => {
    const tmpl = getAestheticTemplate('void_glitch')!;
    const skin = generateSkinWithBias(1, 'glitch', 0, false, ALL_GLITCH, undefined, DEFAULT_BIAS, {
      channelHints: tmpl.channelHints,
      patternSuggestion: tmpl.patternSuggestion,
    });
    expect(skin.SkinVariation).toBe(5);
    expect(skin.PatternIndex).toBe(8);
  });
});
