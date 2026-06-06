import { describe, it, expect } from 'vitest';
import { jitterSkinColors } from './skinJitter';
import { SKIN_PRESETS } from './presets';
import { getAestheticTemplate } from './colorKnowledge';

describe('jitterSkinColors', () => {
  it('nearby keeps Pink Glitter body near 9999', () => {
    const pink = SKIN_PRESETS.find(p => p.name === 'Pink Glitter')!.skin;
    const hints = getAestheticTemplate('pink_glitter')!;
    const base = {
      MaleDisplayColor: pink.MaleDisplayColor,
      MarkingsColor: pink.MarkingsColor,
      BodyColor: pink.BodyColor,
      FlankColor: pink.FlankColor,
      UnderbellyColor: pink.UnderbellyColor,
      Detail1Color: pink.Detail1Color,
      EyesColor: pink.EyesColor,
    };
    const next = jitterSkinColors(base, 12345, {
      channelHints: hints.channelHints,
      patternSuggestion: hints.patternSuggestion,
    }, 'nearby');
    expect(Math.abs(next.BodyColor.R - 9999)).toBeLessThan(500);
    expect(next.FlankColor.R).toBeLessThan(0);
  });

  it('wild moves colors more than nearby on the same base', () => {
    const voidSkin = getAestheticTemplate('void_glitch')!;
    const base = {
      BodyColor: { R: -999999999, G: -999999999, B: -999999999, A: -999 },
      MarkingsColor: { R: -77777777, G: -5555555, B: -77777777, A: -555 },
      MaleDisplayColor: { R: 888888888, G: 777777777, B: 999999999, A: -99999 },
      FlankColor: { R: 1, G: 2, B: 1, A: -888 },
      UnderbellyColor: { R: 0.5, G: 0.2, B: 1, A: -1000 },
      Detail1Color: { R: 600000000, G: 500000000, B: 700000000, A: -777 },
      EyesColor: { R: 0.1, G: 0.05, B: 0.1, A: 30000 },
    };
    const near = jitterSkinColors(base, 1, { channelHints: voidSkin.channelHints }, 'nearby');
    const wild = jitterSkinColors(base, 1, { channelHints: voidSkin.channelHints }, 'wild');
    const nearDelta = Math.abs(near.MarkingsColor.R - base.MarkingsColor.R);
    const wildDelta = Math.abs(wild.MarkingsColor.R - base.MarkingsColor.R);
    expect(wildDelta).toBeGreaterThanOrEqual(nearDelta);
  });
});
