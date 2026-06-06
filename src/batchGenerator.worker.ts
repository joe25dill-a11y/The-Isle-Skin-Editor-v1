import {
  generateSkinWithBias,
  type SkinMode,
  type IsleSkin,
  type GlitchChannels,
  type AlbinoTint,
  type GenerationBias,
  type AestheticColorHints,
} from './skinGenerator';

export interface BatchGenerateRequest {
  seeds: number[];
  mode: SkinMode;
  dinoIndex: number;
  isFemale: boolean;
  glitchChannels: GlitchChannels;
  albinoTint: AlbinoTint;
  bias: GenerationBias;
  aestheticHints: AestheticColorHints | null;
}

export interface BatchSkinResult {
  seed: number;
  skin: IsleSkin;
}

export interface BatchGenerateResponse {
  skins: BatchSkinResult[];
}

self.onmessage = (e: MessageEvent<BatchGenerateRequest>) => {
  const { seeds, mode, dinoIndex, isFemale, glitchChannels, albinoTint, bias, aestheticHints } = e.data;
  const skins: BatchSkinResult[] = seeds.map(seed => ({
    seed,
    skin: generateSkinWithBias(seed, mode, dinoIndex, isFemale, glitchChannels, albinoTint, bias, aestheticHints),
  }));
  const response: BatchGenerateResponse = { skins };
  self.postMessage(response);
};
