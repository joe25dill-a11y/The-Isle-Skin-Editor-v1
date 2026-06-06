import { ColorRGBA, ColorChannelKey, DinoName, IsleSkin, pickGuidedChannelColor } from './skinGenerator';
import { matchAestheticTemplate } from './aestheticPresets';

// ── Value range classification ─────────────────────────────────────────────────
// These map the game's raw shader behavior into named tiers so rules can reason
// about ranges instead of exact numbers.

export type ValueTier =
  | 'giga_negative'    // < -9_999_999  — void black, channel effectively dead
  | 'deep_negative'    // -9_999_999 to -10_000
  | 'standard_negative'// -9_999 to -1
  | 'zero'             // exactly 0
  | 'normalized'       // 0–1 float — realistic, muted
  | 'normal_vivid'     // 1–9_999 — standard vivid color
  | 'extreme_high'     // 10_000–999_999
  | 'giga_positive'    // >= 1_000_000 — extreme bloom / spark
  | 'unknown';

export function classifyValue(v: number): ValueTier {
  if (v < -9_999_999) return 'giga_negative';
  if (v < -10_000) return 'deep_negative';
  if (v < 0) return 'standard_negative';
  if (v === 0) return 'zero';
  if (v <= 1) return 'normalized';
  if (v <= 9_999) return 'normal_vivid';
  if (v < 1_000_000) return 'extreme_high';
  return 'giga_positive';
}

export function classifyChannel(c: ColorRGBA) {
  return { R: classifyValue(c.R), G: classifyValue(c.G), B: classifyValue(c.B), A: classifyValue(c.A) };
}

// ── Rendering rule types ───────────────────────────────────────────────────────

export type RuleScope = DinoName | 'all';
export type RuleConfidence = 'confirmed' | 'estimated';

export interface ChannelPrediction {
  channel: ColorChannelKey;
  visualResult: string;
  warnings: string[];
  confidence: RuleConfidence;
}

export interface RenderPrediction {
  channels: ChannelPrediction[];
  overallEffect: string;
  aestheticTags: string[];
}

// ── Species-specific amplification knowledge ──────────────────────────────────
// These document observed shader reactions per species from experiment logs.

interface SpeciesRule {
  species: RuleScope;
  // Which channels this species amplifies or suppresses
  gbAmplification?: boolean; // G+B values appear much brighter than on other species
  redDominance?: boolean;    // R channel dominates strongly
  normalizedAccuracy?: boolean; // normalized 0–1 values are accurate and muted
  cyanBlowout?: boolean;     // G+B combination blows out to cyan easily
  notes: string;
}

const SPECIES_RULES: SpeciesRule[] = [
  {
    species: 'Beipiaosaurus',
    gbAmplification: true,
    cyanBlowout: true,
    normalizedAccuracy: true,
    notes: 'Strongly amplifies G+B. G+B > 0.42 normalized = cyan blowout. Blue values go bright fast. FlankColor and UnderbellyColor show the amplification most strongly.',
  },
  {
    species: 'Carnotaurus',
    normalizedAccuracy: true,
    notes: 'FlankColor maps to back/dorsal. BodyColor maps to torso/limbs. UnderbellyColor maps to lower mottling.',
  },
  {
    species: 'Troodon',
    normalizedAccuracy: true,
    notes: 'Standard shader behavior. Normalized 0–1 values produce accurate muted naturalistic colors. Same values that produce purple on Troodon may turn cyan-white on Beipi.',
  },
  {
    species: 'Omniraptor',
    notes: 'Balanced for glitch builds. SkinVariation 5 + PatternIndex 8 produces strong static/sparkle. Detail1Color giga-scale values create visible pixel fractures.',
  },
];

// ── Pattern + SkinVariation interaction knowledge ─────────────────────────────

interface PatternRule {
  skinVariation?: number;
  patternIndex?: number;
  effect: string;
  confidence: RuleConfidence;
}

const PATTERN_RULES: PatternRule[] = [
  { skinVariation: 5, patternIndex: 8, effect: 'Heavy static/sparkle overlay. Giga-scale values in Detail1Color create vivid pixel fractures and static noise.', confidence: 'confirmed' },
  { skinVariation: 7, patternIndex: 2, effect: 'Clean mottled breakup pattern. Best for naturalistic camo. Low contrast markings are highly effective.', confidence: 'confirmed' },
  { skinVariation: 7, patternIndex: 3, effect: 'Geometric fracture pattern. Works well with mixed normalized + giga-positive values for energy/rift aesthetics.', confidence: 'confirmed' },
  { skinVariation: 1, patternIndex: 0, effect: 'Minimal pattern — body color is dominant. Good for showing off single strong color values.', confidence: 'confirmed' },
  { skinVariation: 2, patternIndex: 2, effect: 'Hatchling speckle layout — dense glitter coat. Pairs with 9999/-999 vivid stacks (Pink Glitter).', confidence: 'confirmed' },
  { skinVariation: 5, patternIndex: 3, effect: 'Juvenile fracture layout — moss/lichen speckle on void body. Giga-green display drives emissive pattern.', confidence: 'confirmed' },
  { skinVariation: 1, patternIndex: 1, effect: 'Minimal breakup with accent-friendly layout — B-channel sparks read clearly (Blue Marauder).', confidence: 'confirmed' },
];

