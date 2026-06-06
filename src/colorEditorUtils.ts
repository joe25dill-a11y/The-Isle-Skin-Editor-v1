import { ColorRGBA, SkinMode, isGlitchColor } from './skinGenerator';

export function channelMax(mode: SkinMode): number {
  return mode === 'albino' ? 9999 : 3000;
}

export function isOutOfNormalRange(v: number, mode: SkinMode): boolean {
  if (mode === 'albino') return v < 0 || v > 9999;
  return v < 0 || v > 3000;
}

export function clampChannel(v: number, maxVal: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(maxVal, v));
}

/** Linear game value → #rrggbb for visual picker (not log-scaled preview). */
export function gameColorToEditorHex(color: ColorRGBA, maxVal: number): string {
  const toByte = (v: number) =>
    Math.round((clampChannel(v, maxVal) / maxVal) * 255);
  const r = toByte(color.R).toString(16).padStart(2, '0');
  const g = toByte(color.G).toString(16).padStart(2, '0');
  const b = toByte(color.B).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

export function hexToGameColor(hex: string, existingColor: ColorRGBA, maxVal: number): ColorRGBA {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return {
    R: Math.round((r / 255) * maxVal),
    G: Math.round((g / 255) * maxVal),
    B: Math.round((b / 255) * maxVal),
    A: existingColor.A,
  };
}

export function linearRgbCss(color: ColorRGBA, maxVal: number): string {
  const r = clampChannel(color.R, maxVal);
  const g = clampChannel(color.G, maxVal);
  const b = clampChannel(color.B, maxVal);
  const a = clampChannel(color.A, maxVal);
  return `rgba(${Math.round((r / maxVal) * 255)}, ${Math.round((g / maxVal) * 255)}, ${Math.round((b / maxVal) * 255)}, ${(a / maxVal).toFixed(2)})`;
}

export function hasExtremeChannelValues(color: ColorRGBA, mode: SkinMode): boolean {
  return isGlitchColor(color) ||
    (['R', 'G', 'B', 'A'] as (keyof ColorRGBA)[]).some(k => isOutOfNormalRange(color[k], mode));
}
