import { describe, it, expect } from 'vitest';

import {

  generateSkin,

  generateSkinWithBias,

  DEFAULT_BIAS,

  ALL_GLITCH,

  NONE_GLITCH,

  gameColorToVec3,

  gameColorToCSS,

  determineRarity,

  remapSkinHue,

  HUE_VARIANTS,

  detectHueRemapProfile,

  COLORED_BASE_PROFILE,

} from './skinGenerator';
import { getAestheticTemplate } from './colorKnowledge';



describe('generateSkin', () => {

  it('is deterministic for the same seed and dino', () => {

    const a = generateSkin(12345, 'normal', 0, false);

    const b = generateSkin(12345, 'normal', 0, false);

    expect(a.BodyColor).toEqual(b.BodyColor);

    expect(a.SkinVariation).toBe(b.SkinVariation);

  });



  it('produces different skins for different dinos with same seed', () => {

    const a = generateSkin(999, 'normal', 0, false);

    const b = generateSkin(999, 'normal', 5, false);

    expect(a.BodyColor).not.toEqual(b.BodyColor);

  });



  it('glitch channel toggle does not shift other channels', () => {

    const noneGlitch = generateSkin(42, 'glitch', 2, false, NONE_GLITCH);

    const bodyGlitchOnly = generateSkin(42, 'glitch', 2, false, { ...NONE_GLITCH, BodyColor: true });

    expect(noneGlitch.FlankColor).toEqual(bodyGlitchOnly.FlankColor);

    expect(noneGlitch.BodyColor).not.toEqual(bodyGlitchOnly.BodyColor);

  });

});



describe('generateSkinWithBias', () => {

  it('matches generateSkin for partial glitch toggles with default bias', () => {

    const base = generateSkin(42, 'glitch', 2, false, NONE_GLITCH);

    const biased = generateSkinWithBias(42, 'glitch', 2, false, NONE_GLITCH, undefined, DEFAULT_BIAS);

    expect(biased.FlankColor).toEqual(base.FlankColor);

    expect(biased.BodyColor).toEqual(base.BodyColor);

  });



  it('glitch channel toggle does not shift other channels on bias path', () => {

    const noneGlitch = generateSkinWithBias(42, 'glitch', 2, false, NONE_GLITCH, undefined, DEFAULT_BIAS);

    const bodyGlitchOnly = generateSkinWithBias(42, 'glitch', 2, false, { ...NONE_GLITCH, BodyColor: true }, undefined, DEFAULT_BIAS);

    expect(noneGlitch.FlankColor).toEqual(bodyGlitchOnly.FlankColor);

    expect(noneGlitch.BodyColor).not.toEqual(bodyGlitchOnly.BodyColor);

  });



  it('uses negativity bias for glitch values in glitch mode only', () => {
    const lowNeg = generateSkinWithBias(100, 'glitch', 0, false, ALL_GLITCH, undefined, { ...DEFAULT_BIAS, negativity: 0 });
    const highNeg = generateSkinWithBias(100, 'glitch', 0, false, ALL_GLITCH, undefined, { ...DEFAULT_BIAS, negativity: 100 });

    const lowHasNegative = [lowNeg.BodyColor, lowNeg.FlankColor].some(
      c => c.R < 0 || c.G < 0 || c.B < 0,
    );
    const highHasNegative = [highNeg.BodyColor, highNeg.FlankColor].some(
      c => c.R < 0 || c.G < 0 || c.B < 0,
    );
    expect(highHasNegative).toBe(true);
    expect(lowHasNegative).toBe(false);

    const normal = generateSkinWithBias(100, 'normal', 0, false, ALL_GLITCH, undefined, { ...DEFAULT_BIAS, negativity: 100 });
    const normalExtreme = [normal.BodyColor, normal.FlankColor].some(c => c.R < 0 || c.R > 9999);
    expect(normalExtreme).toBe(false);
  });

  it('negativity changes glitch output at same seed', () => {
    const low = generateSkinWithBias(777, 'glitch', 0, false, { ...NONE_GLITCH, BodyColor: true }, undefined, { ...DEFAULT_BIAS, negativity: 0 });
    const high = generateSkinWithBias(777, 'glitch', 0, false, { ...NONE_GLITCH, BodyColor: true }, undefined, { ...DEFAULT_BIAS, negativity: 100 });
    expect(low.BodyColor).not.toEqual(high.BodyColor);
  });



  it('albino mode is deterministic', () => {

    const a = generateSkinWithBias(55, 'albino', 3, true, ALL_GLITCH, { R: 5000, G: 6000, B: 7000 });

    const b = generateSkinWithBias(55, 'albino', 3, true, ALL_GLITCH, { R: 5000, G: 6000, B: 7000 });

    expect(a.BodyColor).toEqual(b.BodyColor);

    expect(a.BodyColor.R).toBe(5000);

  });

});



