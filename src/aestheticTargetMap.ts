import type { AestheticTarget } from './aestheticTypes';

/** Render Intelligence targets backed by exact sidebar captures. */
export const CANONICAL_PRESET_BY_TARGET: Partial<Record<AestheticTarget, string>> = {
  lichen: 'Lichen',
  pink_glitter: 'Pink Glitter',
  blue_marauder: 'Blue Marauder',
  amethyst: 'Amethyst',
};

const PRESET_TO_TARGET = Object.fromEntries(
  Object.entries(CANONICAL_PRESET_BY_TARGET).map(([target, name]) => [name, target])
) as Record<string, AestheticTarget>;

export function getAestheticTargetForPresetName(presetName: string): AestheticTarget | null {
  return PRESET_TO_TARGET[presetName] ?? null;
}
