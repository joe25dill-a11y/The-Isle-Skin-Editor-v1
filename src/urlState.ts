import {
  DINO_OPTIONS,
  SkinMode,
  GlitchChannels,
  GenerationBias,
  AlbinoTint,
  COLOR_CHANNELS,
  ColorChannelKey,
  ColorRGBA,
  DEFAULT_BIAS,
  IsleSkin,
} from './skinGenerator';
import { AestheticTarget, VALID_AESTHETIC_TARGETS } from './aestheticTypes';
import { tintToHex } from './skinEditorTypes';
import type { LockedChannels } from './skinEditorTypes';
import { parseLockedFromUrl } from './skinEditorTypes';

export type { LockedChannels };

const VALID_MODES: SkinMode[] = ['normal', 'albino', 'glitch'];
const VALID_AESTHETIC = VALID_AESTHETIC_TARGETS;

export function randomSeed(): number {
  return Math.floor(Math.random() * 2147483647);
}

export function parseGlitchFromUrl(glitchParam: string | null): GlitchChannels | null {
  if (!glitchParam) return null;
  const active = new Set(glitchParam.split(',').filter(Boolean));
  return Object.fromEntries(
    COLOR_CHANNELS.map(k => [k, active.has(k)]),
  ) as GlitchChannels;
}

export function parseBiasFromUrl(biasParam: string | null): GenerationBias | null {
  if (!biasParam) return null;
  const parts = biasParam.split(',').map(s => parseInt(s.trim(), 10));
  if (parts.length < 3 || parts.some(v => isNaN(v))) return null;
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  return { brightness: clamp(parts[0]), negativity: clamp(parts[1]), saturation: clamp(parts[2]) };
}

export function parseTintFromUrl(hexParam: string | null): AlbinoTint | null {
  if (!hexParam || !/^[0-9a-fA-F]{6}$/.test(hexParam)) return null;
  const r = parseInt(hexParam.slice(0, 2), 16);
  const g = parseInt(hexParam.slice(2, 4), 16);
  const b = parseInt(hexParam.slice(4, 6), 16);
  return {
    R: Math.round((r / 255) * 9999),
    G: Math.round((g / 255) * 9999),
    B: Math.round((b / 255) * 9999),
  };
}

export function parseAestheticFromUrl(aestheticParam: string | null): AestheticTarget | null {
  if (!aestheticParam || !VALID_AESTHETIC.has(aestheticParam)) return null;
  return aestheticParam as AestheticTarget;
}

const CAPTURE_CHANNELS: ColorChannelKey[] = [
  'MaleDisplayColor', 'MarkingsColor', 'BodyColor',
  'FlankColor', 'UnderbellyColor', 'Detail1Color', 'EyesColor',
];

function isValidCaptureChannel(c: unknown): c is ColorRGBA {
  if (!c || typeof c !== 'object') return false;
  const ch = c as ColorRGBA;
  return Number.isFinite(ch.R) && Number.isFinite(ch.G) && Number.isFinite(ch.B) && Number.isFinite(ch.A);
}

