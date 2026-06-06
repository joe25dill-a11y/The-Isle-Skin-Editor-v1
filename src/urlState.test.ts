import { describe, it, expect } from 'vitest';
import {
  parseGlitchFromUrl,
  parseBiasFromUrl,
  parseTintFromUrl,
  buildShareUrl,
  encodeSkinCapture,
  parseSkinCapture,
} from './urlState';
import type { IsleSkin } from './skinGenerator';
import { ALL_GLITCH, DEFAULT_BIAS, DEFAULT_ALBINO_TINT } from './skinGenerator';
import { NO_LOCKS } from './skinEditorTypes';

describe('urlState', () => {
  it('parseGlitchFromUrl maps active channels', () => {
    const g = parseGlitchFromUrl('BodyColor,EyesColor');
    expect(g?.BodyColor).toBe(true);
    expect(g?.EyesColor).toBe(true);
    expect(g?.FlankColor).toBe(false);
  });

  it('parseBiasFromUrl clamps values', () => {
    expect(parseBiasFromUrl('50,30,80')).toEqual({ brightness: 50, negativity: 30, saturation: 80 });
    expect(parseBiasFromUrl('bad')).toBeNull();
  });

  it('parseTintFromUrl parses hex', () => {
    const t = parseTintFromUrl('ff8800');
    expect(t?.R).toBeGreaterThan(0);
    expect(t?.G).toBeGreaterThan(0);
  });

  it('encodeSkinCapture round-trips glitch skin', () => {
    const skin: IsleSkin = {
      bIsFemale: false,
      SkinVariation: 3,
      PatternIndex: 2,
      MaleDisplayColor: { R: 1e22, G: 9999999999, B: 1e24, A: -999 },
      MarkingsColor: { R: -9999999, G: -999999, B: -9999999, A: -999 },
      BodyColor: { R: -1e15, G: -1e14, B: -1e12, A: -9999 },
      FlankColor: { R: 99999900, G: 9999500, B: 99999999, A: -999 },
      UnderbellyColor: { R: -9999999, G: -99999999, B: -9999999, A: -999 },
      Detail1Color: { R: -99999999, G: -99999999, B: -99999999, A: -999 },
      EyesColor: { R: 1e199, G: 1e199, B: 1e199, A: 22000 },
    };
    const encoded = encodeSkinCapture(skin);
    const decoded = parseSkinCapture(encoded);
    expect(decoded?.BodyColor.R).toBe(skin.BodyColor.R);
    expect(decoded?.FlankColor.R).toBe(skin.FlankColor.R);
    expect(decoded?.SkinVariation).toBe(3);
    expect(decoded?.PatternIndex).toBe(2);
  });

  it('buildShareUrl encodes manual capture when provided', () => {
    const skin: IsleSkin = {
      bIsFemale: false,
      SkinVariation: 1,
      PatternIndex: 0,
      MaleDisplayColor: { R: 100, G: 100, B: 100, A: 100 },
      MarkingsColor: { R: 100, G: 100, B: 100, A: 100 },
      BodyColor: { R: 100, G: 100, B: 100, A: 100 },
      FlankColor: { R: 100, G: 100, B: 100, A: 100 },
      UnderbellyColor: { R: 100, G: 100, B: 100, A: 100 },
      Detail1Color: { R: 100, G: 100, B: 100, A: 100 },
      EyesColor: { R: 100, G: 100, B: 100, A: 100 },
    };
    const url = buildShareUrl({
      seed: 42,
      mode: 'glitch',
      dinoIndex: 0,
      isFemale: false,
      glitchChannels: ALL_GLITCH,
      lockedChannels: NO_LOCKS,
      savedSkinId: null,
      bias: DEFAULT_BIAS,
      aestheticTarget: null,
      albinoTint: DEFAULT_ALBINO_TINT,
      skinCapture: skin,
    }, 'http://localhost/');
    expect(url).toContain('c=');
    expect(parseSkinCapture(new URL(url).searchParams.get('c'))?.BodyColor.R).toBe(100);
  });

  it('buildShareUrl uses saved skin id when set', () => {
    const url = buildShareUrl({
      seed: 42,
      mode: 'normal',
      dinoIndex: 0,
      isFemale: false,
      glitchChannels: ALL_GLITCH,
      lockedChannels: NO_LOCKS,
      savedSkinId: 'abc123',
      bias: DEFAULT_BIAS,
      aestheticTarget: null,
      albinoTint: DEFAULT_ALBINO_TINT,
    }, 'http://localhost/');
    expect(url).toContain('s=abc123');
    expect(url).not.toContain('seed=');
  });
});