describe('gameColorToVec3', () => {

  it('maps normalized floats to 0–1', () => {

    const [r, g, b] = gameColorToVec3({ R: 0.5, G: 0.25, B: 0.75, A: 1 });

    expect(r).toBeCloseTo(0.5, 2);

    expect(g).toBeCloseTo(0.25, 2);

    expect(b).toBeCloseTo(0.75, 2);

  });



  it('maps integer 0 as game black, not normalized', () => {

    const [r] = gameColorToVec3({ R: 0, G: 0, B: 0, A: 1 });

    expect(r).toBe(0);

  });

});



describe('gameColorToCSS', () => {

  it('maps fractional 0–1 floats to rgba', () => {

    expect(gameColorToCSS({ R: 0.5, G: 0, B: 0.5, A: 1 })).toMatch(/rgba\(128, 0, 128/);

  });



  it('maps integer game values via log scale', () => {

    expect(gameColorToCSS({ R: 100, G: 100, B: 100, A: 3000 })).toMatch(/rgba\(\d+, \d+, \d+/);

  });



  it('handles negative glitch values', () => {

    const css = gameColorToCSS({ R: -9999, G: 0, B: 0, A: 3000 });

    expect(css).toMatch(/rgba\(\d+, 0, 0/);

  });



  it('returns opaque black for NaN channels', () => {

    expect(gameColorToCSS({ R: NaN, G: 0, B: 0, A: 1 })).toMatch(/rgba\(0, 0, 0/);

  });

});



describe('determineRarity', () => {

  it('derives rarity from glitch colors not channel toggles', () => {
    const skin = generateSkin(1, 'normal', 0, false);
    const withGlitchBody = {
      ...skin,
      BodyColor: { R: -5000, G: 0, B: 0, A: 3000 },
    };
    const rarity = determineRarity(withGlitchBody, 'normal');
    expect(rarity.name).not.toBe('Common');
  });



  it('detects legendary at exactly -9999 mixed with high positive', () => {

    const skin = generateSkin(1, 'normal', 0, false);

    skin.BodyColor = { R: -9999, G: 10000, B: 0, A: 3000 };

    const rarity = determineRarity(skin, 'normal');

    expect(rarity.name).toBe('Legendary');

  });

});



describe('remapSkinHue', () => {

  const blueMarauder = {
    bIsFemale: false,
    SkinVariation: 1,
    PatternIndex: 1,
    MaleDisplayColor: { R: -9399, G: -23999, B: 0, A: -4999 },
    MarkingsColor:    { R: -99689, G: -1411, B: 88888, A: 2999 },
    BodyColor:        { R: -99399, G: -999, B: 88888, A: 6999 },
    FlankColor:       { R: 2442, G: -953599, B: 953599, A: 999 },
    UnderbellyColor:  { R: -999, G: -999, B: -24521, A: -9499 },
    Detail1Color:     { R: 99099, G: 1200, B: 120000, A: 9899 },
    EyesColor:        { R: 29939, G: 9799, B: 79939, A: 3999 },
  };



  it('detects colored_base profile for Blue Marauder', () => {
    expect(detectHueRemapProfile(blueMarauder).id).toBe('colored_base');
  });

  it('restores the baseline when Pink is selected', () => {
    const green = remapSkinHue(blueMarauder, HUE_VARIANTS[2], blueMarauder);
    const backToPink = remapSkinHue(green, HUE_VARIANTS[0], blueMarauder);
    expect(backToPink).toEqual(blueMarauder);
  });

  it('keeps FlankColor locked for every variant', () => {
    for (const variant of HUE_VARIANTS) {
      const remapped = remapSkinHue(blueMarauder, variant, blueMarauder);
      expect(remapped.FlankColor).toEqual(blueMarauder.FlankColor);
      expect(remapped.UnderbellyColor).toEqual(blueMarauder.UnderbellyColor);
      expect(remapped.MaleDisplayColor).toEqual(blueMarauder.MaleDisplayColor);
    }
  });

  it('moves the dominant B channel on accent channels when Green is selected', () => {
    const green = remapSkinHue(blueMarauder, HUE_VARIANTS[2], blueMarauder);
    expect(green.BodyColor.B).toBe(-999);
    expect(green.BodyColor.G).toBe(88888);
    expect(green.BodyColor.R).toBe(-99399);
    expect(green.MarkingsColor).not.toEqual(blueMarauder.MarkingsColor);
  });

  const voidAurora = {
    bIsFemale: true,
    SkinVariation: 5,
    PatternIndex: 8,
    MaleDisplayColor: { R: 555555555, G: -9999999, B: 999999999, A: -99999 },
    MarkingsColor:    { R: -55555555, G: 999999999, B: 777777777, A: -555 },
    BodyColor:        { R: -999999999, G: -9999999999, B: -999999999, A: -999 },
    FlankColor:       { R: 1.4, G: 4.5, B: 8.0, A: -888 },
    UnderbellyColor:  { R: 0.45, G: 1.1, B: 2.8, A: -9999 },
    Detail1Color:     { R: 333333333, G: 999999999, B: 999999999, A: -777 },
    EyesColor:        { R: 0.35, G: 0.9, B: 1.0, A: 33000 },
  };

  it('uses void_spark profile for void-body skins', () => {
    expect(detectHueRemapProfile(voidAurora).id).toBe('void_spark');
  });

  it('keeps void BodyColor deeply negative and changes spark channels on void skins', () => {
    const cyan = remapSkinHue(voidAurora, HUE_VARIANTS[3], voidAurora);
    expect(cyan.BodyColor.R).toBeLessThan(-10000);
    expect(cyan.BodyColor.G).toBeLessThan(-10000);
    expect(cyan.BodyColor.B).toBeLessThan(-10000);
    expect(cyan.MarkingsColor).not.toEqual(voidAurora.MarkingsColor);
  });

  it('explicit colored_base profile matches auto-detect on Blue Marauder', () => {
    const auto = remapSkinHue(blueMarauder, HUE_VARIANTS[3], blueMarauder);
    const explicit = remapSkinHue(blueMarauder, HUE_VARIANTS[3], blueMarauder, COLORED_BASE_PROFILE);
    expect(explicit).toEqual(auto);
  });
});

describe('generateSkinWithBias aesthetic hints', () => {
  const TREX_INDEX = 22;

  it('pink_glitter hints produce vivid body and void flanks with ALL_GLITCH', () => {
    const tmpl = getAestheticTemplate('pink_glitter')!;
    const skin = generateSkinWithBias(42, 'glitch', TREX_INDEX, false, ALL_GLITCH, undefined, DEFAULT_BIAS, {
      channelHints: tmpl.channelHints,
      patternSuggestion: tmpl.patternSuggestion,
    });
    expect(skin.SkinVariation).toBe(2);
    expect(skin.PatternIndex).toBe(2);
    expect(skin.BodyColor.R).toBeGreaterThanOrEqual(6000);
    expect(skin.FlankColor.R).toBeLessThanOrEqual(-500);
  });

  it('pink_glitter colors vary by seed within hint bands', () => {
    const tmpl = getAestheticTemplate('pink_glitter')!;
    const hints = { channelHints: tmpl.channelHints, patternSuggestion: tmpl.patternSuggestion };
    const a = generateSkinWithBias(1, 'glitch', TREX_INDEX, false, ALL_GLITCH, undefined, DEFAULT_BIAS, hints);
    const b = generateSkinWithBias(99999, 'glitch', TREX_INDEX, false, ALL_GLITCH, undefined, DEFAULT_BIAS, hints);
    expect(a.BodyColor.R).not.toBe(b.BodyColor.R);
  });

  it('uses aesthetic hints when glitch channel toggles are off', () => {
    const tmpl = getAestheticTemplate('pink_glitter')!;
    const skin = generateSkinWithBias(99, 'glitch', TREX_INDEX, false, NONE_GLITCH, undefined, DEFAULT_BIAS, {
      channelHints: tmpl.channelHints,
      patternSuggestion: tmpl.patternSuggestion,
    });
    expect(skin.BodyColor.R).toBeGreaterThanOrEqual(6000);
    expect(skin.FlankColor.R).toBeLessThanOrEqual(-500);
  });
});

