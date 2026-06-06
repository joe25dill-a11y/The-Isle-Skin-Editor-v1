import { describe, it, expect } from 'vitest';
import { parseSkinCode } from './skinImport';

const validSkin = `{
  "bIsFemale": false,
  "SkinVariation": 5,
  "PatternIndex": 2,
  "MaleDisplayColor": { "R": 100, "G": 200, "B": 300, "A": 3000 },
  "MarkingsColor": { "R": 100, "G": 200, "B": 300, "A": 3000 },
  "BodyColor": { "R": 100, "G": 200, "B": 300, "A": 3000 },
  "FlankColor": { "R": 100, "G": 200, "B": 300, "A": 3000 },
  "UnderbellyColor": { "R": 100, "G": 200, "B": 300, "A": 3000 },
  "Detail1Color": { "R": 100, "G": 200, "B": 300, "A": 3000 },
  "EyesColor": { "R": 100, "G": 200, "B": 300, "A": 3000 }
}`;

describe('parseSkinCode', () => {
  it('parses valid game JSON', () => {
    const parsed = parseSkinCode(validSkin);
    expect(parsed).not.toBeNull();
    expect(parsed!.colors.BodyColor.R).toBe(100);
    expect(parsed!.meta?.SkinVariation).toBe(5);
    expect(parsed!.meta?.PatternIndex).toBe(2);
  });

  it('rejects missing channels', () => {
    expect(parseSkinCode('{"BodyColor":{"R":1,"G":1,"B":1,"A":1}}')).toBeNull();
  });

  it('rejects invalid JSON', () => {
    expect(parseSkinCode('not json')).toBeNull();
  });
});
