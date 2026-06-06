import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  generateSkinWithBias,
  determineRarity,
  DINO_OPTIONS,
  SkinMode,
  IsleSkin,
  GlitchChannels,
  AlbinoTint,
  DEFAULT_ALBINO_TINT,
  COLOR_CHANNELS,
  ALL_GLITCH,
  GenerationBias,
  DEFAULT_BIAS,
  isGlitchColor,
} from '../skinGenerator';
import { mergeWithCommunityBias, type CommunityInsights } from '../communityLearning';
import type { AestheticTarget } from '../aestheticTypes';
import type { ManualColors, LockedChannels, SkinMetaOverride, ColorMode } from '../skinEditorTypes';
import { parseLockedFromUrl, snapshotColors } from '../skinEditorTypes';
import { randomSeed, type UrlParams } from '../urlState';
import { useAestheticHints, useAestheticModeGuard } from './useAestheticHints';
import { skinToJSON } from './skinFormat';

export interface UseSkinStateOptions {
  initialParams: UrlParams | null;
  communityInsights: CommunityInsights | null;
  communityStyleEnabled: boolean;
}

export function useSkinState({ initialParams, communityInsights, communityStyleEnabled }: UseSkinStateOptions) {
  const [seed, setSeed] = useState<number>(initialParams?.seed ?? randomSeed());
  const [mode, setMode] = useState<SkinMode>(initialParams?.mode ?? 'normal');
  const [dinoIndex, setDinoIndex] = useState<number>(initialParams?.dino ?? 0);
  const [isFemale, setIsFemale] = useState<boolean>(initialParams?.female ?? false);
  const [glitchChannels, setGlitchChannels] = useState<GlitchChannels>(
    initialParams?.glitchChannels ?? ALL_GLITCH,
  );
  const [albinoTint, setAlbinoTint] = useState<AlbinoTint>(initialParams?.tint ?? DEFAULT_ALBINO_TINT);
  const [bias, setBias] = useState<GenerationBias>(initialParams?.bias ?? DEFAULT_BIAS);
  const [lockedChannels, setLockedChannels] = useState<LockedChannels>(() =>
    parseLockedFromUrl(initialParams?.lockedChannels),
  );
  const [colorMode, setColorMode] = useState<ColorMode>('generated');
  const [manualColors, setManualColors] = useState<ManualColors | null>(null);
  const [skinMetaOverride, setSkinMetaOverride] = useState<SkinMetaOverride | null>(null);
  const [aestheticTarget, setAestheticTarget] = useState<AestheticTarget | null>(
    initialParams?.aesthetic !== undefined ? initialParams.aesthetic : null,
  );

  const clearAestheticTarget = useCallback(() => setAestheticTarget(null), []);
  const { hints: aestheticHints, ready: aestheticHintsReady } = useAestheticHints(aestheticTarget, mode);
  useAestheticModeGuard(aestheticTarget, mode, clearAestheticTarget);

  const effectiveGlitchChannels = mode === 'glitch' ? glitchChannels : ALL_GLITCH;
  const effectiveAlbinoTint = mode === 'albino' ? albinoTint : DEFAULT_ALBINO_TINT;

  const effectiveBias = useMemo(() => {
    if (!communityStyleEnabled || !communityInsights) return bias;
    return mergeWithCommunityBias(bias, communityInsights.suggestedBias);
  }, [bias, communityStyleEnabled, communityInsights]);

  const stableGeneratedRef = useRef<IsleSkin | null>(null);

  const generatedSkin = useMemo(() => {
    if (aestheticTarget && !aestheticHintsReady) {
      return stableGeneratedRef.current ?? generateSkinWithBias(
        seed, mode, dinoIndex, isFemale, effectiveGlitchChannels, effectiveAlbinoTint, effectiveBias, null,
      );
    }
    const next = generateSkinWithBias(
      seed, mode, dinoIndex, isFemale, effectiveGlitchChannels, effectiveAlbinoTint, effectiveBias, aestheticHints,
    );
    stableGeneratedRef.current = next;
    return next;
  }, [
    seed, mode, dinoIndex, isFemale, effectiveGlitchChannels, effectiveAlbinoTint, effectiveBias,
    aestheticHints, aestheticTarget, aestheticHintsReady,
  ]);

  useEffect(() => {
    const needsSnapshot = colorMode === 'manual' || Object.values(lockedChannels).some(Boolean);
    if (manualColors === null && needsSnapshot) {
      setManualColors(snapshotColors(generatedSkin));
    }
  }, [generatedSkin, manualColors, colorMode, lockedChannels]);

  const skin: IsleSkin = useMemo(() => {
    const base = (colorMode === 'manual' && manualColors)
      ? { ...generatedSkin, ...manualColors }
      : generatedSkin;
    if (skinMetaOverride) {
      return {
        ...base,
        SkinVariation: skinMetaOverride.SkinVariation,
        PatternIndex: skinMetaOverride.PatternIndex,
        bIsFemale: skinMetaOverride.bIsFemale,
      };
    }
    return base;
  }, [colorMode, generatedSkin, manualColors, skinMetaOverride]);

  const rarity = useMemo(() => determineRarity(skin, mode), [skin, mode]);
  const isGlitch = mode === 'glitch' || COLOR_CHANNELS.some(k => isGlitchColor(skin[k]));
  const jsonStr = useMemo(() => skinToJSON(skin), [skin]);

  return {
    seed, setSeed,
    mode, setMode,
    dinoIndex, setDinoIndex,
    isFemale, setIsFemale,
    glitchChannels, setGlitchChannels,
    albinoTint, setAlbinoTint,
    bias, setBias,
    lockedChannels, setLockedChannels,
    colorMode, setColorMode,
    manualColors, setManualColors,
    skinMetaOverride, setSkinMetaOverride,
    aestheticTarget, setAestheticTarget,
    effectiveGlitchChannels,
    effectiveAlbinoTint,
    effectiveBias,
    aestheticHints,
    aestheticHintsReady,
    generatedSkin,
    skin,
    rarity,
    isGlitch,
    jsonStr,
    dinoName: DINO_OPTIONS[dinoIndex],
  };
}
