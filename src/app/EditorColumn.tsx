import { memo, Suspense, type ReactNode } from 'react';
import {
  ChevronDown, Dices, Pencil, Lock, Unlock, Undo2, Redo2,
} from 'lucide-react';
import { DINO_OPTIONS, COLOR_CHANNELS, CHANNEL_LABELS, isGlitchColor, type SkinMode, type IsleSkin, type ColorChannelKey } from '../skinGenerator';
import type { AestheticTarget } from '../aestheticTypes';
import type { ColorMode, LockedChannels, ManualColors } from '../skinEditorTypes';
import type { ColorRGBA } from '../skinGenerator';
import { ColorSwatch } from '../DinoPreview';
import { ChannelEditor, type ChannelEditorChangeMeta } from '../ColorEditor';
import { BiasPanel } from '../BiasPanel';
import { CommunityPanel } from '../CommunityPanel';
import { HueRemapPanel } from '../HueRemapPanel';
import { SeedRollActions } from '../SeedRollActions';
import type { GenerationBias, HueRemapProfile, HueVariant } from '../skinGenerator';
import type { CommunityInsights } from '../communityLearning';
import type { SavedSkin } from '../supabase';

import { LazyRenderPredictor } from './lazyRenderPredictor';

export interface EditorColumnProps {
  skin: IsleSkin;
  mode: SkinMode;
  dinoIndex: number;
  seed: number;
  isFemale: boolean;
  colorMode: ColorMode;
  lockedChannels: LockedChannels;
  manualColors: ManualColors | null;
  bias: GenerationBias;
  aestheticTarget: AestheticTarget | null;
  lockedCount: number;
  undoStackLength: number;
  redoStackLength: number;
  activeHueVariant: HueVariant | null;
  hueRemapSource: IsleSkin;
  hueRemapProfileResolved: HueRemapProfile;
  communityStyleEnabled: boolean;
  communityInsights: CommunityInsights | null;
  communityInsightsLoading: boolean;
  communityInsightsError: string | null;
  modeConfig: ReactNode;
  modeIcon: ReactNode;
  channelOnChange: Record<ColorChannelKey, (c: ColorRGBA, meta?: ChannelEditorChangeMeta) => void>;
  channelOnEditStart: Record<ColorChannelKey, () => void>;
  channelOnReset: Record<ColorChannelKey, () => void>;
  channelOnToggleLock: Record<ColorChannelKey, () => void>;
  onShowDinoSelector: () => void;
  onModeChange: (mode: SkinMode) => void;
  onSeedChange: (seed: number) => void;
  onRoll: () => void;
  onSimilar: () => void;
  onKeepLayout: () => void;
  onToggleFemale: () => void;
  onSwitchToGenerated: () => void;
  onSwitchToManual: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetManual: () => void;
  onBiasChange: (bias: GenerationBias) => void;
  onCommunityStyleChange: (enabled: boolean) => void;
  onLoadSkin: (saved: SavedSkin) => void;
  onApplySuggestion: (s: { dinoIndex?: number; mode?: SkinMode }) => void;
  onRefreshInsights: () => void | Promise<void>;
  onAestheticChange: (target: AestheticTarget | null) => void;
  onApplyHueVariant: (remapped: IsleSkin, variant: HueVariant) => void;
}