export function encodeSkinCapture(skin: IsleSkin): string {
  const payload = JSON.stringify(skin);
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  bytes.forEach(b => { binary += String.fromCharCode(b); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function parseSkinCapture(param: string | null): IsleSkin | null {
  if (!param) return null;
  try {
    const padded = param.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    const colors: Partial<Record<ColorChannelKey, ColorRGBA>> = {};
    for (const key of CAPTURE_CHANNELS) {
      const c = obj[key];
      if (!isValidCaptureChannel(c)) return null;
      colors[key] = { R: c.R, G: c.G, B: c.B, A: c.A };
    }
    if (
      typeof obj.SkinVariation !== 'number' || !Number.isFinite(obj.SkinVariation) ||
      typeof obj.PatternIndex !== 'number' || !Number.isFinite(obj.PatternIndex)
    ) return null;
    return {
      bIsFemale: obj.bIsFemale === true,
      SkinVariation: obj.SkinVariation,
      PatternIndex: obj.PatternIndex,
      ...colors as Record<ColorChannelKey, ColorRGBA>,
    };
  } catch {
    return null;
  }
}

export interface UrlParams {
  seed: number;
  mode: SkinMode;
  dino: number;
  female: boolean;
  savedId?: string;
  lockedChannels?: string[];
  glitchChannels?: GlitchChannels;
  bias?: GenerationBias;
  aesthetic?: AestheticTarget | null;
  tint?: AlbinoTint;
  skinCapture?: IsleSkin;
}

export function readUrlParams(): UrlParams | null {
  const p = new URLSearchParams(window.location.search);
  const seed = p.get('seed');
  const mode = p.get('mode');
  const dino = p.get('dino');
  const female = p.get('female');
  const savedId = p.get('s');
  const locked = p.get('locked');
  const glitch = p.get('glitch');
  const biasParam = p.get('bias');
  const aestheticParam = p.get('aesthetic');
  const tintParam = p.get('tint');
  const captureParam = p.get('c');
  const hasAny = seed || savedId || mode || dino || female || glitch || locked || biasParam || aestheticParam || tintParam || captureParam;
  if (!hasAny) return null;
  const rawDino = parseInt(dino ?? '0', 10);
  const clampedDino = isNaN(rawDino) ? 0 : Math.max(0, Math.min(DINO_OPTIONS.length - 1, rawDino));
  const parsedMode = VALID_MODES.includes(mode as SkinMode) ? (mode as SkinMode) : 'normal';
  const parsedGlitch = parseGlitchFromUrl(glitch);
  const parsedBias = parseBiasFromUrl(biasParam);
  const parsedAesthetic = aestheticParam ? parseAestheticFromUrl(aestheticParam) : undefined;
  const parsedTint = parseTintFromUrl(tintParam);
  const parsedSeed = seed ? parseInt(seed, 10) : NaN;
  const resolvedSeed = savedId && !seed
    ? 1
    : Number.isFinite(parsedSeed) && parsedSeed >= 1
      ? Math.max(1, Math.min(2147483647, parsedSeed))
      : seed
        ? 1
        : randomSeed();
  return {
    seed: resolvedSeed,
    mode: parsedMode,
    dino: clampedDino,
    female: female === 'true',
    savedId: savedId ?? undefined,
    lockedChannels: locked ? locked.split(',').filter(Boolean) : undefined,
    glitchChannels: parsedGlitch ?? undefined,
    bias: parsedBias ?? undefined,
    aesthetic: aestheticParam !== null ? (parsedAesthetic ?? null) : undefined,
    tint: parsedTint ?? undefined,
    skinCapture: parseSkinCapture(captureParam) ?? undefined,
  };
}

export { parseLockedFromUrl };

export interface ShareUrlInput {
  seed: number;
  mode: SkinMode;
  dinoIndex: number;
  isFemale: boolean;
  glitchChannels: GlitchChannels;
  lockedChannels: LockedChannels;
  savedSkinId: string | null;
  bias: GenerationBias;
  aestheticTarget: AestheticTarget | null;
  albinoTint: AlbinoTint;
  /** When set, encodes exact manual/capture skin in URL (?c=) for share round-trip. */
  skinCapture?: IsleSkin | null;
}

export function buildShareUrl(input: ShareUrlInput, baseHref?: string): string {
  const href = baseHref ?? (typeof window !== 'undefined' ? window.location.href : 'http://localhost/');
  const u = new URL(href);
  u.search = '';
  if (input.savedSkinId) {
    u.searchParams.set('s', input.savedSkinId);
    return u.toString();
  }
  if (input.skinCapture) {
    u.searchParams.set('c', encodeSkinCapture(input.skinCapture));
  }
  u.searchParams.set('seed', input.seed.toString());
  u.searchParams.set('mode', input.mode);
  u.searchParams.set('dino', input.dinoIndex.toString());
  u.searchParams.set('female', input.isFemale.toString());
  if (input.mode === 'glitch') {
    const glitched = COLOR_CHANNELS.filter(k => input.glitchChannels[k]);
    if (glitched.length < 7) u.searchParams.set('glitch', glitched.join(','));
  }
  const locked = COLOR_CHANNELS.filter(k => input.lockedChannels[k]);
  if (locked.length > 0) u.searchParams.set('locked', locked.join(','));
  if (
    input.bias.brightness !== DEFAULT_BIAS.brightness ||
    input.bias.negativity !== DEFAULT_BIAS.negativity ||
    input.bias.saturation !== DEFAULT_BIAS.saturation
  ) {
    u.searchParams.set('bias', `${input.bias.brightness},${input.bias.negativity},${input.bias.saturation}`);
  }
  if (input.aestheticTarget) u.searchParams.set('aesthetic', input.aestheticTarget);
  if (input.mode === 'albino' && tintToHex(input.albinoTint).slice(1) !== 'ffffff') {
    u.searchParams.set('tint', tintToHex(input.albinoTint).slice(1));
  }
  return u.toString();
}

export function getSavedIdFromUrl(url: string = window.location.href): string | null {
  return new URL(url).searchParams.get('s');
}