// ── Single-channel rendering rules ────────────────────────────────────────────
// These fire per-channel regardless of species.

interface ChannelRule {
  tier: ValueTier;
  component: 'R' | 'G' | 'B' | 'A' | 'any';
  visualEffect: string;
  warning?: string;
  confidence: RuleConfidence;
}

const CHANNEL_RULES: ChannelRule[] = [
  // Giga negative
  { tier: 'giga_negative', component: 'any', visualEffect: 'void black — channel is effectively dead', warning: 'Giga-negative values kill a color channel. If all R/G/B are giga-negative the result is pure black regardless of intended color.', confidence: 'confirmed' },
  { tier: 'giga_negative', component: 'R', visualEffect: 'red channel dead — no red contribution', confidence: 'confirmed' },
  { tier: 'giga_negative', component: 'G', visualEffect: 'green channel dead — no green contribution', confidence: 'confirmed' },
  { tier: 'giga_negative', component: 'B', visualEffect: 'blue channel dead — no blue contribution. Purple collapses to red/magenta without blue.', warning: 'Purple requires B to stay positive. Giga-negative B collapses purple to red or black.', confidence: 'confirmed' },
  { tier: 'giga_negative', component: 'A', visualEffect: 'semi-transparent glitch (opacity ~15–50%)', confidence: 'confirmed' },

  // Deep negative
  { tier: 'deep_negative', component: 'any', visualEffect: 'dark shadow hue — dim tinted version of the channel', confidence: 'confirmed' },
  { tier: 'deep_negative', component: 'A', visualEffect: 'reduced opacity glitch effect (50–80% opacity)', confidence: 'confirmed' },

  // Standard negative
  { tier: 'standard_negative', component: 'any', visualEffect: 'murky dim color — darker than 0, retains hue but muted', confidence: 'confirmed' },
  { tier: 'standard_negative', component: 'A', visualEffect: 'near-opaque glitch tint (80–95% opacity)', confidence: 'confirmed' },

  // Zero
  { tier: 'zero', component: 'any', visualEffect: 'channel fully off — no contribution to the mix', confidence: 'confirmed' },

  // Normalized 0–1
  { tier: 'normalized', component: 'R', visualEffect: 'accurate muted red — realistic skin tone range', confidence: 'confirmed' },
  { tier: 'normalized', component: 'G', visualEffect: 'accurate muted green — natural foliage range', confidence: 'confirmed' },
  { tier: 'normalized', component: 'B', visualEffect: 'accurate muted blue — sky/water range, stays subtle', confidence: 'confirmed' },
  { tier: 'normalized', component: 'A', visualEffect: 'full opacity (value = alpha direct)', confidence: 'confirmed' },

  // Normal vivid
  { tier: 'normal_vivid', component: 'R', visualEffect: 'strong vivid red, scales with log10 toward full brightness', confidence: 'confirmed' },
  { tier: 'normal_vivid', component: 'G', visualEffect: 'strong vivid green', confidence: 'confirmed' },
  { tier: 'normal_vivid', component: 'B', visualEffect: 'strong vivid blue', confidence: 'confirmed' },
  { tier: 'normal_vivid', component: 'A', visualEffect: 'near-full opacity, scaling to opaque at 9999', confidence: 'confirmed' },

  // Extreme high
  { tier: 'extreme_high', component: 'any', visualEffect: 'very bright bloom — past normal vivid, starts washing out', confidence: 'confirmed' },
  { tier: 'extreme_high', component: 'A', visualEffect: 'full opacity', confidence: 'confirmed' },

  // Giga positive
  { tier: 'giga_positive', component: 'any', visualEffect: 'extreme spark/bloom — produces visible pixel artifacts at pattern edges', confidence: 'confirmed' },
  { tier: 'giga_positive', component: 'R', visualEffect: 'red spark explosion — bright red pixel scatter on pattern edges', confidence: 'confirmed' },
  { tier: 'giga_positive', component: 'G', visualEffect: 'green spark explosion', confidence: 'confirmed' },
  { tier: 'giga_positive', component: 'B', visualEffect: 'blue spark explosion — can overwhelm into white on some species', confidence: 'confirmed' },
];

// ── Color mixing rules ─────────────────────────────────────────────────────────
// Cross-channel combinations that produce known visual outcomes.

interface MixRule {
  name: string;
  condition: (c: ColorRGBA) => boolean;
  result: string;
  warning?: string;
  species?: RuleScope;
  confidence: RuleConfidence;
}

