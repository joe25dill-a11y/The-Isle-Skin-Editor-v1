import type { AestheticTarget } from './aestheticTypes';
import type { SkinPreset } from './presets';
import { SKIN_PRESETS } from './presets';
import { COLOR_CHANNELS, ColorRGBA, IsleSkin } from './skinGenerator';
import { CANONICAL_PRESET_BY_TARGET } from './aestheticTargetMap';

function channelClose(a: number, b: number): boolean {
  if (a === b) return true;
  const diff = Math.abs(a - b);
  if (diff < 0.01) return true;
  const scale = Math.max(Math.abs(a), Math.abs(b), 1);
  return diff / scale < 1e-9;
}

function colorClose(a: ColorRGBA, b: ColorRGBA): boolean {
  return (['R', 'G', 'B', 'A'] as const).every(k => channelClose(a[k], b[k]));
}

export function getCanonicalPresetForTarget(target: AestheticTarget): SkinPreset | undefined {
  const name = CANONICAL_PRESET_BY_TARGET[target];
  if (!name) return undefined;
  return SKIN_PRESETS.find(p => p.name === name);
}

export function skinMatchesCanonicalPreset(skin: IsleSkin, target: AestheticTarget): boolean {
  const preset = getCanonicalPresetForTarget(target);
  if (!preset) return false;
  const ref = preset.skin;
  if (Math.round(skin.SkinVariation) !== Math.round(ref.SkinVariation)) return false;
  if (Math.round(skin.PatternIndex) !== Math.round(ref.PatternIndex)) return false;
  return COLOR_CHANNELS.every(k => colorClose(skin[k], ref[k]));
}

export function matchAestheticTemplate(skin: IsleSkin): AestheticTarget | null {
  for (const target of Object.keys(CANONICAL_PRESET_BY_TARGET) as AestheticTarget[]) {
    if (skinMatchesCanonicalPreset(skin, target)) return target;
  }
  return null;
}
