export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mix seed inputs into a stable unsigned 32-bit value (avoids Int32 wrap collisions). */
export function hash32(seed: number, dinoIndex: number, offset = 0): number {
  let h = (Math.floor(seed) >>> 0) ^ Math.imul(dinoIndex >>> 0, 0x9e3779b1) ^ Math.imul(offset >>> 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}

function clampFinite(n: number, fallback: number): number {
  return Number.isFinite(n) ? n : fallback;
}

function clampChannel(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

/** UE normalized floats have fractional parts; integer game values (0, 1, 100…) are not normalized. */
function isNormalizedFloat(v: number): boolean {
  return v > 0 && v <= 1 && v !== Math.round(v);
}

/** Alpha uses 0–1 as normalized opacity; RGB uses fractional 0–1 only (integer game values differ). */
function isNormalizedAlpha(v: number): boolean {
  return v >= 0 && v <= 1;
}

export type SkinMode = 'normal' | 'albino' | 'glitch';

export const COLOR_CHANNELS = [
  'MaleDisplayColor',
  'MarkingsColor',
  'BodyColor',
  'FlankColor',
  'UnderbellyColor',
  'Detail1Color',
  'EyesColor',
] as const;

export type ColorChannelKey = typeof COLOR_CHANNELS[number];

export type GlitchChannels = Record<ColorChannelKey, boolean>;

export const ALL_GLITCH: GlitchChannels = Object.fromEntries(
  COLOR_CHANNELS.map(k => [k, true])
) as GlitchChannels;

export const NONE_GLITCH: GlitchChannels = Object.fromEntries(
  COLOR_CHANNELS.map(k => [k, false])
) as GlitchChannels;

export interface ColorRGBA {
  R: number;
  G: number;
  B: number;
  A: number;
}

export interface IsleSkin {
  bIsFemale: boolean;
  SkinVariation: number;
  PatternIndex: number;
  MaleDisplayColor: ColorRGBA;
  MarkingsColor: ColorRGBA;
  BodyColor: ColorRGBA;
  FlankColor: ColorRGBA;
  UnderbellyColor: ColorRGBA;
  Detail1Color: ColorRGBA;
  EyesColor: ColorRGBA;
}

export interface SkinRarity {
  name: string;
  color: string;
  glow: string;
}

function nextRound(rng: () => number, min: number, max: number, step: number): number {
  const raw = min + rng() * (max - min);
  return parseFloat((Math.round(raw / step) * step).toFixed(1));
}

function normalColor(rng: () => number): ColorRGBA {
  return {
    R: nextRound(rng, 0, 3000, 100),
    G: nextRound(rng, 0, 3000, 100),
    B: nextRound(rng, 0, 3000, 100),
    A: nextRound(rng, 500, 3000, 100),
  };
}

export interface AlbinoTint {
  R: number;
  G: number;
  B: number;
}

export const DEFAULT_ALBINO_TINT: AlbinoTint = { R: 9999, G: 9999, B: 9999 };

function albinoColor(tint: AlbinoTint): ColorRGBA {
  return {
    R: clampChannel(tint.R, 0, 9999),
    G: clampChannel(tint.G, 0, 9999),
    B: clampChannel(tint.B, 0, 9999),
    A: 9999.0,
  };
}

function glitchChannelWeights(negativity: number): number[] {
  const n = clampChannel(negativity, 0, 100) / 100;
  // Low negativity: mostly normal game-range values
  const low =  [0, 0, 0, 0.20, 0.60, 0.10, 0.05, 0.05];
  // Default (negativity 50): original hardcoded distribution
  const mid =  [0.12, 0.13, 0.13, 0.10, 0.12, 0.12, 0.10, 0.18];
  // High negativity: heavy negative / extreme glitch
  const high = [0.20, 0.20, 0.22, 0.06, 0.08, 0.10, 0.08, 0.06];
  if (n <= 0.5) {
    const t = n * 2;
    return mid.map((w, i) => low[i] + (w - low[i]) * t);
  }
  const t = (n - 0.5) * 2;
  return mid.map((w, i) => w + (high[i] - w) * t);
}

function glitchChannel(rng: () => number, negativity: number = DEFAULT_BIAS.negativity): number {
  const weights = glitchChannelWeights(negativity);
  const roll = rng();
  let cum = 0;
  for (let i = 0; i < weights.length; i++) {
    cum += weights[i];
    if (roll < cum) {
      switch (i) {
        case 0:
          return nextRound(rng, -999999999, -1000000, 1);
        case 1:
          return nextRound(rng, -999999, -10000, 1);
        case 2:
          return nextRound(rng, -9999, -999, 1);
        case 3:
          return parseFloat(rng().toFixed(10));
        case 4:
          return nextRound(rng, 200, 9999, 100);
        case 5:
          return nextRound(rng, 10000, 999999, 1);
        case 6:
          return nextRound(rng, 1000000, 999999999, 1);
        default:
          return 0;
      }
    }
  }
  return 0;
}

function glitchColor(rng: () => number, negativity: number = DEFAULT_BIAS.negativity): ColorRGBA {
  // Each channel component is independently rolled so you get wild mixed results
  // like R=-99399, G=-999, B=88888 — matching real observed glitch skins
  return {
    R: glitchChannel(rng, negativity),
    G: glitchChannel(rng, negativity),
    B: glitchChannel(rng, negativity),
    A: glitchChannel(rng, negativity),
  };
}

function generateChannel(rng: () => number, mode: SkinMode, glitchThisChannel: boolean, albinoTint: AlbinoTint): ColorRGBA {
  if (mode === 'albino') return albinoColor(albinoTint);
  if (glitchThisChannel) return glitchColor(rng);
  return normalColor(rng);
}

// Each channel gets its own RNG derived from the seed so toggling one never shifts the others
export function generateSkin(
  seed: number,
  mode: SkinMode,
  dinoIndex: number,
  isFemale: boolean,
  glitchChannels: GlitchChannels = ALL_GLITCH,
  albinoTint: AlbinoTint = DEFAULT_ALBINO_TINT
): IsleSkin {
  const safeSeed = clampFinite(seed, 1);
  const safeDino = Math.max(0, Math.min(DINO_OPTIONS.length - 1, Math.floor(clampFinite(dinoIndex, 0))));
  const base = hash32(safeSeed, safeDino);
  const rngBase = mulberry32(base);
  const skinVariation = mode === 'glitch'
    ? nextRound(rngBase, -999, 10, 1)
    : nextRound(rngBase, 0, 10, 1);
  const patternIndex = mode === 'glitch'
    ? nextRound(rngBase, -999, 5, 1)
    : nextRound(rngBase, 0, 5, 1);

  const channelOffsets: Record<ColorChannelKey, number> = {
    MaleDisplayColor: 1,
    MarkingsColor:    10007,
    BodyColor:        20011,
    FlankColor:       30013,
    UnderbellyColor:  40009,
    Detail1Color:     50021,
    EyesColor:        60029,
  };
  const channelRngs = Object.fromEntries(
    COLOR_CHANNELS.map(k => [k, mulberry32(hash32(safeSeed, safeDino, channelOffsets[k]))])
  ) as Record<ColorChannelKey, () => number>;

  return {
    bIsFemale: isFemale,
    SkinVariation: skinVariation,
    PatternIndex: patternIndex,
    MaleDisplayColor: generateChannel(channelRngs.MaleDisplayColor, mode, mode === 'glitch' && glitchChannels.MaleDisplayColor, albinoTint),
    MarkingsColor:    generateChannel(channelRngs.MarkingsColor,    mode, mode === 'glitch' && glitchChannels.MarkingsColor,    albinoTint),
    BodyColor:        generateChannel(channelRngs.BodyColor,        mode, mode === 'glitch' && glitchChannels.BodyColor,        albinoTint),
    FlankColor:       generateChannel(channelRngs.FlankColor,       mode, mode === 'glitch' && glitchChannels.FlankColor,       albinoTint),
    UnderbellyColor:  generateChannel(channelRngs.UnderbellyColor,  mode, mode === 'glitch' && glitchChannels.UnderbellyColor,  albinoTint),
    Detail1Color:     generateChannel(channelRngs.Detail1Color,     mode, mode === 'glitch' && glitchChannels.Detail1Color,     albinoTint),
    EyesColor:        generateChannel(channelRngs.EyesColor,        mode, mode === 'glitch' && glitchChannels.EyesColor,        albinoTint),
  };
}

export function determineRarity(skin: IsleSkin, mode: SkinMode): SkinRarity {
  const glitchedChannelCount = COLOR_CHANNELS.filter(k => isGlitchColor(skin[k])).length;
  const layoutGlitch = skin.SkinVariation < 0 || skin.PatternIndex < 0;
  if (mode === 'glitch' || glitchedChannelCount > 0 || layoutGlitch) {
    const allVals = COLOR_CHANNELS.flatMap(k => Object.values(skin[k]));
    const hasExtreme = allVals.some(v => Math.abs(v) > 999999);
    const hasMixed = allVals.some(v => v <= -9999) && allVals.some(v => v > 9999);
    if (hasExtreme || hasMixed) return { name: 'Legendary', color: '#f59e0b', glow: 'shadow-amber-500/50' };
    if (glitchedChannelCount >= 4) return { name: 'Epic', color: '#ec4899', glow: 'shadow-pink-500/50' };
    if (glitchedChannelCount >= 2) return { name: 'Rare', color: '#3b82f6', glow: 'shadow-blue-500/50' };
    if (glitchedChannelCount >= 1 || layoutGlitch) return { name: 'Uncommon', color: '#22c55e', glow: 'shadow-green-500/50' };
    return { name: 'Common', color: '#94a3b8', glow: '' };
  }
  if (mode === 'albino') return { name: 'Rare', color: '#3b82f6', glow: 'shadow-blue-500/50' };

  const maxVal = Math.max(
    ...Object.values(skin.BodyColor),
    ...Object.values(skin.MarkingsColor)
  );
  if (maxVal > 2500) return { name: 'Uncommon', color: '#22c55e', glow: 'shadow-green-500/50' };
  return { name: 'Common', color: '#94a3b8', glow: '' };
}

/** Convert game ColorRGBA to linear 0–1 vec3 for Three.js (UE-style, not CSS preview). */
export function gameColorToVec3(color: ColorRGBA): [number, number, number] {
  const map = (v: number): number => {
    if (!Number.isFinite(v)) return 0;
    if (isNormalizedFloat(v)) return v;
    if (v === 0) return 0;
    if (v > 1) return Math.min(1, Math.log10(v) / Math.log10(1e9));
    return Math.min(0.7, (Math.log10(Math.abs(v)) / Math.log10(1e9)) * 0.7);
  };
  return [map(color.R), map(color.G), map(color.B)];
}

/** Alpha 0–1 for 3D materials. */
export function gameColorAlpha(color: ColorRGBA): number {
  const rawA = color.A;
  if (!Number.isFinite(rawA)) return 1;
  if (isNormalizedAlpha(rawA)) return rawA;
  if (rawA > 1) return Math.min(1, Math.log10(rawA) / Math.log10(9999));
  return Math.max(0.15, 1 - Math.min(1, Math.log10(Math.abs(rawA)) / Math.log10(9999)));
}

export function gameColorToCSS(color: ColorRGBA): string {
  const map = (v: number): number => {
    if (!Number.isFinite(v)) return 0;
    if (isNormalizedFloat(v)) {
      return Math.round(v * 255);
    }
    if (v === 0) return 0;
    if (v > 1) {
      // Log-scale so extreme positives (millions/billions) show as distinct
      // vivid colors rather than all clamping to white
      return Math.min(255, Math.round((Math.log10(v) / Math.log10(1e9)) * 255));
    }
    // Negative: log-scale the absolute value, map to 0–180 for a visually
    // distinct dimmer look that lets you tell -9999 from -999999999
    return Math.min(180, Math.round((Math.log10(Math.abs(v)) / Math.log10(1e9)) * 180));
  };

  // Alpha: negative alpha renders as low opacity glitch effect
  const rawA = color.A;
  let a: number;
  if (!Number.isFinite(rawA)) {
    a = 1;
  } else if (isNormalizedAlpha(rawA)) {
    a = rawA;
  } else if (rawA > 1) {
    a = Math.min(1, Math.log10(rawA) / Math.log10(9999));
  } else {
    // Negative alpha — semi-transparent glitch
    a = Math.max(0.15, 1 - Math.min(1, Math.log10(Math.abs(rawA)) / Math.log10(9999)));
  }
  return `rgba(${map(color.R)}, ${map(color.G)}, ${map(color.B)}, ${a.toFixed(2)})`;
}

export interface GenerationBias {
  brightness: number;
  negativity: number;
  saturation: number;
}

export const DEFAULT_BIAS: GenerationBias = { brightness: 50, negativity: 50, saturation: 50 };

export interface ChannelHintRanges {
  R: [number, number];
  G: [number, number];
  B: [number, number];
  A: [number, number];
}

export interface AestheticColorHints {
  channelHints: Partial<Record<ColorChannelKey, ChannelHintRanges>>;
  patternSuggestion?: { skinVariation: number; patternIndex: number };
}

function snapGuidedValue(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v > 0 && v <= 1 && v !== Math.round(v)) return Math.round(v * 1000) / 1000;
  if (Math.abs(v) >= 1 || Number.isInteger(v)) return Math.round(v);
  return Math.round(v * 1000) / 1000;
}

/** Pick RGBA from aesthetic template hint ranges (shared with colorKnowledge.generateGuidedColors). */
export function pickGuidedChannelColor(rng: () => number, hint: ChannelHintRanges): ColorRGBA {
  const pick = (range: [number, number]) =>
    snapGuidedValue(range[0] + rng() * (range[1] - range[0]));
  return { R: pick(hint.R), G: pick(hint.G), B: pick(hint.B), A: pick(hint.A) };
}

export function generateSkinWithBias(
  seed: number,
  mode: SkinMode,
  dinoIndex: number,
  isFemale: boolean,
  glitchChannels: GlitchChannels = ALL_GLITCH,
  albinoTint: AlbinoTint = DEFAULT_ALBINO_TINT,
  bias: GenerationBias = DEFAULT_BIAS,
  aestheticHints?: AestheticColorHints | null
): IsleSkin {
  const safeSeed = clampFinite(seed, 1);
  const safeDino = Math.max(0, Math.min(DINO_OPTIONS.length - 1, Math.floor(clampFinite(dinoIndex, 0))));
  const safeBias: GenerationBias = {
    brightness: clampChannel(clampFinite(bias.brightness, DEFAULT_BIAS.brightness), 0, 100),
    negativity: clampChannel(clampFinite(bias.negativity, DEFAULT_BIAS.negativity), 0, 100),
    saturation: clampChannel(clampFinite(bias.saturation, DEFAULT_BIAS.saturation), 0, 100),
  };

  // Albino mode has no bias/color hints — delegate directly
  if (mode === 'albino') return generateSkin(safeSeed, mode, safeDino, isFemale, glitchChannels, albinoTint);

  const base = hash32(safeSeed, safeDino);
  const rngBase = mulberry32(base);

  // In glitch mode, SkinVariation/PatternIndex use the glitch range (-999 to 10/5)
  const skinVariation = aestheticHints?.patternSuggestion?.skinVariation ??
    (mode === 'glitch' ? nextRound(rngBase, -999, 10, 1) : nextRound(rngBase, 0, 10, 1));
  const patternIndex = aestheticHints?.patternSuggestion?.patternIndex ??
    (mode === 'glitch' ? nextRound(rngBase, -999, 5, 1) : nextRound(rngBase, 0, 5, 1));

  const brt = safeBias.brightness / 100;
  const sat = safeBias.saturation / 100;
  const minVal = Math.round((1 - brt) * 500);
  const maxVal = Math.round(500 + brt * 2500);
  const spread = Math.round(sat * 2000);
  const spreadStep = spread < 200 ? 1 : 100;

  const channelOffsets: Record<ColorChannelKey, number> = {
    MaleDisplayColor: 1,
    MarkingsColor:    10007,
    BodyColor:        20011,
    FlankColor:       30013,
    UnderbellyColor:  40009,
    Detail1Color:     50021,
    EyesColor:        60029,
  };
  const channelRngs = Object.fromEntries(
    COLOR_CHANNELS.map(k => [k, mulberry32(hash32(safeSeed, safeDino, channelOffsets[k]))])
  ) as Record<ColorChannelKey, () => number>;

  const biasedColor = (rng: () => number, isGlitchChannel: boolean): ColorRGBA => {
    if (isGlitchChannel) return glitchColor(rng, safeBias.negativity);
    if (mode === 'glitch') return normalColor(rng);
    const b = nextRound(rng, minVal, maxVal, 100);
    const r = Math.max(0, Math.min(3000, b + nextRound(rng, -spread / 2, spread / 2, spreadStep)));
    const g = Math.max(0, Math.min(3000, b + nextRound(rng, -spread / 2, spread / 2, spreadStep)));
    const bl = Math.max(0, Math.min(3000, b + nextRound(rng, -spread / 2, spread / 2, spreadStep)));
    return { R: r, G: g, B: bl, A: nextRound(rng, 500, 3000, 100) };
  };

  const guidedColor = (key: ColorChannelKey): ColorRGBA => {
    const hint = aestheticHints?.channelHints?.[key];
    const isGlitchCh = mode === 'glitch' && glitchChannels[key];
    const hasAestheticHint = aestheticHints?.channelHints?.[key] != null;
    if (hint && (mode !== 'glitch' || isGlitchCh || hasAestheticHint)) {
      return pickGuidedChannelColor(channelRngs[key], hint);
    }
    return biasedColor(channelRngs[key], isGlitchCh);
  };

  return {
    bIsFemale: isFemale,
    SkinVariation: skinVariation,
    PatternIndex: patternIndex,
    MaleDisplayColor: guidedColor('MaleDisplayColor'),
    MarkingsColor:    guidedColor('MarkingsColor'),
    BodyColor:        guidedColor('BodyColor'),
    FlankColor:       guidedColor('FlankColor'),
    UnderbellyColor:  guidedColor('UnderbellyColor'),
    Detail1Color:     guidedColor('Detail1Color'),
    EyesColor:        guidedColor('EyesColor'),
  };
}

export function isGlitchColor(color: ColorRGBA): boolean {
  return [color.R, color.G, color.B, color.A].some(v => v < 0 || v > 9999);
}

export const DINO_OPTIONS = [
  'Allosaurus',
  'Austroraptor',
  'Baryonyx',
  'Beipiaosaurus',
  'Carnotaurus',
  'Ceratosaurus',
  'Compsognathus',
  'Deinosuchus',
  'Diabloceratops',
  'Dilophosaurus',
  'Dryosaurus',
  'Gallimimus',
  'Herrerasaurus',
  'Hypsilophodon',
  'Maiasaura',
  'Omniraptor',
  'Pachycephalosaurus',
  'Pteranodon',
  'Stegosaurus',
  'Tenontosaurus',
  'Triceratops',
  'Troodon',
  'Tyrannosaurus Rex',
] as const;

export type DinoName = typeof DINO_OPTIONS[number];

export const CHANNEL_LABELS: Record<ColorChannelKey, string> = {
  MaleDisplayColor: 'Display',
  MarkingsColor: 'Markings',
  BodyColor: 'Body',
  FlankColor: 'Flank',
  UnderbellyColor: 'Underbelly',
  Detail1Color: 'Detail',
  EyesColor: 'Eyes',
};

export interface BreedResult {
  skin: IsleSkin;
  // which parent each channel came from: 'A' or 'B'
  inheritance: Record<ColorChannelKey, 'A' | 'B'>;
}

export function breedSkins(parentA: IsleSkin, parentB: IsleSkin, breedSeed: number): BreedResult {
  const rng = mulberry32(breedSeed);
  const inheritance = {} as Record<ColorChannelKey, 'A' | 'B'>;
  const channels: Partial<Record<ColorChannelKey, ColorRGBA>> = {};

  for (const key of COLOR_CHANNELS) {
    const fromA = rng() < 0.5;
    inheritance[key] = fromA ? 'A' : 'B';
    channels[key] = { ...(fromA ? parentA[key] : parentB[key]) };
  }

  // SkinVariation and PatternIndex each independently inherited
  const skinVar = rng() < 0.5 ? parentA.SkinVariation : parentB.SkinVariation;
  const patIdx = rng() < 0.5 ? parentA.PatternIndex : parentB.PatternIndex;
  const isFemale = rng() < 0.5 ? parentA.bIsFemale : parentB.bIsFemale;

  return {
    skin: {
      bIsFemale: isFemale,
      SkinVariation: skinVar,
      PatternIndex: patIdx,
      MaleDisplayColor: channels.MaleDisplayColor!,
      MarkingsColor: channels.MarkingsColor!,
      BodyColor: channels.BodyColor!,
      FlankColor: channels.FlankColor!,
      UnderbellyColor: channels.UnderbellyColor!,
      Detail1Color: channels.Detail1Color!,
      EyesColor: channels.EyesColor!,
    },
    inheritance,
  };
}

// ── Hue Remap ────────────────────────────────────────────────────────────────

export interface HueVariant {
  name: string;
  /** Display color for the swatch */
  css: string;
  /** R/G/B rotation: which slot gets which source slot. Index = [R_src, G_src, B_src] */
  rotation: [number, number, number];
}

// Each variant defines where the R, G, B outputs come from in the source color.
// E.g. Pink (baseline) = [R→R, G→G, B→B]. Green = [G→R, B→G, R→B] which
// shifts the dominant channel forward so negative-red becomes negative-green, etc.
export const HUE_VARIANTS: HueVariant[] = [
  { name: 'Pink',   css: '#f472b6', rotation: [0, 1, 2] }, // R→R  G→G  B→B  (baseline, no change)
  { name: 'Yellow', css: '#facc15', rotation: [0, 0, 2] }, // R→R  R→G  B→B  → R fills both R+G; void B stays void
  { name: 'Green',  css: '#4ade80', rotation: [1, 0, 2] }, // G→R  R→G  B→B  → swap R and G axes
  { name: 'Cyan',   css: '#22d3ee', rotation: [2, 1, 0] }, // B→R  G→G  R→B  → swap R and B axes
  { name: 'Orange', css: '#fb923c', rotation: [0, 2, 1] }, // R→R  B→G  G→B  → swap G and B axes
  { name: 'Purple', css: '#c084fc', rotation: [2, 0, 1] }, // B→R  R→G  G→B  → full cycle rotation
];

function rotateChannelRGB(c: ColorRGBA, rot: [number, number, number]): ColorRGBA {
  const src = [c.R, c.G, c.B];
  return { R: src[rot[0]], G: src[rot[1]], B: src[rot[2]], A: c.A };
}

/** Compose two channel rotations: rotate(c, composeRot(outer, inner)) === rotate(rotate(c, inner), outer) */
function composeRot(outer: [number, number, number], inner: [number, number, number]): [number, number, number] {
  return [
    inner[outer[0]],
    inner[outer[1]],
    inner[outer[2]],
  ] as [number, number, number];
}

const ALIGN_AXIS_TO_R: Record<0 | 1 | 2, [number, number, number]> = {
  0: [0, 1, 2],
  1: [1, 0, 2],
  2: [2, 1, 0],
};

function sumAxisMagnitudes(skin: IsleSkin): { rPos: number; gPos: number; bPos: number; rNeg: number; gNeg: number; bNeg: number } {
  const channels = [
    skin.MaleDisplayColor, skin.MarkingsColor, skin.BodyColor,
    skin.FlankColor, skin.UnderbellyColor, skin.Detail1Color,
  ];
  let rPos = 0, gPos = 0, bPos = 0;
  let rNeg = 0, gNeg = 0, bNeg = 0;
  for (const c of channels) {
    if (c.R > 1000) rPos += Math.log10(c.R);
    else if (c.R < -1000) rNeg += Math.log10(Math.abs(c.R));
    if (c.G > 1000) gPos += Math.log10(c.G);
    else if (c.G < -1000) gNeg += Math.log10(Math.abs(c.G));
    if (c.B > 1000) bPos += Math.log10(c.B);
    else if (c.B < -1000) bNeg += Math.log10(Math.abs(c.B));
  }
  return { rPos, gPos, bPos, rNeg, gNeg, bNeg };
}

/** Which R/G/B slot (0/1/2) carries the strongest glitch hue for this skin */
export function detectDominantAxis(skin: IsleSkin): 0 | 1 | 2 {
  return dominantAxisFromSums(sumAxisMagnitudes(skin));
}

function dominantAxisFromSums(sums: ReturnType<typeof sumAxisMagnitudes>): 0 | 1 | 2 {
  const { rPos, gPos, bPos, rNeg, gNeg, bNeg } = sums;
  const maxPos = Math.max(rPos, gPos, bPos);
  if (maxPos > 0) {
    if (rPos >= gPos && rPos >= bPos) return 0;
    if (gPos >= rPos && gPos >= bPos) return 1;
    return 2;
  }
  const maxNeg = Math.max(rNeg, gNeg, bNeg);
  if (maxNeg === 0) return 0;
  if (rNeg >= gNeg && rNeg >= bNeg) return 0;
  if (gNeg >= rNeg && gNeg >= bNeg) return 1;
  return 2;
}

function sumAxisMagnitudesForKeys(skin: IsleSkin, keys: readonly ColorChannelKey[]) {
  let rPos = 0, gPos = 0, bPos = 0;
  let rNeg = 0, gNeg = 0, bNeg = 0;
  for (const key of keys) {
    const c = skin[key];
    if (c.R > 1000) rPos += Math.log10(c.R);
    else if (c.R < -1000) rNeg += Math.log10(Math.abs(c.R));
    if (c.G > 1000) gPos += Math.log10(c.G);
    else if (c.G < -1000) gNeg += Math.log10(Math.abs(c.G));
    if (c.B > 1000) bPos += Math.log10(c.B);
    else if (c.B < -1000) bNeg += Math.log10(Math.abs(c.B));
  }
  return { rPos, gPos, bPos, rNeg, gNeg, bNeg };
}

function effectiveHueRotation(
  base: IsleSkin,
  variant: HueVariant,
  axisKeys?: readonly ColorChannelKey[],
): [number, number, number] {
  const sums = axisKeys ? sumAxisMagnitudesForKeys(base, axisKeys) : sumAxisMagnitudes(base);
  const align = ALIGN_AXIS_TO_R[dominantAxisFromSums(sums)];
  return composeRot(align, composeRot(variant.rotation, align));
}

export type HueRemapProfileId = 'void_spark' | 'colored_base';

export interface HueRemapProfile {
  id: HueRemapProfileId;
  locked: readonly ColorChannelKey[];
  accent: readonly ColorChannelKey[];
}

export const VOID_SPARK_PROFILE: HueRemapProfile = {
  id: 'void_spark',
  locked: [],
  accent: COLOR_CHANNELS,
};

export const COLORED_BASE_PROFILE: HueRemapProfile = {
  id: 'colored_base',
  locked: ['FlankColor', 'UnderbellyColor', 'MaleDisplayColor'],
  accent: ['MarkingsColor', 'BodyColor', 'Detail1Color', 'EyesColor'],
};

export function getHueRemapProfile(id: HueRemapProfileId): HueRemapProfile {
  return id === 'colored_base' ? COLORED_BASE_PROFILE : VOID_SPARK_PROFILE;
}

function isVoidBody(body: ColorRGBA): boolean {
  return body.R < -10000 && body.G < -10000 && body.B < -10000;
}

function hasColoredFlankBase(flank: ColorRGBA): boolean {
  return (flank.G < -100000 && flank.B > 100000) || (flank.B < -100000 && flank.G > 100000);
}

export function detectHueRemapProfile(base: IsleSkin): HueRemapProfile {
  if (hasColoredFlankBase(base.FlankColor) && !isVoidBody(base.BodyColor)) {
    return COLORED_BASE_PROFILE;
  }
  return VOID_SPARK_PROFILE;
}

export function remapSkinHue(
  skin: IsleSkin,
  variant: HueVariant,
  base?: IsleSkin,
  profile?: HueRemapProfile,
): IsleSkin {
  const source = base ?? skin;
  const resolved = profile ?? detectHueRemapProfile(source);
  const locked = new Set(resolved.locked);
  const rotation = resolved.id === 'colored_base'
    ? effectiveHueRotation(source, variant, resolved.accent)
    : effectiveHueRotation(source, variant);
  const remap = (c: ColorRGBA) => rotateChannelRGB(c, rotation);
  const pick = (key: ColorChannelKey) =>
    locked.has(key) ? { ...source[key] } : remap(source[key]);

  return {
    ...skin,
    MaleDisplayColor: pick('MaleDisplayColor'),
    MarkingsColor:    pick('MarkingsColor'),
    BodyColor:        pick('BodyColor'),
    FlankColor:       pick('FlankColor'),
    UnderbellyColor:  pick('UnderbellyColor'),
    Detail1Color:     pick('Detail1Color'),
    EyesColor:        pick('EyesColor'),
  };
}

/** Returns the HueVariant that best describes the dominant R/G/B axis of a skin */
export function detectHueVariant(skin: IsleSkin): HueVariant | null {
  const channels = [
    skin.MaleDisplayColor, skin.MarkingsColor, skin.BodyColor,
    skin.FlankColor, skin.UnderbellyColor, skin.Detail1Color,
  ];
  const hasGlitch = channels.some(c => isGlitchColor(c));
  if (!hasGlitch) return null;

  const { rPos, gPos, bPos, rNeg, gNeg, bNeg } = sumAxisMagnitudes(skin);

  // Dominant positive axis
  const maxPos = Math.max(rPos, gPos, bPos);
  // Dominant negative axis (void channels)
  const maxNeg = Math.max(rNeg, gNeg, bNeg);

  if (maxPos === 0 && maxNeg === 0) return HUE_VARIANTS[0]; // fallback to Pink

  // Two strong positive axes → likely Yellow (R+G) or Cyan (G+B) or Purple (R+B)
  if (rPos > 0 && gPos > 0 && bPos <= 0) {
    return rPos >= gPos ? HUE_VARIANTS[0] : HUE_VARIANTS[2]; // Pink or Green based on which is stronger
  }
  if (rPos > 0 && bPos > 0 && gPos <= 0) return HUE_VARIANTS[5]; // Purple (R+B)
  if (gPos > 0 && bPos > 0 && rPos <= 0) return HUE_VARIANTS[3]; // Cyan (G+B)

  // Single strong positive axis
  if (maxPos > 0) {
    if (rPos >= gPos && rPos >= bPos) return HUE_VARIANTS[0]; // Pink (R dominant)
    if (gPos >= rPos && gPos >= bPos) return HUE_VARIANTS[2]; // Green (G dominant)
    return HUE_VARIANTS[3]; // Cyan (B dominant)
  }

  // No strong positives — use negative dominance
  if (rNeg >= gNeg && rNeg >= bNeg) return HUE_VARIANTS[0]; // Pink
  if (gNeg >= rNeg && gNeg >= bNeg) return HUE_VARIANTS[2]; // Green
  return HUE_VARIANTS[3]; // Cyan
}