const MIX_RULES: MixRule[] = [
  {
    name: 'void_black',
    condition: c => classifyValue(c.R) === 'giga_negative' && classifyValue(c.G) === 'giga_negative' && classifyValue(c.B) === 'giga_negative',
    result: 'void black — all channels dead, solid black output',
    confidence: 'confirmed',
  },
  {
    name: 'purple_collapse',
    condition: c => (c.R > 0 || c.G > 0) && classifyValue(c.B) === 'giga_negative',
    result: 'purple intended but B channel dead — renders as red/magenta or black, NOT purple',
    warning: 'Purple requires positive B. Giga-negative B always collapses purple to red or black.',
    confidence: 'confirmed',
  },
  {
    name: 'cyan_mix',
    condition: c => c.G > 0 && c.B > 0 && c.R < c.G * 0.3,
    result: 'cyan — G and B both active with suppressed R produces cyan',
    confidence: 'confirmed',
  },
  {
    name: 'beipi_cyan_blowout',
    condition: c => c.G > 0.42 && c.B > 0.42 && classifyValue(c.G) === 'normalized' && classifyValue(c.B) === 'normalized',
    result: 'BLOWOUT: On Beipiaosaurus, G+B normalized > 0.42 renders as bright cyan-white, not the intended hue',
    warning: 'This value will blowout to cyan-white on Beipiaosaurus. Reduce G+B below 0.35 for accurate color on Beipi.',
    species: 'Beipiaosaurus',
    confidence: 'confirmed',
  },
  {
    name: 'warm_olive_tan',
    condition: c => c.R > c.G * 0.8 && c.R < c.G * 1.3 && c.B < c.G * 0.6 && classifyValue(c.R) === 'normalized' && classifyValue(c.G) === 'normalized',
    result: 'warm olive-tan — natural camo range, grass/scrub environment match',
    confidence: 'confirmed',
  },
  {
    name: 'lemon_yellow',
    condition: c => Math.abs(c.R - c.G) < c.R * 0.2 && c.B < c.G * 0.4 && classifyValue(c.R) === 'normalized',
    result: 'yellow-green / lemon-toxic — balanced R+G with suppressed B',
    confidence: 'confirmed',
  },
  {
    name: 'red_sparks_on_black',
    condition: c => classifyValue(c.R) === 'giga_positive' && classifyValue(c.G) === 'giga_negative' && classifyValue(c.B) === 'giga_negative',
    result: 'red spark explosion on black void — giga R with dead G+B',
    confidence: 'confirmed',
  },
  {
    name: 'rift_energy',
    condition: c => classifyValue(c.R) === 'giga_positive' && classifyValue(c.B) === 'giga_positive' && classifyValue(c.G) === 'deep_negative',
    result: 'purple/magenta rift energy sparks — R+B giga-positive with suppressed G',
    confidence: 'confirmed',
  },
  {
    name: 'acid_green',
    condition: c => classifyValue(c.G) === 'giga_positive' && classifyValue(c.R) === 'deep_negative' && classifyValue(c.B) === 'deep_negative',
    result: 'acid green glitch sparks on dark base',
    confidence: 'confirmed',
  },
  {
    name: 'electric_blue',
    condition: c => classifyValue(c.B) === 'giga_positive' && classifyValue(c.G) === 'normal_vivid' && c.R < 100,
    result: 'electric blue — B giga-positive with vivid G and suppressed R',
    confidence: 'confirmed',
  },
  {
    name: 'natural_realistic',
    condition: c => classifyValue(c.R) === 'normalized' && classifyValue(c.G) === 'normalized' && classifyValue(c.B) === 'normalized',
    result: 'realistic naturalistic color — all normalized values produce accurate biological tones',
    confidence: 'confirmed',
  },
  {
    name: 'negative_alpha_glitch',
    condition: c => c.A < 0,
    result: 'glitch transparency — negative alpha causes semi-transparent shimmer overlay',
    confidence: 'confirmed',
  },
  {
    name: 'pink_glitter_stack',
    condition: c =>
      c.R >= 9999 && c.B >= 9999 && classifyValue(c.G) === 'normal_vivid',
    result: 'pink/magenta glitter stack — maxed R+B with vivid G reads as dense speckle coat',
    confidence: 'confirmed',
  },
  {
    name: 'lichen_moss_display',
    condition: c => classifyValue(c.G) === 'giga_positive' && c.R <= 1 && c.B <= 1,
    result: 'lichen moss emissive — giga-green display G with near-zero R/B drives neon speckle',
    warning: 'Display G beyond Number.MAX_SAFE_INTEGER may round on export — in-game value is intentional.',
    confidence: 'confirmed',
  },
  {
    name: 'blue_marauder_accent',
    condition: c =>
      c.B >= 88888 && classifyValue(c.G) === 'standard_negative' && c.R < 0,
    result: 'blue marauder accent — high positive B on negative R/G body reads as deep blue glitch sparks',
    confidence: 'confirmed',
  },
  {
    name: 'amethyst_flank_glow',
    condition: c =>
      c.R >= 90000000 && c.B >= 90000000 && c.G >= 9000000,
    result: 'amethyst flank shimmer — high R/B with vivid G reads as violet/purple glow on void body',
    confidence: 'confirmed',
  },
];

// ── Aesthetic target templates ─────────────────────────────────────────────────
// These are the "goal" buckets that the generator can target. Each defines
// value ranges that are known to produce the desired aesthetic.

