import {
  IsleSkin,
  ColorRGBA,
  COLOR_CHANNELS,
  ColorChannelKey,
  AlbinoTint,
} from './skinGenerator';

export type ColorMode = 'generated' | 'manual';
export type ManualColors = Record<ColorChannelKey, ColorRGBA>;
export type LockedChannels = Record<ColorChannelKey, boolean>;

export interface SkinMetaOverride {
  SkinVariation: number;
  PatternIndex: number;
  bIsFemale: boolean;
}

export const NO_LOCKS: LockedChannels = Object.fromEntries(
  COLOR_CHANNELS.map(k => [k, false]),
) as LockedChannels;

export function parseLockedFromUrl(keys: string[] | undefined): LockedChannels {
  if (!keys || keys.length === 0) return NO_LOCKS;
  const init = { ...NO_LOCKS };
  for (const k of keys) {
    if (COLOR_CHANNELS.includes(k as ColorChannelKey)) {
      init[k as ColorChannelKey] = true;
    }
  }
  return init;
}

export function snapshotColors(skin: IsleSkin): ManualColors {
  return Object.fromEntries(
    COLOR_CHANNELS.map(k => [k, { ...skin[k] }]),
  ) as ManualColors;
}

export function tintToHex(tint: AlbinoTint): string {
  const r = Math.round(Math.min(255, (tint.R / 9999) * 255));
  const g = Math.round(Math.min(255, (tint.G / 9999) * 255));
  const b = Math.round(Math.min(255, (tint.B / 9999) * 255));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
