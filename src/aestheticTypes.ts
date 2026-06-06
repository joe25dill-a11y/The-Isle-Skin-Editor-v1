/** Aesthetic targets — kept separate so urlState/App avoid eager colorKnowledge import. */
export type AestheticTarget =
  | 'jungle_camo'
  | 'desert_camo'
  | 'water_camo'
  | 'void_glitch'
  | 'electric_neon'
  | 'lava_glow'
  | 'albino_realistic'
  | 'corrupted_render'
  | 'static_shimmer'
  | 'bloodfire'
  | 'lichen'
  | 'pink_glitter'
  | 'blue_marauder'
  | 'amethyst';

export const VALID_AESTHETIC_TARGETS = new Set<string>([
  'jungle_camo', 'desert_camo', 'water_camo', 'void_glitch', 'electric_neon',
  'lava_glow', 'albino_realistic', 'corrupted_render', 'static_shimmer',
  'bloodfire', 'lichen', 'pink_glitter', 'blue_marauder', 'amethyst',
]);
