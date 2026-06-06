import { hasSpeciesFile } from './speciesFiles';

const BASE = (import.meta.env.VITE_DINO_ASSET_BASE as string | undefined)?.replace(/\/$/, '') ?? '';

export const isDinoAssetsConfigured = BASE.length > 0;

// Maps DINO_OPTIONS display names → asset folder id
export const DINO_ASSET_ID: Record<string, string> = {
  'Allosaurus':        'allosaurus',
  'Austroraptor':      'austroraptor',
  'Baryonyx':         'baryonyx',
  'Beipiaosaurus':    'beipiaosaurus',
  'Carnotaurus':      'carnotaurus',
  'Ceratosaurus':     'ceratosaurus',
  'Compsognathus':    'compsognathus',
  'Deinosuchus':      'deinosuchus',
  'Diabloceratops':   'diabloceratops',
  'Dilophosaurus':    'dilophosaurus',
  'Dryosaurus':       'dryosaurus',
  'Gallimimus':       'gallimimus',
  'Herrerasaurus':    'herrerasaurus',
  'Hypsilophodon':    'hypsilophodon',
  'Maiasaura':        'maiasaura',
  'Omniraptor':       'omniraptor',
  'Pachycephalosaurus': 'pachycephalosaurus',
  'Pteranodon':       'pteranodon',
  'Stegosaurus':      'stegosaurus',
  'Tenontosaurus':    'tenontosaurus',
  'Triceratops':      'triceratops',
  'Troodon':          'troodon',
  'Tyrannosaurus Rex': 'tyrannosaurus',
};

export type PatternLifeStage = 'hatchling' | 'juvenile' | 'adult';
export type PatternVariant = 1 | 2 | 3;

export interface PatternAssetSelection {
  lifeStage: PatternLifeStage;
  variant: PatternVariant;
}

function assetUrl(speciesId: string, fileName: string): string | null {
  if (!BASE) return null;
  return `${BASE}/${speciesId}/${fileName}`;
}

function firstAvailableFile(speciesId: string, candidates: string[]): string | null {
  for (const file of candidates) {
    if (hasSpeciesFile(speciesId, file)) return assetUrl(speciesId, file);
  }
  return null;
}

/** Map game SkinVariation + PatternIndex to the correct pattern texture file. */
export function resolvePatternAsset(skinVariation: number, patternIndex: number): PatternAssetSelection {
  const pat = Math.round(patternIndex);
  const variation = Math.round(skinVariation);

  // PatternIndex 8 (or -8 glitch) = sparkle layout — adult pattern 3
  if (Math.abs(pat) === 8) return { lifeStage: 'adult', variant: 3 };

  // Glitch negative variation: treat magnitude in 0–10 band (not abs to 999)
  const variationBand = variation < 0
    ? Math.min(10, Math.max(0, Math.abs(variation) % 11))
    : Math.min(10, Math.max(0, variation));

  let lifeStage: PatternLifeStage = 'adult';
  if (variationBand <= 2) lifeStage = 'hatchling';
  else if (variationBand <= 5) lifeStage = 'juvenile';

  const patNorm = pat < 0 ? Math.abs(pat) % 6 : Math.min(5, Math.max(0, pat));

  let variant: PatternVariant;
  if (patNorm === 3) variant = 3;
  else if (patNorm === 2 || patNorm === 5) variant = 2;
  else if (patNorm === 1 || patNorm === 4) variant = 2;
  else variant = 1;

  return { lifeStage, variant };
}

function resolvePatternFileName(
  speciesId: string,
  lifeStage: PatternLifeStage,
  variant: PatternVariant,
): string | null {
  if (lifeStage === 'hatchling') {
    return firstAvailableFile(speciesId, [
      'pattern-hatchling.png',
      'pattern-juvenile.png',
      'pattern-adult-1.png',
    ]);
  }
  if (lifeStage === 'juvenile') {
    return firstAvailableFile(speciesId, [
      'pattern-juvenile.png',
      'pattern-adult-1.png',
    ]);
  }
  return firstAvailableFile(speciesId, [
    `pattern-adult-${variant}.png`,
    'pattern-adult-2.png',
    'pattern-adult-1.png',
  ]);
}

export function getMeshUrl(dinoName: string): string | null {
  const id = DINO_ASSET_ID[dinoName];
  if (!id || !hasSpeciesFile(id, 'mesh.glb')) return null;
  return assetUrl(id, 'mesh.glb');
}

export function getPatternUrl(dinoName: string, skinVariation: number, patternIndex: number): string | null {
  const id = DINO_ASSET_ID[dinoName];
  if (!id) return null;
  const { lifeStage, variant } = resolvePatternAsset(skinVariation, patternIndex);
  return resolvePatternFileName(id, lifeStage, variant);
}

export function getDetailMaskUrl(dinoName: string): string | null {
  const id = DINO_ASSET_ID[dinoName];
  if (!id || !hasSpeciesFile(id, 'detail-mask.png')) return null;
  return assetUrl(id, 'detail-mask.png');
}

export function getRacUrl(dinoName: string): string | null {
  const id = DINO_ASSET_ID[dinoName];
  if (!id || !hasSpeciesFile(id, 'rac.png')) return null;
  return assetUrl(id, 'rac.png');
}

export function getNormalUrl(dinoName: string): string | null {
  const id = DINO_ASSET_ID[dinoName];
  if (!id || !hasSpeciesFile(id, 'normal.png')) return null;
  return assetUrl(id, 'normal.png');
}

/** All texture URLs needed for a 3D preview of the given skin (deduped). */
export function getTextureUrlsForSkin(
  dinoName: string,
  skinVariation: number,
  patternIndex: number
): string[] {
  const urls = [
    getPatternUrl(dinoName, skinVariation, patternIndex),
    getRacUrl(dinoName),
    getDetailMaskUrl(dinoName),
    getNormalUrl(dinoName),
  ].filter((u): u is string => u != null);
  return [...new Set(urls)];
}