export type { AestheticTarget } from './aestheticTypes';
import type { AestheticTarget } from './aestheticTypes';

export interface AestheticTemplate {
  name: AestheticTarget;
  label: string;
  description: string;
  requiredMode: 'normal' | 'glitch' | 'albino' | 'any';
  // Value range hints per channel (min/max normalized or raw)
  channelHints: Partial<Record<ColorChannelKey, {
    R: [number, number];
    G: [number, number];
    B: [number, number];
    A: [number, number];
  }>>;
  bodyBase?: { R: [number, number]; G: [number, number]; B: [number, number] };
  patternSuggestion?: { skinVariation: number; patternIndex: number };
  avoidSpecies?: DinoName[];
  bestSpecies?: DinoName[];
  tags: string[];
  /** Sidebar preset name for exact in-game capture (also loaded by Targets apply). */
  canonicalPresetName?: string;
}

export const AESTHETIC_TEMPLATES: AestheticTemplate[] = [
  {
    name: 'jungle_camo',
    label: 'Jungle Camo',
    description: 'Muted greens and dark olive tones. Uses normalized 0–1 values with R slightly above G and suppressed B.',
    requiredMode: 'normal',
    channelHints: {
      BodyColor:       { R: [0.45, 0.70], G: [0.50, 0.75], B: [0.15, 0.35], A: [1500, 3000] },
      FlankColor:      { R: [0.15, 0.30], G: [0.18, 0.35], B: [0.05, 0.15], A: [1000, 2500] },
      UnderbellyColor: { R: [0.60, 0.85], G: [0.65, 0.90], B: [0.25, 0.45], A: [2000, 3000] },
      MarkingsColor:   { R: [0.04, 0.09], G: [0.04, 0.09], B: [0.02, 0.05], A: [1500, 3000] },
    },
    patternSuggestion: { skinVariation: 7, patternIndex: 2 },
    avoidSpecies: ['Beipiaosaurus'],
    tags: ['camo', 'realistic', 'stealth'],
  },
  {
    name: 'desert_camo',
    label: 'Desert Camo',
    description: 'Warm tan and dusty ochre. R and G balanced, B suppressed. High underbelly for sunbaked contrast.',
    requiredMode: 'normal',
    channelHints: {
      BodyColor:       { R: [0.65, 0.85], G: [0.55, 0.75], B: [0.20, 0.35], A: [1500, 3000] },
      FlankColor:      { R: [0.25, 0.45], G: [0.20, 0.38], B: [0.08, 0.18], A: [1000, 2500] },
      UnderbellyColor: { R: [0.85, 1.0], G: [0.70, 0.95], B: [0.28, 0.42], A: [2000, 3000] },
      MarkingsColor:   { R: [0.06, 0.11], G: [0.05, 0.09], B: [0.02, 0.04], A: [1500, 3000] },
    },
    patternSuggestion: { skinVariation: 7, patternIndex: 2 },
    tags: ['camo', 'realistic', 'stealth'],
  },
  {
    name: 'water_camo',
    label: 'Swamp / Water Camo',
    description: 'Blue-gray muted tones. G slightly above R, B highest of the three at normalized range.',
    requiredMode: 'normal',
    channelHints: {
      BodyColor:       { R: [0.22, 0.38], G: [0.28, 0.45], B: [0.32, 0.50], A: [1500, 3000] },
      FlankColor:      { R: [0.16, 0.30], G: [0.22, 0.38], B: [0.28, 0.44], A: [1000, 2500] },
      UnderbellyColor: { R: [0.30, 0.48], G: [0.36, 0.54], B: [0.40, 0.56], A: [2000, 3000] },
      MarkingsColor:   { R: [0.10, 0.20], G: [0.14, 0.26], B: [0.16, 0.28], A: [1500, 3000] },
    },
    patternSuggestion: { skinVariation: 7, patternIndex: 2 },
    bestSpecies: ['Deinosuchus'],
    avoidSpecies: ['Beipiaosaurus'],
    tags: ['camo', 'realistic', 'aquatic'],
  },
  {
    name: 'albino_realistic',
    label: 'Albino Realistic',
    description: 'Warm pale tints with soft pink/peach underbelly. Best in albino mode with high tint values.',
    requiredMode: 'albino',
    channelHints: {
      BodyColor:       { R: [8500, 9999], G: [8200, 9800], B: [7800, 9400], A: [9999, 9999] },
      FlankColor:      { R: [7500, 9200], G: [7200, 9000], B: [6800, 8600], A: [9999, 9999] },
      UnderbellyColor: { R: [9000, 9999], G: [8500, 9800], B: [8000, 9500], A: [9999, 9999] },
      MarkingsColor:   { R: [6500, 8200], G: [6000, 7800], B: [5500, 7200], A: [9999, 9999] },
      EyesColor:       { R: [0.85, 1.0], G: [0.75, 0.95], B: [0.65, 0.85], A: [9999, 9999] },
    },
    patternSuggestion: { skinVariation: 6, patternIndex: 1 },
    tags: ['albino', 'realistic', 'pale'],
  },
  {
    name: 'void_glitch',
    label: 'Void Glitch',
    description: 'Pure black base with giga-negative values across all body channels. Paired with selective giga-positive for sparks.',
    requiredMode: 'glitch',
    channelHints: {
      BodyColor:       { R: [-999999999, -999999999], G: [-999999999, -999999999], B: [-999999999, -999999999], A: [-999, -999] },
      MaleDisplayColor:{ R: [600000000, 999999999], G: [500000000, 900000000], B: [700000000, 999999999], A: [-99999, -99999] },
      MarkingsColor:   { R: [-77777777, -55555555], G: [-9999999, -5555555], B: [-77777777, -55555555], A: [-555, -555] },
      FlankColor:      { R: [0.0, 2.5], G: [0.0, 2.5], B: [0.0, 2.5], A: [-888, -888] },
      UnderbellyColor: { R: [0.0, 2.0], G: [0.0, 2.0], B: [0.0, 2.0], A: [-1000, -1000] },
      Detail1Color:    { R: [500000000, 999999999], G: [400000000, 900000000], B: [600000000, 999999999], A: [-777, -777] },
      EyesColor:       { R: [0.0, 0.15], G: [0.0, 0.1], B: [0.0, 0.1], A: [28000, 32000] },
    },
    patternSuggestion: { skinVariation: 5, patternIndex: 8 },
    tags: ['glitch', 'dark', 'void', 'legendary'],
  },
  {
    name: 'electric_neon',
    label: 'Electric Neon',
    description: 'Giga-positive B with vivid G, suppressed R. Produces electric blue and cyan sparks. On Beipi these go extreme.',
    requiredMode: 'glitch',
    channelHints: {
      BodyColor:       { R: [-999999999, -999999999], G: [-999999999, -999999999], B: [-999999999, -999999999], A: [-999, -999] },
      MarkingsColor:   { R: [-77777777, -55555555], G: [444444444, 999999999], B: [777777777, 999999999], A: [-555, -555] },
      FlankColor:      { R: [0.0, 0.5], G: [1.5, 4.5], B: [6.0, 10.0], A: [-888, -888] },
      Detail1Color:    { R: [-9999999, -7777777], G: [333333333, 999999999], B: [888888888, 999999999], A: [-777, -777] },
    },
    patternSuggestion: { skinVariation: 5, patternIndex: 8 },
    bestSpecies: ['Beipiaosaurus'],
    tags: ['glitch', 'neon', 'electric', 'cyan'],
  },
  {
    name: 'lava_glow',
    label: 'Lava Glow',
    description: 'Deep red and orange glitch. Giga-positive R with suppressed G+B. BodyColor void, FlankColor warm orange-red float.',
    requiredMode: 'glitch',
    channelHints: {
      BodyColor:       { R: [-999999999, -999999999], G: [-999999999, -999999999], B: [-999999999, -999999999], A: [-999, -999] },
      MarkingsColor:   { R: [888888888, 999999999], G: [100000000, 333333333], B: [-9999999, -7777777], A: [-555, -555] },
      FlankColor:      { R: [7.0, 12.0], G: [0.0, 0.5], B: [0.0, 0.2], A: [-888, -888] },
      UnderbellyColor: { R: [1.5, 3.0], G: [0.2, 0.6], B: [0.0, 0.1], A: [-1000, -1000] },
      Detail1Color:    { R: [800000000, 999999999], G: [150000000, 400000000], B: [-77777777, -9999999], A: [-777, -777] },
    },
    patternSuggestion: { skinVariation: 5, patternIndex: 8 },
    tags: ['glitch', 'red', 'fire', 'lava'],
  },
  {
    name: 'corrupted_render',
    label: 'Corrupted Render',
    description: 'Mixed negative ranges with a few positive channels. Purple/dark tones with scattered pixel artifacts.',
    requiredMode: 'glitch',
    channelHints: {
      BodyColor:       { R: [-55555555, -9999999], G: [-55555555, -7777777], B: [-88888888, -7777777], A: [-999, -999] },
      MaleDisplayColor:{ R: [500000000, 999999999], G: [-9999999, -7777777], B: [800000000, 999999999], A: [-99999, -99999] },
      MarkingsColor:   { R: [-9999999, -7777777], G: [200000000, 600000000], B: [700000000, 999999999], A: [-555, -555] },
      FlankColor:      { R: [1.0, 4.0], G: [0.0, 0.5], B: [2.0, 6.0], A: [-888, -888] },
      UnderbellyColor: { R: [0.5, 2.0], G: [0.0, 0.4], B: [1.5, 5.0], A: [-1000, -1000] },
      Detail1Color:    { R: [400000000, 888888888], G: [-77777777, -5555555], B: [600000000, 999999999], A: [-777, -777] },
      EyesColor:       { R: [0.2, 0.6], G: [0.0, 0.2], B: [0.4, 0.9], A: [28000, 32000] },
    },
    patternSuggestion: { skinVariation: 5, patternIndex: 8 },
    tags: ['glitch', 'corrupted', 'dark', 'purple'],
  },
  {
    name: 'static_shimmer',
    label: 'Static Shimmer',
    description: 'Void body with chromatic static sparks in multiple channels. All giga-scale values for maximum pixel collision.',
    requiredMode: 'glitch',
    channelHints: {
      BodyColor:       { R: [-999999999, -999999999], G: [-999999999, -999999999], B: [-999999999, -999999999], A: [-999, -999] },
      MaleDisplayColor:{ R: [700000000, 999999999], G: [600000000, 999999999], B: [800000000, 999999999], A: [-99999, -99999] },
      MarkingsColor:   { R: [600000000, 900000000], G: [-9999999, -5555555], B: [700000000, 999999999], A: [-555, -555] },
      Detail1Color:    { R: [800000000, 999999999], G: [800000000, 999999999], B: [-888888888, -777777777], A: [-777, -777] },
      FlankColor:      { R: [7.0, 12.0], G: [10.0, 18.0], B: [15.0, 22.0], A: [-888, -888] },
      UnderbellyColor: { R: [0.0, 1.5], G: [0.0, 1.5], B: [0.0, 2.0], A: [-1000, -1000] },
      EyesColor:       { R: [0.7, 1.0], G: [0.6, 1.0], B: [0.8, 1.0], A: [28000, 32000] },
    },
    patternSuggestion: { skinVariation: 5, patternIndex: 8 },
    tags: ['glitch', 'static', 'rainbow', 'legendary'],
  },
  {
    name: 'bloodfire',
    label: 'Bloodfire',
    description: 'Deep red base with magenta/crimson accents and void body. R dominant at all scales.',
    requiredMode: 'glitch',
    channelHints: {
      BodyColor:       { R: [-999999999, -999999999], G: [-999999999, -999999999], B: [-999999999, -999999999], A: [-999, -999] },
      MaleDisplayColor:{ R: [800000000, 999999999], G: [-9999999, -5555555], B: [-9999999, -5555555], A: [-99999, -99999] },
      MarkingsColor:   { R: [700000000, 999999999], G: [150000000, 333333333], B: [-9999999, -7777777], A: [-555, -555] },
      FlankColor:      { R: [8.0, 12.0], G: [0.0, 0.3], B: [0.0, 0.1], A: [-888, -888] },
      EyesColor:       { R: [0.9, 1.0], G: [0.0, 0.05], B: [0.0, 0.05], A: [30000, 33000] },
    },
    patternSuggestion: { skinVariation: 5, patternIndex: 8 },
    tags: ['glitch', 'red', 'blood', 'dark'],
  },
  {
    name: 'lichen',
    label: 'Lichen',
    description: 'Void-black body with neon green/yellow speckle lichen. Giga-green display channel drives emissive moss pattern.',
    requiredMode: 'glitch',
    channelHints: {
      MaleDisplayColor: { R: [0, 1], G: [5e16, 9.5e16], B: [0, 2], A: [-99999, -50000] },
      MarkingsColor:    { R: [-99999999, -50000000], G: [-99999, -10000], B: [-9999999, -3000000], A: [-999, -100] },
      BodyColor:        { R: [-999999999, -500000000], G: [-99999999999, -50000000000], B: [-999999999, -400000000], A: [-9999, -500] },
      FlankColor:       { R: [0, 5], G: [5, 15], B: [0, 3], A: [-9999, -500] },
      UnderbellyColor:  { R: [-15000, -5000], G: [-15000, -5000], B: [-12000, -6000], A: [-9999, -5000] },
      Detail1Color:     { R: [-999999999, -500000000], G: [-99999999, -1000000], B: [-999999999, -500000000], A: [-9999, -100] },
      EyesColor:        { R: [0.05, 0.2], G: [0.7, 1.0], B: [0.3, 0.7], A: [25000, 35000] },
    },
    patternSuggestion: { skinVariation: 5, patternIndex: 3 },
    bestSpecies: ['Tyrannosaurus Rex'],
    canonicalPresetName: 'Lichen',
    tags: ['glitch', 'green', 'lichen', 'legendary'],
  },
  {
    name: 'pink_glitter',
    label: 'Pink Glitter',
    description: 'Maxed 9999 pink/magenta stack on body and belly with -999 void flanks. Dense glitter speckle coat.',
    requiredMode: 'glitch',
    channelHints: {
      MaleDisplayColor: { R: [-9999, -500], G: [-9999, -500], B: [-9999, -500], A: [-9999, -500] },
      MarkingsColor:    { R: [6000, 9999], G: [500, 3000], B: [6000, 9999], A: [6000, 9999] },
      BodyColor:        { R: [6000, 9999], G: [500, 3000], B: [6000, 9999], A: [6000, 9999] },
      FlankColor:       { R: [-9999, -500], G: [-9999, -500], B: [-9999, -500], A: [-9999, -500] },
      UnderbellyColor:  { R: [6000, 9999], G: [500, 3000], B: [6000, 9999], A: [6000, 9999] },
      Detail1Color:     { R: [-9999, -500], G: [-9999, -500], B: [-9999, -500], A: [-9999, -500] },
      EyesColor:        { R: [6000, 9999], G: [500, 3000], B: [6000, 9999], A: [6000, 9999] },
    },
    patternSuggestion: { skinVariation: 2, patternIndex: 2 },
    bestSpecies: ['Tyrannosaurus Rex'],
    canonicalPresetName: 'Pink Glitter',
    tags: ['glitch', 'pink', 'glitter', 'magenta'],
  },
  {
    name: 'blue_marauder',
    label: 'Blue Marauder',
    description: 'Pink glitch body with deep blue B-channel accents. Mixed negatives and high positives — 6 hue variants via Color Remap.',
    requiredMode: 'glitch',
    channelHints: {
      MaleDisplayColor: { R: [-15000, -5000], G: [-40000, -10000], B: [0, 500], A: [-10000, -2000] },
      MarkingsColor:    { R: [-120000, -50000], G: [-5000, 500], B: [50000, 99999], A: [1000, 5000] },
      BodyColor:        { R: [-120000, -50000], G: [-5000, 500], B: [50000, 99999], A: [4000, 9000] },
      FlankColor:       { R: [1000, 5000], G: [-999999, -500000], B: [500000, 999999], A: [500, 2000] },
      UnderbellyColor:  { R: [-9999, -500], G: [-9999, -500], B: [-50000, -10000], A: [-15000, -5000] },
      Detail1Color:     { R: [50000, 99999], G: [500, 5000], B: [80000, 999999], A: [5000, 15000] },
      EyesColor:        { R: [20000, 40000], G: [5000, 15000], B: [50000, 99999], A: [2000, 6000] },
    },
    patternSuggestion: { skinVariation: 1, patternIndex: 1 },
    bestSpecies: ['Carnotaurus'],
    canonicalPresetName: 'Blue Marauder',
    tags: ['glitch', 'pink', 'blue', 'neon'],
  },
  {
    name: 'amethyst',
    label: 'Amethyst',
    description: 'Void-black body with violet/purple flank shimmer and blinding white-hot eyes. Giga-positive display drives emissive sparkle.',
    requiredMode: 'glitch',
    channelHints: {
      MaleDisplayColor: { R: [5e21, 2e24], G: [5e9, 2e10], B: [5e23, 2e25], A: [-9999, -100] },
      MarkingsColor:    { R: [-99999999, -5000000], G: [-9999999, -500000], B: [-99999999, -5000000], A: [-9999, -100] },
      BodyColor:        { R: [-1e16, -1e14], G: [-1e15, -1e13], B: [-1e13, -1e11], A: [-99999, -1000] },
      FlankColor:       { R: [50000000, 99999999], G: [5000000, 99999999], B: [50000000, 99999999], A: [-9999, -100] },
      UnderbellyColor:  { R: [-99999999, -5000000], G: [-999999999, -50000000], B: [-99999999, -5000000], A: [-9999, -100] },
      Detail1Color:     { R: [-999999999, -50000000], G: [-999999999, -50000000], B: [-999999999, -50000000], A: [-9999, -100] },
      EyesColor:        { R: [1e198, 1e200], G: [1e198, 1e200], B: [1e198, 1e200], A: [20000, 24000] },
    },
    patternSuggestion: { skinVariation: 3, patternIndex: 2 },
    canonicalPresetName: 'Amethyst',
    tags: ['glitch', 'purple', 'violet', 'legendary'],
  },
];

