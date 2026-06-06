import { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import {
  Copy, Shuffle, Link, Skull, Pencil, Dices,
  Download, QrCode, Lock, Unlock, History, X, Upload,
  Save, Globe, ArrowLeftRight, Keyboard, ChevronDown, Undo2, Redo2,
  ExternalLink, Flame, Dna, Sun, Moon, Camera, Coffee, Loader2,
} from 'lucide-react';
import {
  generateSkinWithBias,
  determineRarity,
  DINO_OPTIONS,
  SkinMode,
  IsleSkin,
  ColorRGBA,
  GlitchChannels,
  AlbinoTint,
  DEFAULT_ALBINO_TINT,
  COLOR_CHANNELS,
  ColorChannelKey,
  ALL_GLITCH,
  NONE_GLITCH,
  DEFAULT_BIAS,
  AestheticColorHints,
  HueVariant,
  HueRemapProfile,
  detectHueRemapProfile,
  getHueRemapProfile,
  isGlitchColor,
  CHANNEL_LABELS,
} from './skinGenerator';
import { DinoPreview, ColorSwatch, MiniDinoPreview, PreviewBackground } from './DinoPreview';
import { exportDinoToPNG } from './dinoExport';
import { ChannelEditor, type ChannelEditorChangeMeta } from './ColorEditor';
import type { SkinPreset } from './presets';
const SaveModal = lazy(() => import('./SaveModal').then(m => ({ default: m.SaveModal })));
const Gallery = lazy(() => import('./Gallery').then(m => ({ default: m.Gallery })));
const ComparePanel = lazy(() => import('./ComparePanel').then(m => ({ default: m.ComparePanel })));
const BreedPanel = lazy(() => import('./BreedPanel').then(m => ({ default: m.BreedPanel })));
const DinoSelector = lazy(() => import('./DinoSelector').then(m => ({ default: m.DinoSelector })));
const PhotoUploadModal = lazy(() => import('./PhotoUploadModal').then(m => ({ default: m.PhotoUploadModal })));
const PhotoGallery = lazy(() => import('./PhotoGallery').then(m => ({ default: m.PhotoGallery })));
import { BiasPanel } from './BiasPanel';
import { ToastStack } from './ToastStack';
import { useToast } from './useToast';
import { SavedSkin, fetchSkinById, isSupabaseConfigured, SupabaseError } from './supabase';
import { track } from './analytics';
import { HueRemapPanel } from './HueRemapPanel';
import { SeedRollActions } from './SeedRollActions';
import { SkinImportSection } from './SkinImportSection';
import { ShareQrCode } from './ShareQrCode';
import type { AestheticTarget } from './aestheticTypes';
import { getAestheticTargetForPresetName } from './aestheticTargetMap';
import { matchAestheticTemplate } from './aestheticPresets';
import { jitterSkinColors, type ColorJitterStrength } from './skinJitter';
import { CommunityPanel } from './CommunityPanel';
import { fetchCommunityInsights, CommunityInsights } from './communityLearning';
import { recordPersonalAction } from './personalLearning';
import { readUrlParams, randomSeed } from './urlState';
import { parseSkinCode, parseHexPalette, skinToHexPalette } from './skinImport';
import type { ManualColors } from './skinEditorTypes';
import { NO_LOCKS, parseLockedFromUrl, snapshotColors, tintToHex } from './skinEditorTypes';
import { loadPersonalPresets, savePersonalPresets, type PersonalPreset } from './personalPresets';
import { useShareUrl, useHistoryUrlSync, usePopstateUrlSync, useShareLinkLoader } from './app/useUrlSync';
import { useSkinState } from './app/useSkinState';
import { useBatchGenerator } from './app/useBatchGenerator';
import { PresetSidebar } from './app/PresetSidebar';
import { EditorColumn } from './app/EditorColumn';
import { editorModeIcon } from './app/editorModeIcon';
import { PreviewColumn } from './app/PreviewColumn';
import { BatchCard, BatchCardSkeleton } from './app/BatchCard';
import { LazyRenderPredictor } from './app/lazyRenderPredictor';
import { copyToClipboard, downloadJSON, downloadFile, timeAgo } from './app/skinFormat';

// ── types ─────────────────────────────────────────────────────────────────────

type SidePanel = 'none' | 'history' | 'qr';
type MobileTab = 'preview' | 'editor' | 'code';

function hexToTint(hex: string): AlbinoTint {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { R: Math.round((r / 255) * 9999), G: Math.round((g / 255) * 9999), B: Math.round((b / 255) * 9999) };
}

const ALBINO_PRESETS: { label: string; tint: AlbinoTint }[] = [
  { label: 'White',  tint: { R: 9999, G: 9999, B: 9999 } },
  { label: 'Red',    tint: { R: 9999, G: 0,    B: 0    } },
  { label: 'Blue',   tint: { R: 0,    G: 3000, B: 9999 } },
  { label: 'Green',  tint: { R: 0,    G: 9999, B: 1000 } },
  { label: 'Gold',   tint: { R: 9999, G: 7500, B: 0    } },
  { label: 'Purple', tint: { R: 6000, G: 0,    B: 9999 } },
  { label: 'Teal',   tint: { R: 0,    G: 9000, B: 7000 } },
  { label: 'Pink',   tint: { R: 9999, G: 2000, B: 6000 } },
];

interface HistoryEntry {
  seed: number;
  mode: SkinMode;
  dino: number;
  female: boolean;
  skin: IsleSkin;
  glitchChannels: GlitchChannels;
  albinoTint: AlbinoTint;
  ts: number;
}

// ── ShortcutsHelp ─────────────────────────────────────────────────────────────

function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  const shortcuts = [
    { key: 'Space', action: 'Roll new seed' },
    { key: 'Ctrl+Z', action: 'Undo last color change' },
    { key: 'Ctrl+Y', action: 'Redo' },
    { key: 'C', action: 'Copy skin code' },
    { key: 'M', action: 'Toggle manual / generated' },
    { key: 'G', action: 'Switch to Glitch mode' },
    { key: 'N', action: 'Switch to Normal mode' },
    { key: 'A', action: 'Switch to Albino mode' },
    { key: 'L', action: 'Toggle labels' },
    { key: '?', action: 'Show this help' },
  ];
  return (
    <div className="fixed inset-0 z-50 bg-surface-overlay/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface-card border border-border-base rounded-2xl w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-text-primary">Keyboard Shortcuts</h3>
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-2.5">
          {shortcuts.map(({ key, action }) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <kbd className="bg-surface-inset border border-border-base rounded-md px-2 py-0.5 text-xs font-mono text-text-primary min-w-[3.5rem] text-center shrink-0">{key}</kbd>
              <span className="text-xs text-text-secondary text-right">{action}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

function App() {
  const params = useMemo(() => readUrlParams(), []);
  const [communityStyleEnabled, setCommunityStyleEnabled] = useState(() => {
    try { return localStorage.getItem('isle-community-style') === '1'; } catch { return false; }
  });
  const [communityInsights, setCommunityInsights] = useState<CommunityInsights | null>(null);
  const [communityInsightsLoading, setCommunityInsightsLoading] = useState(false);
  const [communityInsightsError, setCommunityInsightsError] = useState<string | null>(null);

  const {
    seed, setSeed, mode, setMode, dinoIndex, setDinoIndex, isFemale, setIsFemale,
    glitchChannels, setGlitchChannels, albinoTint, setAlbinoTint, bias, setBias,
    lockedChannels, setLockedChannels, colorMode, setColorMode, manualColors, setManualColors,
    setSkinMetaOverride, aestheticTarget, setAestheticTarget,
    effectiveGlitchChannels, effectiveAlbinoTint, effectiveBias, aestheticHints, aestheticHintsReady,
    generatedSkin, skin, rarity, isGlitch, jsonStr, dinoName,
  } = useSkinState({ initialParams: params, communityInsights, communityStyleEnabled });

  const { batchSkins, batchLoading, generateBatchSkins, clearBatchSkins } = useBatchGenerator();

  const [savedSkinId, setSavedSkinId] = useState<string | null>(params?.savedId ?? null);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(false);
  const [sidePanel, setSidePanel] = useState<SidePanel>('none');
  const [batchCount, setBatchCount] = useState(6);
  const [batchSeeds, setBatchSeeds] = useState<number[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [showHexImport, setShowHexImport] = useState(false);
  const [hexImportText, setHexImportText] = useState('');
  const [hexImportError, setHexImportError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showDinoSelector, setShowDinoSelector] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('preview');
  const [compareActive, setCompareActive] = useState(false);
  const [compareSkinA, setCompareSkinA] = useState<IsleSkin | null>(null);
  const [compareLabelA, setCompareLabelA] = useState('');
  const [showComparePanel, setShowComparePanel] = useState(false);
  const [showBreedPanel, setShowBreedPanel] = useState(false);
  const [showPresetsDropdown, setShowPresetsDropdown] = useState(false);
  const [showPhotoGallery, setShowPhotoGallery] = useState(false);
  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [lastSavedSkinId, setLastSavedSkinId] = useState<string | null>(null);
  const [lastSavedSkinName, setLastSavedSkinName] = useState<string | null>(null);
  const [activeHueVariant, setActiveHueVariant] = useState<HueVariant | null>(null);
  const [hueRemapBase, setHueRemapBase] = useState<IsleSkin | null>(null);
  const [hueRemapProfile, setHueRemapProfile] = useState<HueRemapProfile | null>(null);
  const skipManualClearRef = useRef(false);
  const shareLinkLoadedRef = useRef<string | null>(null);
  const loadGenerationRef = useRef(0);
  const aestheticApplyIdRef = useRef(0);
  const [shareLinkLoading, setShareLinkLoading] = useState(() => !!params?.savedId);

  // Personal presets
  const [personalPresets, setPersonalPresets] = useState<PersonalPreset[]>(loadPersonalPresets);
  const [showSavePersonalPreset, setShowSavePersonalPreset] = useState(false);
  const [personalPresetName, setPersonalPresetName] = useState('');

  // Preset search + filters
  const [presetSearch, setPresetSearch] = useState('');
  const [presetTagFilter, setPresetTagFilter] = useState<string>('ALL');
  const [presetEnvFilter, setPresetEnvFilter] = useState<string>('ALL');

  // Preview background
  const [previewBackground, setPreviewBackground] = useState<PreviewBackground>('dark');

  // Undo/redo stacks for manual color edits
  const [undoStack, setUndoStack] = useState<ManualColors[]>([]);
  const [redoStack, setRedoStack] = useState<ManualColors[]>([]);

  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('isle-theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    localStorage.setItem('isle-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const { toasts, toast, dismiss } = useToast();

  const dinoIndexForSpecies = useCallback((species?: string): number | null => {
    if (!species) return null;
    const idx = DINO_OPTIONS.indexOf(species as (typeof DINO_OPTIONS)[number]);
    return idx >= 0 ? idx : null;
  }, []);

  const applyLoadedSkin = useCallback((saved: SavedSkin, sourceLabel?: string) => {
    skipManualClearRef.current = true;
    setAestheticTarget(null);
    const savedSkin = saved.skin_json as IsleSkin;
    const colors = Object.fromEntries(
      COLOR_CHANNELS.map(k => [k, { ...savedSkin[k] }])
    ) as ManualColors;
    setSeed(saved.seed);
    setMode(saved.mode);
    setDinoIndex(Math.max(0, Math.min(DINO_OPTIONS.length - 1, saved.dino_index)));
    setIsFemale(saved.is_female);
    setGlitchChannels(saved.glitch_channels ?? ALL_GLITCH);
    setManualColors(colors);
    setColorMode('manual');
    setActivePreset(saved.name);
    setSavedSkinId(saved.id);
    setSkinMetaOverride({
      SkinVariation: savedSkin.SkinVariation,
      PatternIndex: savedSkin.PatternIndex,
      bIsFemale: savedSkin.bIsFemale,
    });
    setUndoStack([]);
    setRedoStack([]);
    toast(`Loaded "${saved.name}"${sourceLabel ? ` ${sourceLabel}` : ''}`, 'success');
    recordPersonalAction({ action: 'gallery_load', dinoIndex: saved.dino_index, mode: saved.mode as SkinMode });
  }, [toast, setSeed, setMode, setDinoIndex, setIsFemale, setGlitchChannels, setManualColors, setColorMode, setSkinMetaOverride, setAestheticTarget]);

  const loadSavedSkin = useCallback(async (savedId: string) => {
    const generation = ++loadGenerationRef.current;
    setShareLinkLoading(true);
    try {
      const saved = await fetchSkinById(savedId);
      if (generation !== loadGenerationRef.current) return;
      if (!saved) {
        setSavedSkinId(null);
        shareLinkLoadedRef.current = null;
        toast('Could not load shared skin', 'error');
        return;
      }
      applyLoadedSkin(saved, 'from link');
    } catch (err) {
      if (generation !== loadGenerationRef.current) return;
      setSavedSkinId(null);
      shareLinkLoadedRef.current = null;
      toast(err instanceof SupabaseError ? err.message : 'Failed to load skin', 'error');
    } finally {
      if (generation === loadGenerationRef.current) {
        setShareLinkLoading(false);
      }
    }
  }, [toast, applyLoadedSkin]);

  const applySkinCapture = useCallback((capture: IsleSkin) => {
    skipManualClearRef.current = true;
    const colors = Object.fromEntries(COLOR_CHANNELS.map(k => [k, { ...capture[k] }])) as ManualColors;
    setManualColors(colors);
    setColorMode('manual');
    setActivePreset(null);
    setSavedSkinId(null);
    setActiveHueVariant(null);
    setHueRemapBase({ ...capture });
    setHueRemapProfile(detectHueRemapProfile(capture));
    setSkinMetaOverride({
      SkinVariation: capture.SkinVariation,
      PatternIndex: capture.PatternIndex,
      bIsFemale: capture.bIsFemale,
    });
    setIsFemale(capture.bIsFemale);
    setLockedChannels(NO_LOCKS);
    setUndoStack([]);
    setRedoStack([]);
    setAestheticTarget(matchAestheticTemplate(capture));
    const hasGlitch = COLOR_CHANNELS.some(k => isGlitchColor(capture[k]));
    if (hasGlitch) {
      if (mode !== 'glitch') setMode('glitch');
      setGlitchChannels(ALL_GLITCH);
    } else if (mode === 'glitch') {
      setMode('normal');
    }
  }, [mode, setManualColors, setColorMode, setSkinMetaOverride, setIsFemale, setGlitchChannels, setMode, setAestheticTarget, setLockedChannels]);

  const applyUrlParams = useCallback((p: NonNullable<ReturnType<typeof readUrlParams>>) => {
    if (p.savedId) skipManualClearRef.current = true;
    setSeed(p.seed);
    setMode(p.mode);
    setDinoIndex(p.dino);
    setIsFemale(p.female);
    setGlitchChannels(p.glitchChannels ?? ALL_GLITCH);
    setLockedChannels(parseLockedFromUrl(p.lockedChannels));
    setBias(p.bias ?? DEFAULT_BIAS);
    setAlbinoTint(p.tint ?? DEFAULT_ALBINO_TINT);
    if (p.savedId) {
      setAestheticTarget(p.aesthetic !== undefined ? p.aesthetic : null);
      setSavedSkinId(p.savedId);
      shareLinkLoadedRef.current = p.savedId;
      setColorMode('generated');
      setManualColors(null);
      setActivePreset(null);
      setSkinMetaOverride(null);
      void loadSavedSkin(p.savedId);
    } else if (p.skinCapture) {
      applySkinCapture(p.skinCapture);
    } else {
      setAestheticTarget(p.aesthetic !== undefined ? p.aesthetic : null);
      setSavedSkinId(null);
      setColorMode('generated');
      setManualColors(null);
      setActivePreset(null);
      setSkinMetaOverride(null);
    }
  }, [loadSavedSkin, applySkinCapture, setSeed, setMode, setDinoIndex, setIsFemale, setGlitchChannels, setLockedChannels, setBias, setAestheticTarget, setAlbinoTint, setManualColors, setColorMode, setSkinMetaOverride]);

  const resetAppFromUrl = useCallback(() => {
    skipManualClearRef.current = true;
    loadGenerationRef.current++;
    setSeed(randomSeed());
    setMode('normal');
    setDinoIndex(0);
    setIsFemale(false);
    setGlitchChannels(ALL_GLITCH);
    setLockedChannels(NO_LOCKS);
    setBias(DEFAULT_BIAS);
    setAestheticTarget(null);
    setAlbinoTint(DEFAULT_ALBINO_TINT);
    setSavedSkinId(null);
    setColorMode('generated');
    setManualColors(null);
    setActivePreset(null);
    setSkinMetaOverride(null);
    setActiveHueVariant(null);
    setHueRemapBase(null);
    setHueRemapProfile(null);
    shareLinkLoadedRef.current = null;
    setShareLinkLoading(false);
  }, [setSeed, setMode, setDinoIndex, setIsFemale, setGlitchChannels, setLockedChannels, setBias, setAestheticTarget, setAlbinoTint, setManualColors, setColorMode, setSkinMetaOverride]);

  // ── analytics: page view on mount ─────────────────────────────────────────────
  useEffect(() => {
    track({ event: 'page_view', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode, seed });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── community insights for learning (single fetch shared with CommunityPanel) ─
  const refreshCommunityInsights = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setCommunityInsights(null);
      setCommunityInsightsError(null);
      return;
    }
    setCommunityInsightsLoading(true);
    setCommunityInsightsError(null);
    try {
      const data = await fetchCommunityInsights(40);
      setCommunityInsights(data);
    } catch {
      setCommunityInsightsError('Could not load community data');
      setCommunityInsights(null);
    } finally {
      setCommunityInsightsLoading(false);
    }
  }, []);

  useEffect(() => { void refreshCommunityInsights(); }, [refreshCommunityInsights]);

  const handleCommunityStyleChange = useCallback((enabled: boolean) => {
    setCommunityStyleEnabled(enabled);
    try { localStorage.setItem('isle-community-style', enabled ? '1' : '0'); } catch { /* private mode */ }
  }, []);

  const handleApplySuggestion = useCallback((s: { dinoIndex?: number; mode?: SkinMode }) => {
    if (s.dinoIndex !== undefined) setDinoIndex(s.dinoIndex);
    if (s.mode) setMode(s.mode);
  }, [setDinoIndex, setMode]);

  // Clear manual edits when seed/mode changes (with notification)
  const prevSeedRef = useRef(seed);
  const prevModeRef = useRef(mode);
  useEffect(() => {
    const seedChanged = prevSeedRef.current !== seed;
    const modeChanged = prevModeRef.current !== mode;
    prevSeedRef.current = seed;
    prevModeRef.current = mode;
    if (skipManualClearRef.current) {
      skipManualClearRef.current = false;
      return;
    }
    if ((seedChanged || modeChanged) && colorMode === 'manual') {
      setColorMode('generated');
      setManualColors(null);
      setSkinMetaOverride(null);
      setActivePreset(null);
      setSavedSkinId(null);
      setUndoStack([]);
      setRedoStack([]);
      toast('Manual edits cleared — switched to generated', 'info', 3500);
    }
  }, [seed, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const mountedRef = useRef(false);
  useEffect(() => {
    if (!mountedRef.current) { mountedRef.current = true; return; }
    track({ event: 'mode_change', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode, seed });
    recordPersonalAction({ action: 'mode_change', dinoIndex, mode, bias });
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevDinoRef = useRef(dinoIndex);
  useEffect(() => {
    if (prevDinoRef.current === dinoIndex) return;
    prevDinoRef.current = dinoIndex;
    track({ event: 'dino_change', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode, seed });
    recordPersonalAction({ action: 'dino_change', dinoIndex, mode, bias });
  }, [dinoIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  const hueRemapSource = useMemo(() => hueRemapBase ?? skin, [hueRemapBase, skin]);
  const hueRemapProfileResolved = useMemo(
    () => hueRemapProfile ?? detectHueRemapProfile(hueRemapSource),
    [hueRemapProfile, hueRemapSource],
  );

  const switchToManual = useCallback(() => {
    setManualColors(snapshotColors(skin));
    setColorMode('manual');
  }, [skin, setManualColors, setColorMode]);

  const switchToGenerated = useCallback(() => {
    setColorMode('generated');
    setManualColors(null);
    setActivePreset(null);
    setActiveHueVariant(null);
    setHueRemapBase(null);
    setHueRemapProfile(null);
    setUndoStack([]);
    setRedoStack([]);
  }, [setColorMode, setManualColors]);

  const shareLinkNeedsSave = colorMode === 'manual' && !savedSkinId;

  const handlePreviewExport = useCallback((container: HTMLElement) => {
    exportDinoToPNG(container, seed, DINO_OPTIONS[dinoIndex], rarity.name, rarity.color, previewBackground, msg => toast(msg, 'error'));
    track({ event: 'skin_export_png', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode, seed });
  }, [seed, dinoIndex, rarity.name, rarity.color, previewBackground, toast, mode]);

  const handleMobilePreviewExport = useCallback((container: HTMLElement) => {
    exportDinoToPNG(container, seed, DINO_OPTIONS[dinoIndex], rarity.name, rarity.color, previewBackground, msg => toast(msg, 'error'));
  }, [seed, dinoIndex, rarity.name, rarity.color, previewBackground, toast]);

  // ── seed history ────────────────────────────────────────────────────────────
  const prevHistorySeedRef = useRef<number | null>(null);
  const skinRef = useRef(skin);
  useEffect(() => { skinRef.current = skin; }, [skin]);

  // ── color editing ───────────────────────────────────────────────────────────
  const cloneColors = (mc: ManualColors): ManualColors =>
    Object.fromEntries(COLOR_CHANNELS.map(k => [k, { ...mc[k] }])) as ManualColors;

  const pushUndo = useCallback((current: ManualColors) => {
    setUndoStack(prev => [...prev.slice(-30), cloneColors(current)]);
    setRedoStack([]);
  }, []);

  const applyHueVariant = useCallback((remapped: IsleSkin, variant: HueVariant) => {
    if (manualColors) pushUndo(manualColors);
    if (!hueRemapBase) setHueRemapBase({ ...skin });
    if (!hueRemapProfile) setHueRemapProfile(detectHueRemapProfile(hueRemapBase ?? skin));
    const colors = Object.fromEntries(
      COLOR_CHANNELS.map(k => [k, { ...remapped[k] }])
    ) as ManualColors;
    setManualColors(colors);
    setColorMode('manual');
    setActiveHueVariant(variant);
    toast(`${variant.name} variant applied`, 'success');
  }, [manualColors, pushUndo, hueRemapBase, hueRemapProfile, skin, toast, setManualColors, setColorMode]);

  const manualColorsRef = useRef(manualColors);
  manualColorsRef.current = manualColors;
  const generatedSkinRef = useRef(generatedSkin);
  generatedSkinRef.current = generatedSkin;

  const updateManualChannel = useCallback((key: ColorChannelKey, color: ColorRGBA, meta?: ChannelEditorChangeMeta) => {
    const current = manualColorsRef.current ?? snapshotColors(generatedSkinRef.current);
    if (!meta?.skipUndo) pushUndo(current);
    if (mode === 'albino') {
      const synced = Object.fromEntries(
        COLOR_CHANNELS.map(k => [k, { ...color }])
      ) as ManualColors;
      setAlbinoTint({ R: color.R, G: color.G, B: color.B });
      setManualColors(synced);
    } else {
      setManualColors(prev => ({ ...(prev ?? snapshotColors(generatedSkinRef.current)), [key]: color }));
    }
    setActivePreset(null);
  }, [pushUndo, mode, setAlbinoTint, setManualColors]);

  const resetManualChannel = useCallback((key: ColorChannelKey) => {
    setManualColors(prev => {
      if (!prev) return prev;
      pushUndo(prev);
      return { ...prev, [key]: { ...generatedSkinRef.current[key] } };
    });
    setActivePreset(null);
  }, [pushUndo, setManualColors]);

  const undo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack(s => s.slice(0, -1));
    setRedoStack(s => [...s, cloneColors(manualColors ?? snapshotColors(generatedSkin))]);
    setManualColors(cloneColors(prev));
    setColorMode('manual');
  }, [undoStack, manualColors, generatedSkin, setManualColors, setColorMode]);

  const redo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(s => s.slice(0, -1));
    setUndoStack(s => [...s, cloneColors(manualColors ?? snapshotColors(generatedSkin))]);
    setManualColors(cloneColors(next));
    setColorMode('manual');
  }, [redoStack, manualColors, generatedSkin, setManualColors, setColorMode]);

  const resetManual = useCallback(() => {
    setManualColors(prev => { if (prev) pushUndo(prev); return null; });
    setActivePreset(null);
    setSkinMetaOverride(null);
    setUndoStack([]);
    setRedoStack([]);
  }, [pushUndo, setManualColors, setSkinMetaOverride]);

  const applyPresetSkin = useCallback((preset: SkinPreset, options?: { aestheticTarget?: AestheticTarget | null }) => {
    skipManualClearRef.current = true;
    if (manualColors) pushUndo(manualColors);
    const colors = Object.fromEntries(COLOR_CHANNELS.map(k => [k, { ...preset.skin[k] }])) as ManualColors;
    setManualColors(colors);
    setColorMode('manual');
    setActivePreset(preset.name);
    setActiveHueVariant(null);
    setHueRemapBase({ ...preset.skin });
    setHueRemapProfile(
      preset.hueRemapProfile
        ? getHueRemapProfile(preset.hueRemapProfile)
        : detectHueRemapProfile(preset.skin),
    );
    setSkinMetaOverride({
      SkinVariation: preset.skin.SkinVariation,
      PatternIndex: preset.skin.PatternIndex,
      bIsFemale: preset.skin.bIsFemale,
    });
    setIsFemale(preset.skin.bIsFemale);
    setSavedSkinId(null);
    setLockedChannels(NO_LOCKS);
    setUndoStack([]);
    setRedoStack([]);
    const hasGlitch = COLOR_CHANNELS.some(k => isGlitchColor(preset.skin[k]));
    const resolvedMode = hasGlitch ? 'glitch' : mode === 'glitch' ? 'normal' : mode;
    if (hasGlitch && mode !== 'glitch') setMode('glitch');
    else if (!hasGlitch && mode === 'glitch') setMode('normal');
    if (hasGlitch) setGlitchChannels(ALL_GLITCH);
    const linkedTarget = options?.aestheticTarget ?? getAestheticTargetForPresetName(preset.name);
    if (linkedTarget) setAestheticTarget(linkedTarget);
    else setAestheticTarget(null);
    const speciesIdx = dinoIndexForSpecies(preset.species);
    if (speciesIdx !== null && speciesIdx !== dinoIndex) {
      setDinoIndex(speciesIdx);
      toast(`Switched to ${preset.species} for ${preset.name}`, 'info', 3000);
    }
    return resolvedMode;
  }, [manualColors, pushUndo, mode, dinoIndex, setManualColors, setColorMode, setSkinMetaOverride, setIsFemale, setGlitchChannels, setLockedChannels, setMode, setAestheticTarget, setDinoIndex, dinoIndexForSpecies, toast]);

  const applyPreset = (preset: SkinPreset) => {
    const resolvedMode = applyPresetSkin(preset);
    track({ event: 'preset_apply', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode: resolvedMode, presetName: preset.name });
    recordPersonalAction({ action: 'preset_apply', dinoIndex, mode: resolvedMode, presetName: preset.name, bias });
  };

  const applyPersonalPreset = (preset: PersonalPreset) => {
    skipManualClearRef.current = true;
    setAestheticTarget(null);
    if (manualColors) pushUndo(manualColors);
    const colors = Object.fromEntries(COLOR_CHANNELS.map(k => [k, { ...preset.skin[k] }])) as ManualColors;
    setManualColors(colors);
    setColorMode('manual');
    setActivePreset(preset.name);
    setActiveHueVariant(null);
    setHueRemapBase({ ...preset.skin });
    setHueRemapProfile(detectHueRemapProfile(preset.skin));
    setSkinMetaOverride({
      SkinVariation: preset.skin.SkinVariation,
      PatternIndex: preset.skin.PatternIndex,
      bIsFemale: preset.skin.bIsFemale,
    });
    setIsFemale(preset.skin.bIsFemale);
    setSavedSkinId(null);
    setLockedChannels(NO_LOCKS);
    const hasGlitch = COLOR_CHANNELS.some(k => isGlitchColor(preset.skin[k]));
    if (hasGlitch && mode !== 'glitch') setMode('glitch');
    else if (!hasGlitch && mode === 'glitch') setMode('normal');
    if (hasGlitch) setGlitchChannels(ALL_GLITCH);
  };

  const savePersonalPreset = () => {
    const name = personalPresetName.trim();
    if (!name) return;
    const newPreset: PersonalPreset = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      description: `Seed ${seed} · ${DINO_OPTIONS[dinoIndex]}`,
      skin: { ...skin },
      createdAt: Date.now(),
    };
    const updated = [newPreset, ...personalPresets];
    setPersonalPresets(updated);
    if (!savePersonalPresets(updated)) {
      toast('Storage full — preset saved in memory only (will not persist)', 'warning', 5000);
    }
    setPersonalPresetName('');
    setShowSavePersonalPreset(false);
    toast(`"${name}" pinned!`, 'success');
  };

  const deletePersonalPreset = (id: string) => {
    const updated = personalPresets.filter(p => p.id !== id);
    setPersonalPresets(updated);
    if (!savePersonalPresets(updated)) {
      toast('Could not update storage', 'error');
    }
  };

  const exportPersonalPresets = () => {
    if (personalPresets.length === 0) return;
    downloadFile(JSON.stringify(personalPresets, null, 2), 'isle-pinned-presets.json');
    toast(`Exported ${personalPresets.length} preset${personalPresets.length !== 1 ? 's' : ''}`, 'success');
  };

  const importPersonalPresets = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result as string);
          const items: PersonalPreset[] = Array.isArray(parsed) ? parsed : [parsed];
          const valid = items.filter(
            p => p && typeof p.name === 'string' && p.skin && typeof p.skin.BodyColor === 'object'
          );
          if (valid.length === 0) {
            toast('No valid presets found in file', 'error');
            return;
          }
          const merged = [...valid, ...personalPresets.filter(p => !valid.some(v => v.id === p.id))];
          setPersonalPresets(merged);
          if (!savePersonalPresets(merged)) {
            toast('Storage full — imported presets in memory only', 'warning', 5000);
          }
          toast(`Imported ${valid.length} preset${valid.length !== 1 ? 's' : ''}`, 'success');
        } catch {
          toast('Invalid preset JSON file', 'error');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const saveBuiltInPresetAsPersonal = (preset: { name: string; description: string; skin: IsleSkin }) => {
    const newPreset: PersonalPreset = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: preset.name,
      description: preset.description,
      skin: { ...preset.skin },
      createdAt: Date.now(),
    };
    const updated = [newPreset, ...personalPresets];
    setPersonalPresets(updated);
    if (!savePersonalPresets(updated)) {
      toast('Storage full — preset saved in memory only', 'warning', 5000);
    }
    toast(`"${preset.name}" pinned!`, 'success');
  };

  // Keep a ref to current seed so rollSimilar never recreates on seed change
  const seedRef = useRef(seed);
  useEffect(() => { seedRef.current = seed; }, [seed]);

  const commitSeedReroll = useCallback((
    newSeed: number,
    opts: {
      pinLayout: boolean;
      colorJitter?: ColorJitterStrength;
      trackMeta: Record<string, unknown>;
      toastMessage: string;
    }
  ) => {
    const hasLocks = Object.values(lockedChannels).some(Boolean);
    const jitterStrength = opts.colorJitter ?? (opts.pinLayout ? 'wild' : undefined);
    const pinColorsOnly = opts.pinLayout && jitterStrength != null;

    const newGenerated = generateSkinWithBias(
      newSeed, mode, dinoIndex, isFemale, effectiveGlitchChannels, effectiveAlbinoTint, effectiveBias, aestheticHints
    );

    if (hasLocks) {
      const base = pinColorsOnly && !aestheticHints
        ? jitterSkinColors(snapshotColors(skin), newSeed, aestheticHints, jitterStrength)
        : snapshotColors(newGenerated);
      const merged = { ...base };
      COLOR_CHANNELS.forEach(k => {
        if (lockedChannels[k] && manualColors) merged[k] = manualColors[k];
        else if (lockedChannels[k]) merged[k] = skin[k];
      });
      setManualColors(merged);
      setColorMode('manual');
    } else if (pinColorsOnly && aestheticHints) {
      // Same as Void: new seed + guided regen, pattern locked via hints.patternSuggestion
      setManualColors(null);
      setColorMode('generated');
    } else if (pinColorsOnly) {
      setManualColors(jitterSkinColors(snapshotColors(skin), newSeed, aestheticHints, jitterStrength));
      setColorMode('manual');
    } else {
      setManualColors(null);
      setColorMode('generated');
    }

    if (opts.pinLayout) {
      if (aestheticHints) {
        setSkinMetaOverride(null);
      } else {
        setSkinMetaOverride({
          SkinVariation: skin.SkinVariation,
          PatternIndex: skin.PatternIndex,
          bIsFemale: skin.bIsFemale,
        });
      }
    } else {
      setSkinMetaOverride(null);
    }
    setActivePreset(null);
    setSavedSkinId(null);
    setUndoStack([]);
    setRedoStack([]);
    setActiveHueVariant(null);
    if (!(opts.pinLayout && aestheticTarget)) {
      setHueRemapBase(null);
      setHueRemapProfile(null);
    }
    skipManualClearRef.current = true;
    setSeed(newSeed);
    track({
      event: 'skin_reroll',
      dinoIndex,
      dinoName: DINO_OPTIONS[dinoIndex],
      mode,
      seed: newSeed,
      meta: opts.trackMeta,
    });
    recordPersonalAction({ action: 'reroll', dinoIndex, mode, bias: effectiveBias });
    if (opts.toastMessage) toast(opts.toastMessage, 'info', 2500);
  }, [
    skin, mode, dinoIndex, isFemale, effectiveGlitchChannels, effectiveAlbinoTint,
    effectiveBias, aestheticHints, aestheticTarget, lockedChannels, manualColors, toast,
    setManualColors, setColorMode, setSkinMetaOverride, setSeed,
  ]);

  const handleSeedChange = useCallback((newSeed: number) => {
    const clamped = Math.max(1, Math.min(2147483647, newSeed));
    if (clamped === seed) return;
    commitSeedReroll(clamped, {
      pinLayout: false,
      trackMeta: { manualInput: true },
      toastMessage: '',
    });
  }, [seed, commitSeedReroll]);

  // Nearby roll — ±100 seed; in glitch mode keeps current pattern/layout
  const rollSimilar = useCallback(() => {
    const delta = Math.floor(Math.random() * 200) - 100;
    const newSeed = Math.max(1, seedRef.current + delta);
    const pinLayout = mode === 'glitch';
    commitSeedReroll(newSeed, {
      pinLayout,
      colorJitter: pinLayout ? 'nearby' : undefined,
      trackMeta: { similar: true, pinLayout },
      toastMessage: pinLayout
        ? aestheticTarget
          ? `Nearby — seed ${newSeed}, same pattern, new colors`
          : `Nearby — seed ${newSeed}, same pattern, subtle color shift`
        : `Nearby — seed ${newSeed} (pattern may shift)`,
    });
  }, [mode, aestheticTarget, commitSeedReroll]);

  // ── share URL ───────────────────────────────────────────────────────────────
  const shareUrl = useShareUrl({
    seed,
    mode,
    dinoIndex,
    isFemale,
    glitchChannels,
    lockedChannels,
    savedSkinId,
    bias,
    aestheticTarget,
    albinoTint,
    skinCapture: colorMode === 'manual' ? skin : null,
  });

  const initialCaptureAppliedRef = useRef(false);
  useEffect(() => {
    if (initialCaptureAppliedRef.current || !params?.skinCapture || params.savedId) return;
    initialCaptureAppliedRef.current = true;
    applySkinCapture(params.skinCapture);
  }, [params, applySkinCapture]);

  useShareLinkLoader(shareUrl, loadSavedSkin, shareLinkLoadedRef);

  const handleCopyCode = useCallback(async () => {
    await copyToClipboard(jsonStr);
    track({ event: 'skin_copy', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode, seed });
    recordPersonalAction({ action: 'copy', dinoIndex, mode, bias });
    toast('Skin code copied!', 'success');
  }, [jsonStr, toast, dinoIndex, mode, seed, bias]);

  const handleCopyHex = useCallback(async () => {
    await copyToClipboard(skinToHexPalette(skin));
    toast('Hex palette copied!', 'success');
  }, [skin, toast]);

  const handleImportHex = useCallback(() => {
    const parsed = parseHexPalette(hexImportText.trim(), skin);
    if (!parsed) {
      setHexImportError('Invalid hex palette. Use the format "ChannelName: #rrggbb" with one channel per line.');
      return;
    }
    if (manualColors) pushUndo(manualColors);
    setManualColors(parsed);
    setColorMode('manual');
    setShowHexImport(false);
    setHexImportText('');
    setHexImportError(null);
    toast('Hex palette applied!', 'success');
  }, [hexImportText, skin, manualColors, pushUndo, toast, setManualColors, setColorMode]);

  const handleCopyLink = useCallback(async () => {
    await copyToClipboard(shareUrl);
    toast('Share link copied!', 'info');
  }, [shareUrl, toast]);

  const handleDownload = useCallback(() => {
    downloadJSON(jsonStr, seed);
    track({ event: 'skin_download', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode, seed });
    recordPersonalAction({ action: 'export', dinoIndex, mode, bias });
    toast('Downloaded JSON', 'success');
  }, [jsonStr, seed, toast, dinoIndex, mode, bias]);

  const applyAestheticTarget = useCallback((target: AestheticTarget | null) => {
    setAestheticTarget(target);
    if (!target) return;

    const applyId = ++aestheticApplyIdRef.current;
    void (async () => {
    const { getAestheticTemplate } = await import('./colorKnowledge');
    if (applyId !== aestheticApplyIdRef.current) return;
    const { getCanonicalPresetForTarget } = await import('./aestheticPresets');
    if (applyId !== aestheticApplyIdRef.current) return;
    const tmpl = getAestheticTemplate(target);
    if (!tmpl || applyId !== aestheticApplyIdRef.current) return;

    skipManualClearRef.current = true;
    const canonical = getCanonicalPresetForTarget(target);
    if (canonical) {
      if (applyId !== aestheticApplyIdRef.current) return;
      const effectiveMode = applyPresetSkin(canonical, { aestheticTarget: target });
      track({
        event: 'preset_apply',
        dinoIndex,
        dinoName: DINO_OPTIONS[dinoIndex],
        mode: effectiveMode,
        presetName: canonical.name,
        meta: { aesthetic: target, applyTarget: true, exactCapture: true },
      });
      toast(`Applied ${tmpl.label} — exact capture loaded`, 'success', 3500);
      return;
    }

    let genDinoIndex = dinoIndex;
    const genIsFemale = isFemale;
    if (tmpl.bestSpecies?.length) {
      const preferred = tmpl.bestSpecies[0];
      const idx = DINO_OPTIONS.indexOf(preferred as typeof DINO_OPTIONS[number]);
      if (idx >= 0) {
        genDinoIndex = idx;
        if (idx !== dinoIndex) {
          setDinoIndex(idx);
          toast(`Switched to ${preferred} for ${tmpl.label}`, 'info', 3000);
        }
      }
    }
    const effectiveMode: SkinMode =
      tmpl.requiredMode !== 'any' ? (tmpl.requiredMode as SkinMode) : mode;
    if (effectiveMode !== mode) setMode(effectiveMode);
    if (effectiveMode === 'glitch') setGlitchChannels(ALL_GLITCH);

    const hints: AestheticColorHints = {
      channelHints: tmpl.channelHints,
      patternSuggestion: tmpl.patternSuggestion,
    };
    const glitchForGen = ALL_GLITCH;
    const tintForGen = effectiveMode === 'albino' ? albinoTint : DEFAULT_ALBINO_TINT;

    const newSeed = randomSeed();
    const newGenerated = generateSkinWithBias(
      newSeed, effectiveMode, genDinoIndex, genIsFemale, glitchForGen, tintForGen, effectiveBias, hints
    );
    if (applyId !== aestheticApplyIdRef.current) return;
    if (Object.values(lockedChannels).some(Boolean)) {
      const base = snapshotColors(newGenerated);
      const merged = { ...base };
      COLOR_CHANNELS.forEach(k => {
        if (lockedChannels[k] && manualColors) merged[k] = manualColors[k];
        else if (lockedChannels[k] && skin) merged[k] = skin[k];
      });
      setManualColors(merged);
      setColorMode('manual');
    } else {
      setManualColors(null);
      setColorMode('generated');
    }
    setSkinMetaOverride(null);
    setActivePreset(null);
    setSavedSkinId(null);
    setUndoStack([]);
    setRedoStack([]);
    setActiveHueVariant(null);
    if (target === 'blue_marauder') {
      setHueRemapBase({ ...newGenerated });
      setHueRemapProfile(
        getHueRemapProfile('colored_base') ?? detectHueRemapProfile(newGenerated),
      );
    } else {
      setHueRemapBase(null);
      setHueRemapProfile(null);
    }
    skipManualClearRef.current = true;
    setSeed(newSeed);
    track({
      event: 'skin_reroll',
      dinoIndex,
      dinoName: DINO_OPTIONS[dinoIndex],
      mode: effectiveMode,
      seed: newSeed,
      meta: { aesthetic: target, applyTarget: true },
    });
    toast(`Applied ${tmpl.label} — layout + colors rolled`, 'success', 3500);
    })();
  }, [mode, dinoIndex, isFemale, albinoTint, effectiveBias, lockedChannels, manualColors, skin, toast, setAestheticTarget, setDinoIndex, setMode, setGlitchChannels, setManualColors, setColorMode, setSkinMetaOverride, setActivePreset, setSavedSkinId, setActiveHueVariant, setHueRemapBase, setHueRemapProfile, setSeed, applyPresetSkin]);

  const rollColorsKeepLayout = useCallback(() => {
    commitSeedReroll(randomSeed(), {
      pinLayout: true,
      colorJitter: 'wild',
      trackMeta: { keepLayout: true, aesthetic: aestheticTarget ?? undefined },
      toastMessage: aestheticTarget
        ? 'New colors — same pattern, new guided roll'
        : 'New colors — same SkinVariation / PatternIndex, palette drift',
    });
  }, [commitSeedReroll, aestheticTarget]);

  // ── roll with locks ─────────────────────────────────────────────────────────
  const rollWithLocks = useCallback(() => {
    commitSeedReroll(randomSeed(), {
      pinLayout: false,
      trackMeta: {},
      toastMessage: '',
    });
  }, [commitSeedReroll]);

  const chaosRoll = useCallback(() => {
    setAestheticTarget(null);
    setMode('glitch');
    setGlitchChannels(ALL_GLITCH);
    setLockedChannels(NO_LOCKS);
    setManualColors(null);
    setColorMode('generated');
    setSkinMetaOverride(null);
    setActivePreset(null);
    setSavedSkinId(null);
    setUndoStack([]);
    setRedoStack([]);
    const cSeed = randomSeed();
    skipManualClearRef.current = true;
    setSeed(cSeed);
    track({ event: 'skin_reroll', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode: 'glitch', seed: cSeed, meta: { chaos: true } });
    toast('Chaos roll!', 'warning', 2000);
  }, [toast, dinoIndex, setMode, setGlitchChannels, setLockedChannels, setManualColors, setColorMode, setAestheticTarget, setSeed, setSkinMetaOverride]);

  const toggleLock = useCallback((key: ColorChannelKey) => {
    if (colorMode === 'generated') switchToManual();
    setLockedChannels(prev => ({ ...prev, [key]: !prev[key] }));
  }, [colorMode, switchToManual, setLockedChannels]);

  const toggleFemale = useCallback(() => {
    setIsFemale(prev => {
      const next = !prev;
      setSkinMetaOverride(override =>
        override ? { ...override, bIsFemale: next } : null
      );
      return next;
    });
  }, [setIsFemale, setSkinMetaOverride]);

  // ── batch (generation offloaded to web worker) ─────────────────────────────
  const generateBatch = useCallback(() => {
    clearBatchSkins();
    const seeds = new Set<number>();
    while (seeds.size < batchCount) seeds.add(randomSeed());
    setBatchSeeds([...seeds]);
  }, [batchCount, clearBatchSkins]);

  useEffect(() => {
    if (batchSeeds.length === 0) return;
    if (aestheticTarget && !aestheticHintsReady) return;
    void generateBatchSkins({
      seeds: batchSeeds,
      mode,
      dinoIndex,
      isFemale,
      glitchChannels: effectiveGlitchChannels,
      albinoTint: effectiveAlbinoTint,
      bias: effectiveBias,
      aestheticHints,
    });
  }, [batchSeeds, mode, dinoIndex, isFemale, effectiveGlitchChannels, effectiveAlbinoTint, effectiveBias, aestheticHints, aestheticTarget, aestheticHintsReady, generateBatchSkins]);

  const pickBatchSkin = useCallback((bSeed: number) => {
    skipManualClearRef.current = true;
    setSeed(bSeed);
    setManualColors(null);
    setColorMode('generated');
    setSkinMetaOverride(null);
    setActivePreset(null);
    setSavedSkinId(null);
    setUndoStack([]);
    setRedoStack([]);
  }, [setSeed, setManualColors, setColorMode, setSkinMetaOverride]);

  // ── import ──────────────────────────────────────────────────────────────────
  const doImport = (text: string) => {
    const parsed = parseSkinCode(text.trim());
    if (!parsed) {
      setImportError('Invalid skin code. Make sure the JSON contains all 7 color channels (BodyColor, FlankColor, UnderbellyColor, MarkingsColor, MaleDisplayColor, Detail1Color, EyesColor).');
      return;
    }
    skipManualClearRef.current = true;
    if (manualColors) pushUndo(manualColors);
    setManualColors(parsed.colors);
    setColorMode('manual');
    setActivePreset(null);
    setActiveHueVariant(null);
    setHueRemapBase({
      ...skin,
      ...parsed.colors,
      ...(parsed.meta ?? {}),
    });
    setHueRemapProfile(detectHueRemapProfile({
      ...skin,
      ...parsed.colors,
      ...(parsed.meta ?? {}),
    }));
    setSkinMetaOverride(parsed.meta ?? null);
    if (parsed.meta) {
      setIsFemale(parsed.meta.bIsFemale);
    } else if (parsed.bIsFemale !== undefined) {
      setIsFemale(parsed.bIsFemale);
    }
    setSavedSkinId(null);
    setLockedChannels(NO_LOCKS);
    const hasGlitch = COLOR_CHANNELS.some(k => isGlitchColor(parsed.colors[k]));
    const resolvedMode = hasGlitch ? 'glitch' : mode === 'glitch' ? 'normal' : mode;
    if (hasGlitch && mode !== 'glitch') setMode('glitch');
    else if (!hasGlitch && mode === 'glitch') setMode('normal');
    if (hasGlitch) setGlitchChannels(ALL_GLITCH);
    const importedSkin: IsleSkin = {
      bIsFemale: parsed.meta?.bIsFemale ?? parsed.bIsFemale ?? skin.bIsFemale,
      SkinVariation: parsed.meta?.SkinVariation ?? skin.SkinVariation,
      PatternIndex: parsed.meta?.PatternIndex ?? skin.PatternIndex,
      ...parsed.colors,
    };
    setAestheticTarget(matchAestheticTemplate(importedSkin));
    setImportText('');
    setImportError(null);
    setShowImport(false);
    track({ event: 'skin_import', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode: resolvedMode });
    toast('Skin imported!', 'success');
  };

  const handleImport = () => doImport(importText);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => doImport(ev.target?.result as string ?? '');
    reader.onerror = () => toast('Could not read file — make sure it is a valid .json text file', 'error');
    reader.readAsText(file);
  };

  // ── gallery load ─────────────────────────────────────────────────────────────
  const handleLoadFromGallery = useCallback((saved: SavedSkin) => {
    applyLoadedSkin(saved);
    setShowGallery(false);
  }, [applyLoadedSkin]);

  const handleLoadSkinById = useCallback(async (skinId: string) => {
    const generation = ++loadGenerationRef.current;
    try {
      const saved = await fetchSkinById(skinId);
      if (generation !== loadGenerationRef.current) return;
      if (!saved) {
        toast('Could not load linked skin', 'error');
        return;
      }
      handleLoadFromGallery(saved);
    } catch (err) {
      if (generation !== loadGenerationRef.current) return;
      toast(err instanceof SupabaseError ? err.message : 'Failed to load skin', 'error');
    }
  }, [handleLoadFromGallery, toast]);

  // ── compare ──────────────────────────────────────────────────────────────────
  const handleCompare = () => {
    if (!compareActive) {
      setCompareSkinA({ ...skin });
      setCompareLabelA(activePreset ? activePreset : `Seed ${seed}`);
      setCompareActive(true);
      toast('Skin A pinned — modify skin then click Compare', 'info', 4000);
    } else {
      setShowComparePanel(true);
    }
  };

  const handleSwapCompare = () => {
    const tmp = compareSkinA;
    const tmpLabel = compareLabelA;
    setCompareSkinA({ ...skin });
    setCompareLabelA(activePreset ? activePreset : `Seed ${seed}`);
    if (tmp) {
      pushUndo(manualColors ?? snapshotColors(generatedSkin));
      setManualColors(snapshotColors(tmp));
      setColorMode('manual');
      setActivePreset(tmpLabel);
    }
  };

  // ── URL sync ──────────────────────────────────────────────────────────────────
  useHistoryUrlSync(shareUrl);
  usePopstateUrlSync(applyUrlParams, resetAppFromUrl);

  // ── keyboard shortcuts — stable refs so the listener is registered once ──────
  const rollWithLocksRef = useRef(rollWithLocks);
  const handleCopyCodeRef = useRef(handleCopyCode);
  const undoRef = useRef(undo);
  const redoRef = useRef(redo);
  const colorModeRef = useRef(colorMode);
  const switchToManualRef = useRef(switchToManual);
  const switchToGeneratedRef = useRef(switchToGenerated);
  useEffect(() => { rollWithLocksRef.current = rollWithLocks; }, [rollWithLocks]);
  useEffect(() => { handleCopyCodeRef.current = handleCopyCode; }, [handleCopyCode]);
  useEffect(() => { undoRef.current = undo; }, [undo]);
  useEffect(() => { redoRef.current = redo; }, [redo]);
  useEffect(() => { colorModeRef.current = colorMode; }, [colorMode]);
  useEffect(() => { switchToManualRef.current = switchToManual; }, [switchToManual]);
  useEffect(() => { switchToGeneratedRef.current = switchToGenerated; }, [switchToGenerated]);

  useEffect(() => {
    if (prevHistorySeedRef.current === seed) return;
    prevHistorySeedRef.current = seed;
    setHistory(prev => {
      const snapshotSkin = colorModeRef.current === 'manual' ? skinRef.current : generatedSkin;
      const entry: HistoryEntry = {
        seed, mode, dino: dinoIndex, female: isFemale, skin: snapshotSkin,
        glitchChannels: { ...glitchChannels },
        albinoTint: { ...albinoTint },
        ts: Date.now(),
      };
      const deduped = prev.filter(h => !(h.seed === seed && h.mode === mode && h.dino === dinoIndex));
      return [entry, ...deduped].slice(0, 20);
    });
  }, [seed, mode, dinoIndex, isFemale, generatedSkin, glitchChannels, albinoTint, skin, colorMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const ctrl = e.ctrlKey || e.metaKey;
      switch (e.key) {
        case ' ': e.preventDefault(); rollWithLocksRef.current(); break;
        case 'c': case 'C': if (!ctrl) handleCopyCodeRef.current(); break;
        case 'z': case 'Z': if (ctrl) { e.preventDefault(); undoRef.current(); } break;
        case 'y': case 'Y': if (ctrl) { e.preventDefault(); redoRef.current(); } break;
        case 'm': case 'M':
          if (!ctrl) {
            if (colorModeRef.current === 'generated') switchToManualRef.current();
            else switchToGeneratedRef.current();
          }
          break;
        case 'g': case 'G': setMode('glitch'); break;
        case 'n': case 'N': setMode('normal'); break;
        case 'a': case 'A': setMode('albino'); break;
        case 'l': case 'L': setShowLabels(v => !v); break;
        case '?': setShowShortcuts(v => !v); break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setMode]); // other handlers read latest values through refs

  const modeIcon = editorModeIcon(mode);

  const toggleGlitchChannel = useCallback((key: ColorChannelKey) => {
    setGlitchChannels(prev => ({ ...prev, [key]: !prev[key] }));
  }, [setGlitchChannels]);

  const lockedCount = useMemo(() => Object.values(lockedChannels).filter(Boolean).length, [lockedChannels]);

  // Stable per-channel onChange/onReset maps so ChannelEditor memo is effective
  const channelOnChange = useMemo(
    () => Object.fromEntries(
      COLOR_CHANNELS.map(k => [k, (c: ColorRGBA, meta?: ChannelEditorChangeMeta) => updateManualChannel(k, c, meta)])
    ) as Record<ColorChannelKey, (c: ColorRGBA, meta?: ChannelEditorChangeMeta) => void>,
    [updateManualChannel]
  );
  const channelOnEditStart = useMemo(
    () => Object.fromEntries(
      COLOR_CHANNELS.map(k => [k, () => {
        const current = manualColorsRef.current ?? snapshotColors(generatedSkinRef.current);
        pushUndo(current);
      }])
    ) as Record<ColorChannelKey, () => void>,
    [pushUndo]
  );
  const channelOnReset = useMemo(
    () => Object.fromEntries(COLOR_CHANNELS.map(k => [k, () => resetManualChannel(k)])) as Record<ColorChannelKey, () => void>,
    [resetManualChannel]
  );
  const channelOnToggleLock = useMemo(
    () => Object.fromEntries(COLOR_CHANNELS.map(k => [k, () => toggleLock(k)])) as Record<ColorChannelKey, () => void>,
    [toggleLock]
  );
  const channelOnToggleGlitch = useMemo(
    () => Object.fromEntries(COLOR_CHANNELS.map(k => [k, () => toggleGlitchChannel(k)])) as Record<ColorChannelKey, () => void>,
    [toggleGlitchChannel]
  );

  // ── mode-specific config (shared between desktop left column and mobile editor) ──
  const modeConfig = (
    <>
      {mode === 'albino' && (
        <div>
          <label className="block text-xs text-text-secondary mb-2">Tint Color</label>
          <div className="grid grid-cols-4 gap-1.5 mb-2">
            {ALBINO_PRESETS.map(p => {
              const hex = tintToHex(p.tint);
              const active = tintToHex(albinoTint) === hex;
              return (
                <button key={p.label} onClick={() => setAlbinoTint(p.tint)} title={p.label}
                  className={`h-7 rounded-md border transition-all ${active ? 'border-white/60 scale-105 ring-1 ring-white/30' : 'border-border-base hover:border-ui-strong-border'}`}
                  style={{ backgroundColor: hex }} />
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md border border-border-base shrink-0" style={{ backgroundColor: tintToHex(albinoTint) }} />
            <input type="color" value={tintToHex(albinoTint)} onChange={e => setAlbinoTint(hexToTint(e.target.value))}
              className="flex-1 h-7 rounded-md border border-border-base bg-surface-inset cursor-pointer" />
          </div>
        </div>
      )}
      {mode === 'glitch' && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-text-secondary">Glitch Channels</label>
            <div className="flex gap-2">
              <button onClick={() => setGlitchChannels(ALL_GLITCH)} className="text-[10px] text-cyan-400 hover:text-cyan-300 transition-colors">All</button>
              <button onClick={() => setGlitchChannels(NONE_GLITCH)} className="text-[10px] text-text-muted hover:text-text-secondary transition-colors">None</button>
            </div>
          </div>
          <p className="text-[10px] text-text-muted mb-2 leading-relaxed">Toggle which color channels use extreme/negative values. Glitched channels produce wild out-of-range colors.</p>
          <div className="space-y-1">
            {COLOR_CHANNELS.map(key => {
              const active = glitchChannels[key];
              return (
                <button key={key} onClick={channelOnToggleGlitch[key]}
                  className={`w-full flex items-center gap-2 px-2 py-1 rounded-md text-xs transition-colors ${
                    active ? 'bg-red-500/10 text-red-300 border border-red-500/20' : 'bg-ui-hover text-text-muted border border-border-subtle'
                  }`}>
                  <div className={`w-3 h-3 rounded-sm border flex items-center justify-center shrink-0 ${active ? 'border-red-400 bg-red-500/30' : 'border-slate-600'}`}>
                    {active && <div className="w-1.5 h-1.5 rounded-sm bg-red-400" />}
                  </div>
                  <span className="flex-1 text-left">{CHANNEL_LABELS[key]}</span>
                  <span className={`text-[10px] ${active ? 'text-red-400/70' : 'text-text-muted'}`}>{active ? 'GLITCH' : 'normal'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );

  const presetSidebarProps = {
    activePreset,
    personalPresets,
    presetSearch,
    presetTagFilter,
    presetEnvFilter,
    showPresetsDropdown,
    showSavePersonalPreset,
    personalPresetName,
    onPresetSearchChange: setPresetSearch,
    onPresetTagFilterChange: setPresetTagFilter,
    onPresetEnvFilterChange: setPresetEnvFilter,
    onShowPresetsDropdownChange: setShowPresetsDropdown,
    onShowSavePersonalPresetChange: setShowSavePersonalPreset,
    onPersonalPresetNameChange: setPersonalPresetName,
    onApplyPreset: applyPreset,
    onApplyPersonalPreset: applyPersonalPreset,
    onSavePersonalPreset: savePersonalPreset,
    onDeletePersonalPreset: deletePersonalPreset,
    onExportPersonalPresets: exportPersonalPresets,
    onImportPersonalPresets: importPersonalPresets,
    onPinBuiltInPreset: saveBuiltInPresetAsPersonal,
  };

  const editorColumnProps = {
    skin, mode, dinoIndex, seed, isFemale, colorMode, lockedChannels, manualColors, bias,
    aestheticTarget, lockedCount, undoStackLength: undoStack.length, redoStackLength: redoStack.length,
    activeHueVariant, hueRemapSource, hueRemapProfileResolved, communityStyleEnabled, communityInsights,
    communityInsightsLoading, communityInsightsError, modeConfig, modeIcon,
    channelOnChange, channelOnEditStart, channelOnReset, channelOnToggleLock,
    onShowDinoSelector: () => setShowDinoSelector(true),
    onModeChange: setMode,
    onSeedChange: handleSeedChange,
    onRoll: rollWithLocks,
    onSimilar: rollSimilar,
    onKeepLayout: rollColorsKeepLayout,
    onToggleFemale: toggleFemale,
    onSwitchToGenerated: switchToGenerated,
    onSwitchToManual: switchToManual,
    onUndo: undo,
    onRedo: redo,
    onResetManual: resetManual,
    onBiasChange: setBias,
    onCommunityStyleChange: handleCommunityStyleChange,
    onLoadSkin: applyLoadedSkin,
    onApplySuggestion: handleApplySuggestion,
    onRefreshInsights: refreshCommunityInsights,
    onAestheticChange: applyAestheticTarget,
    onApplyHueVariant: applyHueVariant,
  };

  const previewColumnProps = {
    skin, mode, dinoName, seed, isGlitch, aestheticHintsReady, showLabels, activePreset, colorMode,
    previewBackground, shareLinkLoading, shareLinkNeedsSave, jsonStr, compareActive,
    batchCount, batchSeeds, batchSkins, batchLoading, isSupabaseConfigured, isDragging,
    showImport, showHexImport, importText, importError, hexImportText, hexImportError,
    onBackgroundChange: setPreviewBackground,
    onExport: handlePreviewExport,
    onToggleLabels: () => setShowLabels(v => !v),
    onCompare: handleCompare,
    onShowBreed: () => setShowBreedPanel(true),
    onClearCompare: () => { setCompareActive(false); setCompareSkinA(null); setShowBreedPanel(false); },
    onBatchCountChange: setBatchCount,
    onGenerateBatch: generateBatch,
    onPickBatchSkin: pickBatchSkin,
    onShowSaveModal: () => isSupabaseConfigured && setShowSaveModal(true),
    onDownload: handleDownload,
    onShowPhotoUpload: () => isSupabaseConfigured && setShowPhotoUpload(true),
    onCopyLink: handleCopyLink,
    onCopyHex: handleCopyHex,
    onCopyCode: handleCopyCode,
    setIsDragging,
    onDrop: handleDrop,
    setShowImport,
    setShowHexImport,
    setImportText,
    setImportError,
    setHexImportText,
    setHexImportError,
    onImportJson: handleImport,
    onImportHex: handleImportHex,
  };

  const leftColumn = (
    <div className="space-y-4">
      <PresetSidebar {...presetSidebarProps} />
      <EditorColumn {...editorColumnProps} />
    </div>
  );

  const rightColumn = <PreviewColumn {...previewColumnProps} />;

  // ── render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <ToastStack toasts={toasts} onDismiss={dismiss} />
      {!isSupabaseConfigured && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2 text-center text-xs text-amber-300">
          Gallery &amp; cloud features disabled — set <code className="font-mono">VITE_SUPABASE_URL</code> and <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in your environment.
        </div>
      )}

      {/* Modals */}
      {showSaveModal && (
        <Suspense fallback={null}>
        <SaveModal
          skin={skin} seed={seed} mode={mode} dinoIndex={dinoIndex}
          isFemale={isFemale} glitchChannels={glitchChannels}
          onClose={() => setShowSaveModal(false)}
          onSaved={saved => {
            toast(`"${saved.name}" saved to gallery!`, 'success');
            setLastSavedSkinId(saved.id);
            setLastSavedSkinName(saved.name);
            setSavedSkinId(saved.id);
            track({ event: 'skin_save', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode, seed, meta: { name: saved.name } });
            recordPersonalAction({ action: 'save', dinoIndex, mode, bias });
            if (isSupabaseConfigured) void refreshCommunityInsights();
          }}
        />
        </Suspense>
      )}
      {showGallery && (
        <Suspense fallback={null}>
        <Gallery
          onClose={() => setShowGallery(false)}
          onLoadSkin={handleLoadFromGallery}
          onVoteFailed={(msg) => toast(msg, 'error')}
          onReported={() => toast('Report submitted — thank you', 'success')}
          onReportFailed={(msg) => toast(msg, msg.includes('already') ? 'info' : 'error')}
        />
        </Suspense>
      )}
      {showPhotoGallery && (
        <Suspense fallback={null}>
        <PhotoGallery
          onClose={() => setShowPhotoGallery(false)}
          onUploadClick={() => setShowPhotoUpload(true)}
          onLoadSkin={handleLoadSkinById}
          onVoteFailed={(msg) => toast(msg, 'error')}
          onReported={() => toast('Report submitted — thank you', 'success')}
          onReportFailed={(msg) => toast(msg, msg.includes('already') ? 'info' : 'error')}
        />
        </Suspense>
      )}
      {showPhotoUpload && (
        <Suspense fallback={null}>
        <PhotoUploadModal
          linkedSkinId={lastSavedSkinId}
          linkedSkinName={lastSavedSkinName}
          skinCode={jsonStr}
          onClose={() => setShowPhotoUpload(false)}
          onUploaded={() => { track({ event: 'photo_upload', dinoIndex, dinoName: DINO_OPTIONS[dinoIndex], mode }); toast('Photo shared to community!', 'success'); }}
        />
        </Suspense>
      )}
      {showComparePanel && compareSkinA && (
        <Suspense fallback={null}>
        <ComparePanel
          skinA={compareSkinA} skinB={skin}
          labelA={compareLabelA} labelB={activePreset ? activePreset : `Seed ${seed}`}
          isGlitchA={COLOR_CHANNELS.some(k => isGlitchColor(compareSkinA[k]))}
          isGlitchB={COLOR_CHANNELS.some(k => isGlitchColor(skin[k]))}
          onClose={() => setShowComparePanel(false)}
          onSwap={handleSwapCompare}
        />
        </Suspense>
      )}
      {showBreedPanel && compareSkinA && (
        <Suspense fallback={null}>
        <BreedPanel
          parentA={compareSkinA} parentB={skin}
          labelA={compareLabelA} labelB={activePreset ? activePreset : `Seed ${seed}`}
          isGlitchA={COLOR_CHANNELS.some(k => isGlitchColor(compareSkinA[k]))}
          isGlitchB={COLOR_CHANNELS.some(k => isGlitchColor(skin[k]))}
          onClose={() => setShowBreedPanel(false)}
          onApply={babySkin => {
            pushUndo(manualColors ?? snapshotColors(generatedSkin));
            setManualColors(snapshotColors(babySkin));
            setColorMode('manual');
            setActivePreset(null);
            setSavedSkinId(null);
            setIsFemale(babySkin.bIsFemale);
            setSkinMetaOverride({
              SkinVariation: babySkin.SkinVariation,
              PatternIndex: babySkin.PatternIndex,
              bIsFemale: babySkin.bIsFemale,
            });
            setShowBreedPanel(false);
            toast('Baby skin applied!', 'success');
          }}
        />
        </Suspense>
      )}
      {showDinoSelector && (
        <Suspense fallback={null}>
          <DinoSelector value={dinoIndex} onChange={setDinoIndex} onClose={() => setShowDinoSelector(false)} />
        </Suspense>
      )}
      {showShortcuts && <ShortcutsHelp onClose={() => setShowShortcuts(false)} />}

      {/* Header */}
      <header className="border-b border-border-subtle bg-surface-header/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-teal-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Skull className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-cyan-400 to-teal-300 bg-clip-text text-transparent">
                Isle Skin Lab
              </h1>
              <p className="text-[10px] text-text-muted -mt-0.5 tracking-wide">GENERATE / PREVIEW / COPY</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={chaosRoll}
              title="Chaos Roll — instant full-glitch random skin"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20 hover:border-red-500/50 text-xs font-medium transition-colors">
              <Flame className="w-3.5 h-3.5" /><span className="hidden sm:inline">Chaos</span>
            </button>
            <button onClick={() => isSupabaseConfigured && setShowGallery(true)}
              disabled={!isSupabaseConfigured}
              title={!isSupabaseConfigured ? 'Set Supabase env vars for gallery' : undefined}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-ui-hover border-border-base text-text-secondary hover:text-text-primary hover:border-ui-ghost-border text-xs font-medium transition-colors ${!isSupabaseConfigured ? 'opacity-40 cursor-not-allowed' : ''}`}>
              <Globe className="w-3.5 h-3.5" /><span className="hidden sm:inline">Gallery</span>
            </button>
            <button onClick={() => isSupabaseConfigured && setShowPhotoGallery(true)}
              disabled={!isSupabaseConfigured}
              title={!isSupabaseConfigured ? 'Set Supabase env vars for photo gallery' : undefined}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-ui-hover border-border-base text-text-secondary hover:text-teal-400 hover:border-teal-500/30 text-xs font-medium transition-colors ${!isSupabaseConfigured ? 'opacity-40 cursor-not-allowed' : ''}`}>
              <Camera className="w-3.5 h-3.5" /><span className="hidden sm:inline">Photos</span>
            </button>
            <button
              onClick={() => setSidePanel(p => p === 'history' ? 'none' : 'history')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${sidePanel === 'history' ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300' : 'bg-ui-hover border-border-base text-text-secondary hover:text-text-primary hover:border-ui-ghost-border'}`}
            >
              <History className="w-3.5 h-3.5" /><span className="hidden sm:inline">History</span>
              {history.length > 0 && <span className="bg-border-base text-text-secondary text-[9px] font-bold px-1.5 rounded-full">{history.length}</span>}
            </button>
            <button
              onClick={() => setSidePanel(p => p === 'qr' ? 'none' : 'qr')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${sidePanel === 'qr' ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300' : 'bg-ui-hover border-border-base text-text-secondary hover:text-text-primary hover:border-ui-ghost-border'}`}
            >
              <QrCode className="w-3.5 h-3.5" /><span className="hidden sm:inline">QR</span>
            </button>
            <button onClick={() => setShowShortcuts(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-ui-hover border-border-base text-text-secondary hover:text-text-primary hover:border-ui-ghost-border text-xs font-medium transition-colors"
              title="Keyboard shortcuts">
              <Keyboard className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsDark(v => !v)}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-ui-hover transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <div className="px-3 py-1 rounded-full text-xs font-bold tracking-wider border"
              style={{ borderColor: rarity.color + '40', color: rarity.color, backgroundColor: rarity.color + '15' }}>
              {rarity.name.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Mobile tabs */}
        <div className="lg:hidden border-t border-border-subtle flex">
          {(['preview', 'editor', 'code'] as MobileTab[]).map(tab => (
            <button key={tab} onClick={() => setMobileTab(tab)}
              className={`flex-1 py-2 text-xs font-semibold tracking-wider uppercase transition-colors ${mobileTab === tab ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-text-muted hover:text-text-secondary'}`}>
              {tab}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Desktop */}
        <div className="hidden lg:grid grid-cols-12 gap-6">
          <div className="col-span-3">{leftColumn}</div>
          <div className="col-span-9">{rightColumn}</div>
        </div>

        {/* Mobile */}
        <div className="lg:hidden">
          {mobileTab === 'preview' && (
            <div className="space-y-4">
              <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-text-secondary mb-1.5">Dinosaur</label>
                    <button onClick={() => setShowDinoSelector(true)}
                      className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-xs text-text-primary text-left flex items-center justify-between hover:border-cyan-500/30 transition-colors">
                      <span className="truncate">{DINO_OPTIONS[dinoIndex]}</span>
                      <ChevronDown className="w-3 h-3 text-text-muted shrink-0" />
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs text-text-secondary mb-1.5">Mode</label>
                    <select value={mode} onChange={e => setMode(e.target.value as SkinMode)}
                      className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-xs text-text-primary focus:outline-none transition-colors">
                      <option value="normal">Normal</option>
                      <option value="albino">Albino</option>
                      <option value="glitch">Glitch</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-text-secondary mb-1.5">Seed</label>
                  <SeedRollActions
                    seed={seed}
                    onSeedChange={handleSeedChange}
                    onRoll={rollWithLocks}
                    onSimilar={rollSimilar}
                    onKeepLayout={rollColorsKeepLayout}
                    lockedCount={lockedCount}
                    mode={mode}
                    aestheticTarget={aestheticTarget}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-xs text-text-secondary">Female</label>
                  <button onClick={toggleFemale}
                    className={`relative w-10 h-5 rounded-full transition-colors ${isFemale ? 'bg-cyan-500' : 'bg-ui-selected'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${isFemale ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              </div>
              <div className={`bg-surface-card/80 rounded-xl border p-4 ${isGlitch ? 'border-red-500/20' : 'border-border-subtle'}`}>
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <span className="text-xs font-bold text-text-muted tracking-widest uppercase">Preview</span>
                  <div className="flex gap-1">
                    <button onClick={handleCompare} title="Compare skins"
                      className={`p-1.5 rounded-lg border text-xs ${compareActive ? 'border-amber-500/30 text-amber-300 bg-amber-500/10' : 'border-border-base text-text-muted'}`}>
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                    {compareActive && (
                      <button onClick={() => setShowBreedPanel(true)} title="Breed skins"
                        className="p-1.5 rounded-lg border border-emerald-500/30 text-emerald-300 bg-emerald-500/10">
                        <Dna className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="rounded-lg border border-border-subtle overflow-hidden relative">
                  {(shareLinkLoading || !aestheticHintsReady) && (
                    <div className="absolute inset-0 z-10 bg-surface-base/85 backdrop-blur-sm flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
                      <span className="text-xs text-text-secondary">
                        {shareLinkLoading ? 'Loading shared skin…' : 'Loading aesthetic…'}
                      </span>
                    </div>
                  )}
                  <DinoPreview
                    bodyColor={skin.BodyColor} flankColor={skin.FlankColor} underbellyColor={skin.UnderbellyColor}
                    markingsColor={skin.MarkingsColor} detail1Color={skin.Detail1Color} eyesColor={skin.EyesColor}
                    displayColor={skin.MaleDisplayColor} isGlitch={isGlitch} showLabels={showLabels}
                    background={previewBackground}
                    onBackgroundChange={setPreviewBackground}
                    onExport={handleMobilePreviewExport}
                    dinoName={DINO_OPTIONS[dinoIndex]}
                    skinVariation={skin.SkinVariation}
                    patternIndex={skin.PatternIndex}
                  />
                </div>
              </div>
            </div>
          )}

          {mobileTab === 'editor' && (
            <div className="space-y-4">
              <SkinImportSection
                isDragging={isDragging}
                setIsDragging={setIsDragging}
                onDrop={handleDrop}
                showImport={showImport}
                setShowImport={setShowImport}
                showHexImport={showHexImport}
                setShowHexImport={setShowHexImport}
                importText={importText}
                setImportText={setImportText}
                importError={importError}
                setImportError={setImportError}
                hexImportText={hexImportText}
                setHexImportText={setHexImportText}
                hexImportError={hexImportError}
                setHexImportError={setHexImportError}
                onImportJson={handleImport}
                onImportHex={handleImportHex}
              />
              <PresetSidebar {...presetSidebarProps} compact />

              {/* Mode-specific controls on mobile */}
              {(mode === 'albino' || mode === 'glitch') && (
                <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4 space-y-3">
                  <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">{mode === 'albino' ? 'Albino Settings' : 'Glitch Channels'}</h2>
                  {modeConfig}
                </div>
              )}
              <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4">
                <div className="flex items-center gap-1 mb-3 bg-surface-inset rounded-lg p-1">
                  <button onClick={switchToGenerated}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium transition-colors ${colorMode === 'generated' ? 'bg-ui-selected text-text-soft' : 'text-text-muted'}`}>
                    <Dices className="w-3 h-3" />Generated
                  </button>
                  <button onClick={() => colorMode === 'generated' ? switchToManual() : undefined}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium transition-colors ${colorMode === 'manual' ? 'bg-cyan-500/20 text-cyan-300' : 'text-text-muted'}`}>
                    <Pencil className="w-3 h-3" />Manual
                  </button>
                </div>
                {colorMode === 'manual' ? (
                  <>
                    <div className="flex items-center gap-1 mb-2">
                      <button onClick={undo} disabled={undoStack.length === 0}
                        className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] text-text-muted hover:text-text-primary hover:bg-ui-hover disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                        <Undo2 className="w-3 h-3" />{undoStack.length > 0 ? undoStack.length : ''}
                      </button>
                      <button onClick={redo} disabled={redoStack.length === 0}
                        className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] text-text-muted hover:text-text-primary hover:bg-ui-hover disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                        <Redo2 className="w-3 h-3" />{redoStack.length > 0 ? redoStack.length : ''}
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {COLOR_CHANNELS.map(key => (
                        <div key={key} className="flex items-center gap-1">
                          <div className="flex-1 min-w-0">
                            <ChannelEditor
                              label={CHANNEL_LABELS[key]}
                              color={manualColors ? manualColors[key] : skin[key]}
                              onChange={channelOnChange[key]}
                              onEditStart={channelOnEditStart[key]}
                              onReset={channelOnReset[key]}
                              mode={mode}
                            />
                          </div>
                          <button onClick={channelOnToggleLock[key]}
                            title={lockedChannels[key] ? 'Unlock' : 'Lock'}
                            className={`shrink-0 p-1.5 rounded-md transition-colors ${lockedChannels[key] ? 'text-amber-400 bg-amber-400/10' : 'text-text-muted hover:bg-ui-hover'}`}>
                            {lockedChannels[key] ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          </button>
                        </div>
                      ))}
                    </div>
                    <button onClick={resetManual} className="mt-2 w-full text-[10px] text-text-muted hover:text-text-secondary transition-colors py-1 border border-border-subtle rounded-lg">
                      Reset to generated
                    </button>
                  </>
                ) : (
                  <div className="space-y-0.5">
                    {COLOR_CHANNELS.map(key => (
                      <div key={key} className="flex items-center gap-1">
                        <div className="flex-1 min-w-0">
                          <ColorSwatch label={CHANNEL_LABELS[key]} color={skin[key]} />
                        </div>
                        <button onClick={channelOnToggleLock[key]}
                          title={lockedChannels[key] ? 'Unlock' : 'Lock on re-roll'}
                          className={`shrink-0 p-1.5 rounded-md transition-colors ${lockedChannels[key] ? 'text-amber-400 bg-amber-400/10' : 'text-text-muted hover:bg-ui-hover'}`}>
                          {lockedChannels[key] ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                      </div>
                    ))}
                    <button onClick={switchToManual} className="mt-2 w-full text-[10px] text-text-muted hover:text-cyan-400 transition-colors py-1 border border-border-subtle rounded-lg">
                      Edit colors manually
                    </button>
                  </div>
                )}
              </div>
              <BiasPanel bias={bias} onChange={setBias} />
              <CommunityPanel
                communityStyleEnabled={communityStyleEnabled}
                onCommunityStyleChange={handleCommunityStyleChange}
                onApplyBias={setBias}
                onLoadSkin={applyLoadedSkin}
                onApplySuggestion={handleApplySuggestion}
                insights={communityInsights}
                insightsLoading={communityInsightsLoading}
                insightsError={communityInsightsError}
                onRefreshInsights={refreshCommunityInsights}
              />
              {(COLOR_CHANNELS.some(k => isGlitchColor(skin[k])) || activeHueVariant !== null) && (
                <HueRemapPanel
                  baseSkin={hueRemapSource}
                  profile={hueRemapProfileResolved}
                  activeVariantName={activeHueVariant?.name ?? null}
                  onApply={applyHueVariant}
                />
              )}
              <Suspense fallback={<div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4 text-xs text-text-muted">Loading render predictor…</div>}>
                <LazyRenderPredictor
                  skin={skin}
                  dinoIndex={dinoIndex}
                  aestheticTarget={aestheticTarget}
                  onAestheticChange={applyAestheticTarget}
                  mode={mode}
                  onModeChange={setMode}
                />
              </Suspense>
            </div>
          )}

          {mobileTab === 'code' && (
            <div className="space-y-4">
              <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-text-muted tracking-widest uppercase">Batch Roll</span>
                  <div className="flex items-center gap-2">
                    <input type="number" min={2} max={12} value={batchCount}
                      onChange={e => setBatchCount(Math.max(2, Math.min(12, parseInt(e.target.value, 10) || 6)))}
                      className="w-12 bg-surface-inset border border-border-base rounded px-2 py-1 text-xs text-center font-mono" />
                    <button onClick={generateBatch} disabled={batchLoading}
                      className="flex items-center gap-1 bg-surface-inset border border-border-base rounded-lg px-2 py-1 text-xs text-text-secondary hover:text-cyan-400 disabled:opacity-60">
                      {batchLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Shuffle className="w-3.5 h-3.5" />}
                      Roll
                    </button>
                  </div>
                </div>
                {batchSeeds.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {batchSeeds.map(bSeed => {
                      const bSkin = batchSkins.get(bSeed);
                      if (!bSkin) {
                        return batchLoading ? <BatchCardSkeleton key={bSeed} /> : null;
                      }
                      return (
                        <BatchCard key={bSeed} bSeed={bSeed} bSkin={bSkin} mode={mode}
                          isSelected={bSeed === seed} onPick={pickBatchSkin} />
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4">
                <div className="flex flex-col gap-2 mb-3">
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => isSupabaseConfigured && setShowSaveModal(true)}
                      disabled={!isSupabaseConfigured}
                      className={`flex-1 min-w-[80px] flex items-center justify-center gap-1.5 bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-emerald-400 transition-colors ${!isSupabaseConfigured ? 'opacity-40 cursor-not-allowed' : ''}`}>
                      <Save className="w-3.5 h-3.5" />Save
                    </button>
                    <button onClick={handleDownload}
                      className="flex-1 min-w-[80px] flex items-center justify-center gap-1.5 bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-teal-400 transition-colors">
                      <Download className="w-3.5 h-3.5" />Download
                    </button>
                    <button onClick={() => isSupabaseConfigured && setShowPhotoUpload(true)}
                      disabled={!isSupabaseConfigured}
                      className={`flex-1 min-w-[80px] flex items-center justify-center gap-1.5 bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-teal-400 transition-colors ${!isSupabaseConfigured ? 'opacity-40 cursor-not-allowed' : ''}`}>
                      <Camera className="w-3.5 h-3.5" />Photo
                    </button>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={handleCopyLink}
                      className="flex-1 min-w-[80px] flex items-center justify-center gap-1.5 bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-cyan-400 transition-colors">
                      <Link className="w-3.5 h-3.5" />Share
                    </button>
                    <button onClick={handleCopyHex}
                      className="flex-1 min-w-[80px] flex items-center justify-center gap-1.5 bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-amber-400 transition-colors">
                      <Copy className="w-3.5 h-3.5" />Hex
                    </button>
                    <button onClick={() => { setMobileTab('editor'); setShowImport(true); }}
                      className="flex-1 min-w-[80px] flex items-center justify-center gap-1.5 bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-amber-400 transition-colors">
                      <Upload className="w-3.5 h-3.5" />Import
                    </button>
                  </div>
                  <button onClick={handleCopyCode}
                    className="w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-lg py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/20">
                    <Copy className="w-4 h-4" />Copy Skin Code
                  </button>
                </div>
                {shareLinkNeedsSave && (
                  <p className="text-[10px] text-amber-400/90 leading-snug">
                    Share links don&apos;t include manual edits — use Save to share your exact skin.
                  </p>
                )}
                <pre className="bg-surface-inset rounded-lg p-3 border border-border-subtle text-xs font-mono text-text-secondary overflow-x-auto leading-relaxed">{jsonStr}</pre>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* History panel */}
      {sidePanel === 'history' && (
        <div className="fixed inset-y-0 right-0 w-80 bg-surface-header border-l border-border-base rounded-tl-2xl rounded-bl-2xl z-40 flex flex-col shadow-2xl shadow-black/40">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-bold text-text-primary">Recent Skins</span>
            </div>
            <button onClick={() => setSidePanel('none')} className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-ui-hover transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {history.length === 0 && (
              <p className="text-xs text-text-muted text-center py-8">No history yet. Roll some skins!</p>
            )}
            {history.map(entry => {
              const bRarity = determineRarity(entry.skin, entry.mode);
              const isActive = entry.seed === seed && entry.mode === mode && entry.dino === dinoIndex && entry.female === isFemale;
              return (
                <button key={`${entry.seed}-${entry.ts}`}
                  onClick={() => {
                    skipManualClearRef.current = true;
                    setSeed(entry.seed);
                    setMode(entry.mode);
                    setDinoIndex(entry.dino);
                    setIsFemale(entry.female);
                    setGlitchChannels({ ...entry.glitchChannels });
                    setAlbinoTint({ ...entry.albinoTint });
                    setManualColors(snapshotColors(entry.skin));
                    setColorMode('manual');
                    setSkinMetaOverride({
                      SkinVariation: entry.skin.SkinVariation,
                      PatternIndex: entry.skin.PatternIndex,
                      bIsFemale: entry.skin.bIsFemale,
                    });
                    setActivePreset(null);
                    setSavedSkinId(null);
                    setSidePanel('none');
                  }}
                  className={`w-full rounded-xl border p-2.5 text-left transition-all hover:border-ui-strong-border ${isActive ? 'border-cyan-500/40 bg-cyan-500/5' : 'border-border-subtle bg-surface-inset hover:bg-ui-hover'}`}>
                  <MiniDinoPreview
                    bodyColor={entry.skin.BodyColor} flankColor={entry.skin.FlankColor} underbellyColor={entry.skin.UnderbellyColor}
                    markingsColor={entry.skin.MarkingsColor} detail1Color={entry.skin.Detail1Color} eyesColor={entry.skin.EyesColor}
                    displayColor={entry.skin.MaleDisplayColor} isGlitch={entry.mode === 'glitch'}
                  />
                  <div className="flex items-center justify-between mt-1.5">
                    <div>
                      <span className="text-[10px] font-mono text-text-muted">{entry.seed}</span>
                      <span className="text-[9px] text-text-muted ml-1.5">{DINO_OPTIONS[entry.dino].split(' ')[0]}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-bold uppercase" style={{ color: bRarity.color }}>{bRarity.name}</span>
                      <span className="text-[9px] text-text-muted capitalize">{entry.mode}</span>
                      <span className="text-[9px] text-text-faint">{timeAgo(entry.ts)}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* QR panel */}
      {sidePanel === 'qr' && (
        <div className="fixed inset-y-0 right-0 w-80 bg-surface-header border-l border-border-base rounded-tl-2xl rounded-bl-2xl z-40 flex flex-col shadow-2xl shadow-black/40">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-bold text-text-primary">Share QR</span>
            </div>
            <button onClick={() => setSidePanel('none')} className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-ui-hover transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
            <div className="bg-white p-3 rounded-2xl shadow-xl shadow-black/40">
              <ShareQrCode data={shareUrl} />
            </div>
            <p className="text-xs text-text-muted text-center leading-relaxed">Scan to open this skin on another device</p>
            {shareLinkNeedsSave && (
              <p className="text-[10px] text-amber-400/90 text-center leading-snug px-2">
                QR uses seed link only — Save to gallery for exact manual edits.
              </p>
            )}
            {lockedCount > 0 && !savedSkinId && (
              <p className="text-[10px] text-text-muted text-center leading-snug px-2">
                Locked channels are shared as flags only — recipients re-roll from seed; save to gallery for exact colors.
              </p>
            )}
            <div className="flex gap-2 w-full">
              <button onClick={handleCopyLink}
                className="flex-1 flex items-center justify-center gap-2 bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-xs text-text-secondary hover:text-cyan-400 hover:border-cyan-500/30 transition-colors">
                <Link className="w-3.5 h-3.5" />Copy Link
              </button>
              <button onClick={() => window.open(shareUrl, '_blank', 'noopener')}
                title="Open in new tab"
                className="flex items-center justify-center gap-1.5 bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-xs text-text-secondary hover:text-teal-400 hover:border-teal-500/30 transition-colors">
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="w-full bg-surface-inset border border-border-subtle rounded-lg p-2">
              <p className="text-[10px] font-mono text-text-muted break-all leading-relaxed">{shareUrl}</p>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-border-subtle mt-12">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-3">
          <button onClick={() => setShowShortcuts(true)}
            className="text-[10px] text-text-muted hover:text-text-secondary transition-colors flex items-center gap-1">
            <Keyboard className="w-3 h-3" />Shortcuts
          </button>

          <div className="flex items-center gap-3">
            <p className="text-[10px] text-text-muted hidden sm:block">
              Enjoying Isle Skin Lab? Please consider buying me a coffee to help keep it running!
            </p>
            <a
              href="https://www.paypal.me/SkyMeRimBlaze"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 hover:border-amber-400/60 text-amber-300 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all hover:shadow-md hover:shadow-amber-500/20 group"
            >
              <Coffee className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
              Donate
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
