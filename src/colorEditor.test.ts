import { describe, it, expect } from 'vitest';
import {
  gameColorToEditorHex,
  hexToGameColor,
  hasExtremeChannelValues,
} from './colorEditorUtils';

describe('colorEditorUtils', () => {
  it('linear hex round-trip for normal range', () => {
    const color = { R: 3000, G: 0, B: 0, A: 3000 };
    const hex = gameColorToEditorHex(color, 3000);
    expect(hex).toBe('#ff0000');
    const back = hexToGameColor(hex, color, 3000);
    expect(back.R).toBe(3000);
    expect(back.G).toBe(0);
    expect(back.B).toBe(0);
    expect(back.A).toBe(3000);
  });

  it('clamps glitch channels to valid hex for color input', () => {
    const color = { R: -9999, G: 500000, B: 0, A: 9999 };
    const hex = gameColorToEditorHex(color, 3000);
    expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
    expect(hasExtremeChannelValues(color, 'glitch')).toBe(true);
  });

  it('hexToGameColor respects albino max', () => {
    const existing = { R: 0, G: 0, B: 0, A: 9999 };
    const next = hexToGameColor('#ffffff', existing, 9999);
    expect(next.R).toBe(9999);
    expect(next.G).toBe(9999);
    expect(next.B).toBe(9999);
  });
});
