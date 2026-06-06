import { describe, it, expect } from 'vitest';
import {
  resolvePatternAsset,
  getPatternUrl,
  getDetailMaskUrl,
  getMeshUrl,
} from './dinoAssets';

describe('resolvePatternAsset', () => {
  it('maps pattern index 8 to adult variant 3', () => {
    expect(resolvePatternAsset(5, 8)).toEqual({ lifeStage: 'adult', variant: 3 });
    expect(resolvePatternAsset(-999, -8)).toEqual({ lifeStage: 'adult', variant: 3 });
  });

  it('uses variation band for glitch negatives without mapping to 999', () => {
    expect(resolvePatternAsset(-2, 0).lifeStage).toBe('hatchling');
    expect(resolvePatternAsset(-4, 0).lifeStage).toBe('juvenile');
  });

  it('maps normal positive variation to life stages', () => {
    expect(resolvePatternAsset(1, 0).lifeStage).toBe('hatchling');
    expect(resolvePatternAsset(4, 0).lifeStage).toBe('juvenile');
    expect(resolvePatternAsset(8, 0).lifeStage).toBe('adult');
  });
});

describe('manifest-aware asset URLs', () => {
  it('compsognathus hatchling falls back to pattern-adult-1', () => {
    const url = getPatternUrl('Compsognathus', 1, 0);
    expect(url).toMatch(/pattern-adult-1\.png$/);
  });

  it('baryonyx has no detail mask URL', () => {
    expect(getDetailMaskUrl('Baryonyx')).toBeNull();
  });

  it('gallimimus has no detail mask URL', () => {
    expect(getDetailMaskUrl('Gallimimus')).toBeNull();
  });

  it('allosaurus has mesh and detail mask', () => {
    expect(getMeshUrl('Allosaurus')).toMatch(/allosaurus\/mesh\.glb$/);
    expect(getDetailMaskUrl('Allosaurus')).toMatch(/detail-mask\.png$/);
  });
});
