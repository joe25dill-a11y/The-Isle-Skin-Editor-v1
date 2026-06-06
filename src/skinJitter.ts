import { classifyValue } from './colorKnowledge';
import {
  COLOR_CHANNELS,
  ColorChannelKey,
  ColorRGBA,
  ChannelHintRanges,
  AestheticColorHints,
  mulberry32,
  hash32,
} from './skinGenerator';

export type ColorJitterStrength = 'nearby' | 'wild';

function clampToHint(v: number, range: [number, number] | undefined): number {
  if (!range) return v;
  return Math.max(range[0], Math.min(range[1], v));
}

function jitterComponent(v: number, rng: () => number, strength: ColorJitterStrength): number {
  const tier = classifyValue(v);
  if (strength === 'nearby') {
    switch (tier) {
      case 'normalized':
        return v + (rng() - 0.5) * 0.06;
      case 'zero':
        return v;
      case 'standard_negative':
      case 'deep_negative':
        return v + Math.round((rng() - 0.5) * 120);
      case 'normal_vivid':
      case 'extreme_high':
        return v + Math.round((rng() - 0.5) * Math.max(80, Math.abs(v) * 0.04));
      case 'giga_negative':
      case 'giga_positive': {
        const mag = Math.max(1e6, Math.abs(v));
        return v + (rng() - 0.5) * mag * 0.008;
      }
      default:
        return v;
    }
  }
  // wild — larger drift, still anchored to current value
  switch (tier) {
    case 'normalized':
      return v + (rng() - 0.5) * 0.18;
    case 'zero':
      return (rng() - 0.5) * 0.1;
    case 'standard_negative':
    case 'deep_negative':
      return v + Math.round((rng() - 0.5) * 800);
    case 'normal_vivid':
    case 'extreme_high':
      return v + Math.round((rng() - 0.5) * Math.max(400, Math.abs(v) * 0.15));
    case 'giga_negative':
    case 'giga_positive': {
      const mag = Math.max(1e6, Math.abs(v));
      return v + (rng() - 0.5) * mag * 0.06;
    }
    default:
      return v;
  }
}

function snapJittered(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v > 0 && v <= 1 && v !== Math.round(v)) return Math.round(v * 1000) / 1000;
  if (Math.abs(v) >= 1 || Number.isInteger(v)) return Math.round(v);
  return Math.round(v * 1000) / 1000;
}

function jitterChannel(
  color: ColorRGBA,
  rng: () => number,
  hint: ChannelHintRanges | undefined,
  strength: ColorJitterStrength,
): ColorRGBA {
  return {
    R: clampToHint(snapJittered(jitterComponent(color.R, rng, strength)), hint?.R),
    G: clampToHint(snapJittered(jitterComponent(color.G, rng, strength)), hint?.G),
    B: clampToHint(snapJittered(jitterComponent(color.B, rng, strength)), hint?.B),
    A: clampToHint(snapJittered(jitterComponent(color.A, rng, strength)), hint?.A),
  };
}

const CHANNEL_OFFSETS: Record<ColorChannelKey, number> = {
  MaleDisplayColor: 1,
  MarkingsColor: 10007,
  BodyColor: 20011,
  FlankColor: 30013,
  UnderbellyColor: 40009,
  Detail1Color: 50021,
  EyesColor: 60029,
};

/** Perturb colors from a base skin; keeps the same general glitch character. */
export function jitterSkinColors(
  base: Record<ColorChannelKey, ColorRGBA>,
  seed: number,
  hints: AestheticColorHints | null,
  strength: ColorJitterStrength,
): Record<ColorChannelKey, ColorRGBA> {
  const result = {} as Record<ColorChannelKey, ColorRGBA>;
  for (const key of COLOR_CHANNELS) {
    const rng = mulberry32(hash32(seed, 0, CHANNEL_OFFSETS[key]));
    result[key] = jitterChannel(base[key], rng, hints?.channelHints?.[key], strength);
  }
  return result;
}