// ── Core prediction engine ─────────────────────────────────────────────────────

function predictChannel(key: ColorChannelKey, color: ColorRGBA, species: RuleScope): ChannelPrediction {
  const tiers = classifyChannel(color);
  const warnings: string[] = [];
  const results: string[] = [];
  let confidence: RuleConfidence = 'estimated';

  // Check mix rules
  for (const rule of MIX_RULES) {
    if (rule.species && rule.species !== 'all' && rule.species !== species) continue;
    if (rule.condition(color)) {
      results.push(rule.result);
      if (rule.warning) warnings.push(rule.warning);
      confidence = rule.confidence;
    }
  }

  // Check species-specific rules
  const speciesRule = SPECIES_RULES.find(r => r.species === species);
  if (speciesRule?.cyanBlowout && color.G > 0.35 && color.B > 0.35 && tiers.G === 'normalized' && tiers.B === 'normalized') {
    warnings.push(`Cyan blowout risk on ${species}: G+B above 0.35 normalized may render as bright cyan-white on this species.`);
  }

  // Always check per-component channel rules for warnings, even if mix rules matched
  const components: ('R' | 'G' | 'B' | 'A')[] = ['R', 'G', 'B', 'A'];
  if (results.length === 0) {
    // No mix rule matched — build the visual result from individual components
    for (const comp of components) {
      const tier = tiers[comp];
      const rule = CHANNEL_RULES.find(r => r.tier === tier && (r.component === comp || r.component === 'any'));
      if (rule) {
        results.push(`${comp}: ${rule.visualEffect}`);
        if (rule.warning && !warnings.includes(rule.warning)) warnings.push(rule.warning);
        if (rule.confidence === 'confirmed') confidence = 'confirmed';
      }
    }
  } else {
    // Mix rules fired — still collect warnings from per-component rules that have them
    for (const comp of components) {
      const tier = tiers[comp];
      const rule = CHANNEL_RULES.find(r => r.tier === tier && (r.component === comp || r.component === 'any') && r.warning);
      if (rule?.warning && !warnings.includes(rule.warning)) warnings.push(rule.warning);
    }
  }

  return {
    channel: key,
    visualResult: results.length > 0 ? results.join(' | ') : 'standard color output',
    warnings,
    confidence,
  };
}

