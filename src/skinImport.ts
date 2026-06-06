import {
  IsleSkin,
  ColorRGBA,
  ColorChannelKey,
  gameColorToCSS,
} from './skinGenerator';
import type { ManualColors, SkinMetaOverride } from './skinEditorTypes';

export interface ParsedSkin {
  colors: ManualColors;
  meta: SkinMetaOverride | null;
  bIsFemale?: boolean;
}

function isValidChannel(c: unknown): c is ColorRGBA {
  if (!c || typeof c !== 'object') return false;
  const ch = c as ColorRGBA;
  return Number.isFinite(ch.R) && Number.isFinite(ch.G) && Number.isFinite(ch.B) && Number.isFinite(ch.A);
}

export function parseSkinCode(json: string): ParsedSkin | null {
  try {
    const obj = JSON.parse(json);
    const keys: ColorChannelKey[] = [
      'MaleDisplayColor', 'MarkingsColor', 'BodyColor',
      'FlankColor', 'UnderbellyColor', 'Detail1Color', 'EyesColor',
    ];
    const result: Partial<ManualColors> = {};
    for (const key of keys) {
      const c = obj[key];
      if (!isValidChannel(c)) return null;
      result[key] = { R: c.R, G: c.G, B: c.B, A: c.A };
    }
    const meta: SkinMetaOverride | null = (
      typeof obj.SkinVariation === 'number' &&
      typeof obj.PatternIndex === 'number' &&
      Number.isFinite(obj.SkinVariation) &&
      Number.isFinite(obj.PatternIndex)
    ) ? {
      SkinVariation: obj.SkinVariation,
      PatternIndex: obj.PatternIndex,
      bIsFemale: obj.bIsFemale === true,
    } : null;
    const bIsFemale = obj.bIsFemale === true ? true : obj.bIsFemale === false ? false : undefined;
    return { colors: result as ManualColors, meta, bIsFemale };
  } catch {
    return null;
  }
}

export const HEX_CHANNEL_LABELS: [ColorChannelKey, string][] = [
  ['BodyColor', 'Body'],
  ['FlankColor', 'Flank'],
  ['UnderbellyColor', 'Underbelly'],
  ['MarkingsColor', 'Markings'],
  ['MaleDisplayColor', 'Display'],
  ['Detail1Color', 'Detail'],
  ['EyesColor', 'Eyes'],
];

export function colorToHex(color: ColorRGBA): string {
  const css = gameColorToCSS(color);
  const match = css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return '#000000';
  return '#' + [match[1], match[2], match[3]].map(n => parseInt(n, 10).toString(16).padStart(2, '0')).join('');
}

export function skinToHexPalette(skin: IsleSkin): string {
  return HEX_CHANNEL_LABELS
    .map(([key, label]) => `${label}: ${colorToHex(skin[key])}`)
    .join('\n');
}

export function parseHexPalette(text: string, currentSkin: IsleSkin): ManualColors | null {
  const labelMap: Record<string, ColorChannelKey> = {};
  for (const [key, label] of HEX_CHANNEL_LABELS) labelMap[label.toLowerCase()] = key;

  const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean);
  const result: Partial<ManualColors> = {};

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const label = line.slice(0, colonIdx).trim().toLowerCase();
    const hex = line.slice(colonIdx + 1).trim();
    const key = labelMap[label];
    if (!key) continue;
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    result[key] = {
      R: Math.round((r / 255) * 3000),
      G: Math.round((g / 255) * 3000),
      B: Math.round((b / 255) * 3000),
      A: currentSkin[key].A,
    };
  }

  if (Object.keys(result).length === 0) return null;

  const full: ManualColors = {} as ManualColors;
  for (const [key] of HEX_CHANNEL_LABELS) {
    full[key] = result[key] ?? currentSkin[key];
  }
  return full;
}