export const EditorColumn = memo(function EditorColumn({
  skin, mode, dinoIndex, seed, isFemale, colorMode, lockedChannels, manualColors, bias,
  aestheticTarget, lockedCount, undoStackLength, redoStackLength, activeHueVariant,
  hueRemapSource, hueRemapProfileResolved, communityStyleEnabled, communityInsights,
  communityInsightsLoading, communityInsightsError, modeConfig, modeIcon,
  channelOnChange, channelOnEditStart, channelOnReset, channelOnToggleLock,
  onShowDinoSelector, onModeChange, onSeedChange, onRoll, onSimilar, onKeepLayout,
  onToggleFemale, onSwitchToGenerated, onSwitchToManual, onUndo, onRedo, onResetManual,
  onBiasChange, onCommunityStyleChange, onLoadSkin, onApplySuggestion, onRefreshInsights,
  onAestheticChange, onApplyHueVariant,
}: EditorColumnProps) {
  return (
    <div className="space-y-4">
      {(COLOR_CHANNELS.some(k => isGlitchColor(skin[k])) || activeHueVariant !== null) && (
        <HueRemapPanel
          baseSkin={hueRemapSource}
          profile={hueRemapProfileResolved}
          activeVariantName={activeHueVariant?.name ?? null}
          onApply={onApplyHueVariant}
        />
      )}

      <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4 space-y-4">
        <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">Configuration</h2>
        <div>
          <label className="block text-xs text-text-secondary mb-1.5">Dinosaur</label>
          <button onClick={onShowDinoSelector}
            className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-sm text-text-primary text-left flex items-center justify-between hover:border-cyan-500/30 transition-colors">
            <span>{DINO_OPTIONS[dinoIndex]}</span>
            <ChevronDown className="w-4 h-4 text-text-muted" />
          </button>
        </div>
        <div>
          <label className="block text-xs text-text-secondary mb-1.5">Skin Mode</label>
          <div className="relative">
            <select value={mode} onChange={e => onModeChange(e.target.value as SkinMode)}
              className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-sm text-text-primary appearance-none focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors">
              <option value="normal">Normal</option>
              <option value="albino">Albino</option>
              <option value="glitch">Glitch</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-text-secondary">{modeIcon}</div>
          </div>
        </div>
        <div>
          <label className="block text-xs text-text-secondary mb-1.5">Seed</label>
          <SeedRollActions seed={seed} onSeedChange={onSeedChange} onRoll={onRoll} onSimilar={onSimilar}
            onKeepLayout={onKeepLayout} lockedCount={lockedCount} mode={mode} aestheticTarget={aestheticTarget} />
        </div>
        <div className="flex items-center justify-between">
          <label className="text-xs text-text-secondary">Female</label>
          <button onClick={onToggleFemale}
            className={`relative w-10 h-5 rounded-full transition-colors ${isFemale ? 'bg-cyan-500' : 'bg-ui-selected'}`}>
            <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${isFemale ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
        {modeConfig}
      </div>

      <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4">
        <div className="flex items-center gap-1 mb-3 bg-surface-inset rounded-lg p-1">
          <button onClick={onSwitchToGenerated}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors ${colorMode === 'generated' ? 'bg-ui-selected text-text-soft' : 'text-text-muted hover:text-text-secondary'}`}>
            <Dices className="w-3 h-3" />Generated
          </button>
          <button onClick={() => colorMode === 'generated' ? onSwitchToManual() : undefined}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors ${colorMode === 'manual' ? 'bg-cyan-500/20 text-cyan-300' : 'text-text-muted hover:text-text-secondary'}`}>
            <Pencil className="w-3 h-3" />Manual
          </button>
        </div>
        {colorMode === 'generated' ? (
          <>
            <div className="space-y-0.5">
              {COLOR_CHANNELS.map(key => (
                <div key={key} className="flex items-center gap-1">
                  <div className="flex-1 min-w-0"><ColorSwatch label={CHANNEL_LABELS[key]} color={skin[key]} /></div>
                  <button onClick={channelOnToggleLock[key]}
                    title={lockedChannels[key] ? "Unlock (won't keep on re-roll)" : 'Lock (keeps on re-roll)'}
                    className={`shrink-0 p-1.5 rounded-md transition-colors ${lockedChannels[key] ? 'text-amber-400 bg-amber-400/10 hover:text-amber-300' : 'text-text-muted hover:text-text-secondary hover:bg-ui-hover'}`}>
                    {lockedChannels[key] ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  </button>
                </div>
              ))}
            </div>
            <button onClick={onSwitchToManual}
              className="mt-3 w-full text-[10px] text-text-muted hover:text-cyan-400 transition-colors py-1 border border-border-subtle rounded-lg hover:border-cyan-500/20">
              Edit these colors manually
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1 mb-2">
              <button onClick={onUndo} disabled={undoStackLength === 0}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] text-text-muted hover:text-text-primary hover:bg-ui-hover disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                <Undo2 className="w-3 h-3" />{undoStackLength > 0 ? undoStackLength : ''}
              </button>
              <button onClick={onRedo} disabled={redoStackLength === 0}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] text-text-muted hover:text-text-primary hover:bg-ui-hover disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                <Redo2 className="w-3 h-3" />{redoStackLength > 0 ? redoStackLength : ''}
              </button>
              <span className="flex-1" />
              <span className="text-[9px] text-text-muted">Ctrl+Z / Ctrl+Y</span>
            </div>
            <div className="space-y-1.5">
              {COLOR_CHANNELS.map(key => (
                <div key={key} className="flex items-center gap-1">
                  <div className="flex-1 min-w-0">
                    <ChannelEditor label={CHANNEL_LABELS[key]} color={manualColors ? manualColors[key] : skin[key]}
                      onChange={channelOnChange[key]} onEditStart={channelOnEditStart[key]}
                      onReset={channelOnReset[key]} mode={mode} />
                  </div>
                  <button onClick={channelOnToggleLock[key]}
                    className={`shrink-0 p-1.5 rounded-md transition-colors ${lockedChannels[key] ? 'text-amber-400 bg-amber-400/10 hover:text-amber-300' : 'text-text-muted hover:text-text-secondary hover:bg-ui-hover'}`}>
                    {lockedChannels[key] ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  </button>
                </div>
              ))}
            </div>
            <button onClick={onResetManual}
              className="mt-3 w-full text-[10px] text-text-muted hover:text-text-secondary transition-colors py-1 border border-border-subtle rounded-lg hover:border-border-base">
              Reset to generated
            </button>
          </>
        )}
      </div>

      <BiasPanel bias={bias} onChange={onBiasChange} />

      <CommunityPanel
        communityStyleEnabled={communityStyleEnabled}
        onCommunityStyleChange={onCommunityStyleChange}
        onApplyBias={onBiasChange}
        onLoadSkin={onLoadSkin}
        onApplySuggestion={onApplySuggestion}
        insights={communityInsights}
        insightsLoading={communityInsightsLoading}
        insightsError={communityInsightsError}
        onRefreshInsights={onRefreshInsights}
      />

      <Suspense fallback={<div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4 text-xs text-text-muted">Loading render predictor…</div>}>
        <LazyRenderPredictor skin={skin} dinoIndex={dinoIndex} aestheticTarget={aestheticTarget}
          onAestheticChange={onAestheticChange} mode={mode} onModeChange={onModeChange} />
      </Suspense>
    </div>
  );
});