export function predictRenderResult(
  skin: { [K in ColorChannelKey]: ColorRGBA } & { SkinVariation: number; PatternIndex: number },
  species: RuleScope
): RenderPrediction {
  const channelKeys: ColorChannelKey[] = ['MaleDisplayColor', 'MarkingsColor', 'BodyColor', 'FlankColor', 'UnderbellyColor', 'Detail1Color', 'EyesColor'];
  const channels = channelKeys.map(k => predictChannel(k, skin[k], species));

  // Determine overall aesthetic tags
  const tags: Set<string> = new Set();
  let overallEffect = '';

  const body = skin.BodyColor;
  const flank = skin.FlankColor;

  const bodyTiers = classifyChannel(body);
  const isVoidBody = bodyTiers.R === 'giga_negative' && bodyTiers.G === 'giga_negative' && bodyTiers.B === 'giga_negative';

  if (isVoidBody) {
    tags.add('void base');
    overallEffect = 'Black void body';
  }

  // Check for giga sparks
  const allChannels = channelKeys.map(k => skin[k]);
  const hasGigaPositive = allChannels.some(c => [c.R, c.G, c.B].some(v => classifyValue(v) === 'giga_positive'));
  const hasGigaNegative = allChannels.some(c => [c.R, c.G, c.B].some(v => classifyValue(v) === 'giga_negative'));

  if (hasGigaPositive && isVoidBody) {
    tags.add('glitch sparks');
    overallEffect += ' with giga-scale spark explosions';
  }

  if (hasGigaNegative && !isVoidBody) {
    tags.add('dark channels');
    overallEffect += overallEffect ? ' + dead channels' : 'Mixed live and dead color channels';
  }

  // Check flank mix for color identification
  const flankTiers = classifyChannel(flank);
  if (flankTiers.R === 'normalized' && flankTiers.G === 'normalized' && flankTiers.B === 'normalized') {
    if (flank.G > flank.R && flank.B < flank.G * 0.5) {
      tags.add('green tones');
      overallEffect = overallEffect || 'Natural green-dominant coloring';
    } else if (flank.R > flank.G * 0.8 && flank.R < flank.G * 1.3 && flank.B < flank.G * 0.6) {
      tags.add('warm camo');
      overallEffect = overallEffect || 'Warm tan/olive naturalistic camo';
    } else if (flank.B > flank.R && flank.B > flank.G * 0.8) {
      tags.add('water tones');
      overallEffect = overallEffect || 'Cool blue-gray coloring';
    }
  }

  // Pattern interaction
  const patternRule = PATTERN_RULES.find(
    r => r.skinVariation === skin.SkinVariation && r.patternIndex === skin.PatternIndex
  );
  if (patternRule) {
    tags.add('pattern interaction');
    overallEffect += (overallEffect ? '. ' : '') + `Pattern: ${patternRule.effect}`;
  }

  const matchedTemplate = matchAestheticTemplate(skin as IsleSkin);
  if (matchedTemplate) {
    const label = AESTHETIC_TEMPLATES.find(t => t.name === matchedTemplate)?.label ?? matchedTemplate;
    tags.add('reference capture');
    overallEffect += (overallEffect ? '. ' : '') + `Matches canonical capture: ${label}`;
  }

  if (!overallEffect) overallEffect = 'Standard color output — no extreme range values detected';

  return {
    channels,
    overallEffect,
    aestheticTags: Array.from(tags),
  };
}

// ── Guided generation helpers ─────────────────────────────────────────────────
// Used by generateSkinWithBias (via pickGuidedChannelColor) and direct template lookups.

export function generateGuidedColors(
  rng: () => number,
  target: AestheticTarget,
  channel: ColorChannelKey
): ColorRGBA | null {
  const template = AESTHETIC_TEMPLATES.find(t => t.name === target);
  if (!template) return null;
  const hint = template.channelHints[channel];
  if (!hint) return null;
  return pickGuidedChannelColor(rng, hint);
}

export function getAestheticTemplate(target: AestheticTarget): AestheticTemplate | undefined {
  return AESTHETIC_TEMPLATES.find(t => t.name === target);
}

/** Glitch-mode targets in Render Intelligence → Targets */
export const GLITCH_AESTHETIC_TARGETS = AESTHETIC_TEMPLATES.filter(
  t => t.requiredMode === 'glitch'
);
