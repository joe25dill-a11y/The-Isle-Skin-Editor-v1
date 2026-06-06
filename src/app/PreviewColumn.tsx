import { memo, type Dispatch, type SetStateAction } from 'react';
import {
  Shuffle, Grid3X3, Tag, ArrowLeftRight, Dna, X, Save, Download, Camera, Link, Copy, Loader2,
} from 'lucide-react';
import { DinoPreview, type PreviewBackground } from '../DinoPreview';
import { SkinImportSection } from '../SkinImportSection';
import { BatchCard, BatchCardSkeleton } from './BatchCard';
import type { IsleSkin, SkinMode } from '../skinGenerator';

export interface PreviewColumnProps {
  skin: IsleSkin;
  mode: SkinMode;
  dinoName: string;
  seed: number;
  isGlitch: boolean;
  aestheticHintsReady: boolean;
  showLabels: boolean;
  activePreset: string | null;
  colorMode: 'generated' | 'manual';
  previewBackground: PreviewBackground;
  shareLinkLoading: boolean;
  shareLinkNeedsSave: boolean;
  jsonStr: string;
  compareActive: boolean;
  batchCount: number;
  batchSeeds: number[];
  batchSkins: Map<number, IsleSkin>;
  batchLoading: boolean;
  isSupabaseConfigured: boolean;
  isDragging: boolean;
  showImport: boolean;
  showHexImport: boolean;
  importText: string;
  importError: string | null;
  hexImportText: string;
  hexImportError: string | null;
  onBackgroundChange: (bg: PreviewBackground) => void;
  onExport: (container: HTMLElement) => void;
  onToggleLabels: () => void;
  onCompare: () => void;
  onShowBreed: () => void;
  onClearCompare: () => void;
  onBatchCountChange: (n: number) => void;
  onGenerateBatch: () => void;
  onPickBatchSkin: (seed: number) => void;
  onShowSaveModal: () => void;
  onDownload: () => void;
  onShowPhotoUpload: () => void;
  onCopyLink: () => void;
  onCopyHex: () => void;
  onCopyCode: () => void;
  setIsDragging: Dispatch<SetStateAction<boolean>>;
  onDrop: (e: React.DragEvent) => void;
  setShowImport: Dispatch<SetStateAction<boolean>>;
  setShowHexImport: Dispatch<SetStateAction<boolean>>;
  setImportText: Dispatch<SetStateAction<string>>;
  setImportError: Dispatch<SetStateAction<string | null>>;
  setHexImportText: Dispatch<SetStateAction<string>>;
  setHexImportError: Dispatch<SetStateAction<string | null>>;
  onImportJson: () => void;
  onImportHex: () => void;
}

export const PreviewColumn = memo(function PreviewColumn({
  skin, mode, dinoName, seed, isGlitch, aestheticHintsReady, showLabels, activePreset, colorMode,
  previewBackground, shareLinkLoading, shareLinkNeedsSave, jsonStr, compareActive,
  batchCount, batchSeeds, batchSkins, batchLoading, isSupabaseConfigured, isDragging,
  showImport, showHexImport, importText, importError, hexImportText, hexImportError,
  onBackgroundChange, onExport, onToggleLabels, onCompare, onShowBreed, onClearCompare,
  onBatchCountChange, onGenerateBatch, onPickBatchSkin, onShowSaveModal, onDownload,
  onShowPhotoUpload, onCopyLink, onCopyHex, onCopyCode, setIsDragging, onDrop,
  setShowImport, setShowHexImport, setImportText, setImportError, setHexImportText,
  setHexImportError, onImportJson, onImportHex,
}: PreviewColumnProps) {
  return (
    <div className="space-y-4">
      <div className={`bg-surface-card/80 rounded-xl border p-6 ${isGlitch ? 'border-red-500/20' : 'border-border-subtle'}`}>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">Skin Preview</h2>
            {isGlitch && <span className="text-[10px] font-bold text-red-400 bg-red-400/10 px-2 py-0.5 rounded-full tracking-wider animate-pulse">GLITCHED</span>}
            {mode === 'albino' && <span className="text-[10px] font-bold text-text-secondary bg-ui-selected px-2 py-0.5 rounded-full tracking-wider">ALBINO</span>}
            {colorMode === 'manual' && !activePreset && <span className="text-[10px] font-bold text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded-full tracking-wider">MANUAL</span>}
            {activePreset && <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full tracking-wider">{activePreset.toUpperCase()}</span>}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onCompare}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors ${compareActive ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-ui-hover border-border-base text-text-secondary hover:text-amber-400 hover:border-amber-500/20'}`}>
              <ArrowLeftRight className="w-3 h-3" />{compareActive ? 'Show Compare' : 'Pin A'}
            </button>
            {compareActive && (
              <>
                <button onClick={onShowBreed}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs hover:bg-emerald-500/20 hover:border-emerald-400/50 transition-colors">
                  <Dna className="w-3 h-3" />Breed
                </button>
                <button onClick={onClearCompare}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg border border-border-base text-[10px] text-text-muted hover:text-red-400 hover:border-red-500/20 transition-colors">
                  <X className="w-3 h-3" />Clear
                </button>
              </>
            )}
            <button onClick={onToggleLabels}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors ${showLabels ? 'bg-teal-500/10 border-teal-500/30 text-teal-300' : 'bg-ui-hover border-border-base text-text-secondary hover:text-text-primary'}`}>
              <Tag className="w-3 h-3" />Labels
            </button>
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
            background={previewBackground} onBackgroundChange={onBackgroundChange} onExport={onExport}
            dinoName={dinoName} skinVariation={skin.SkinVariation} patternIndex={skin.PatternIndex}
          />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-text-muted">{dinoName}</span>
          <span className="text-xs font-mono text-text-muted">Seed: {seed}</span>
        </div>
      </div>

      <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Grid3X3 className="w-4 h-4 text-text-secondary" />
            <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">Batch Generate</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted">Count:</span>
            {[4, 6, 9, 12].map(n => (
              <button key={n} onClick={() => onBatchCountChange(n)}
                className={`w-7 h-7 rounded-md text-xs font-bold transition-colors ${batchCount === n ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'bg-ui-hover text-text-secondary hover:text-text-primary border border-border-subtle'}`}>
                {n}
              </button>
            ))}
            <button onClick={onGenerateBatch} disabled={batchLoading}
              className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-shadow ml-1 disabled:opacity-60">
              {batchLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Shuffle className="w-3.5 h-3.5" />}
              Roll {batchCount}
            </button>
          </div>
        </div>
        {batchSeeds.length > 0 ? (
          <div className={`grid gap-3 ${batchCount <= 4 ? 'grid-cols-2 sm:grid-cols-4' : batchCount <= 6 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3 sm:grid-cols-4'}`}>
            {batchSeeds.map(bSeed => {
              const bSkin = batchSkins.get(bSeed);
              if (!bSkin) {
                return batchLoading ? <BatchCardSkeleton key={bSeed} /> : null;
              }
              return (
                <BatchCard key={bSeed} bSeed={bSeed} bSkin={bSkin} mode={mode}
                  isSelected={bSeed === seed} onPick={onPickBatchSkin} />
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-text-muted text-sm">Roll multiple skins at once and click one to use it</div>
        )}
      </div>

      <SkinImportSection
        isDragging={isDragging} setIsDragging={setIsDragging} onDrop={onDrop}
        showImport={showImport} setShowImport={setShowImport}
        showHexImport={showHexImport} setShowHexImport={setShowHexImport}
        importText={importText} setImportText={setImportText}
        importError={importError} setImportError={setImportError}
        hexImportText={hexImportText} setHexImportText={setHexImportText}
        hexImportError={hexImportError} setHexImportError={setHexImportError}
        onImportJson={onImportJson} onImportHex={onImportHex}
      />

      <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">Skin Code</h2>
          <div className="flex gap-2 flex-wrap">
            <button onClick={onShowSaveModal} disabled={!isSupabaseConfigured}
              className={`flex items-center gap-1.5 bg-surface-inset border border-border-base rounded-lg px-3 py-1.5 text-xs text-text-secondary hover:text-emerald-400 hover:border-emerald-500/30 transition-colors ${!isSupabaseConfigured ? 'opacity-40 cursor-not-allowed' : ''}`}>
              <Save className="w-3.5 h-3.5" />Save
            </button>
            <button onClick={onDownload}
              className="flex items-center gap-1.5 bg-surface-inset border border-border-base rounded-lg px-3 py-1.5 text-xs text-text-secondary hover:text-teal-400 hover:border-teal-500/30 transition-colors">
              <Download className="w-3.5 h-3.5" />Download
            </button>
            <button onClick={onShowPhotoUpload} disabled={!isSupabaseConfigured}
              className={`flex items-center gap-1.5 bg-surface-inset border border-border-base rounded-lg px-3 py-1.5 text-xs text-text-secondary hover:text-teal-400 hover:border-teal-500/30 transition-colors ${!isSupabaseConfigured ? 'opacity-40 cursor-not-allowed' : ''}`}>
              <Camera className="w-3.5 h-3.5" />Photo
            </button>
            <button onClick={onCopyLink}
              className="flex items-center gap-1.5 bg-surface-inset border border-border-base rounded-lg px-3 py-1.5 text-xs text-text-secondary hover:text-cyan-400 hover:border-cyan-500/30 transition-colors">
              <Link className="w-3.5 h-3.5" />Share Link
            </button>
            <button onClick={onCopyHex}
              className="flex items-center gap-1.5 bg-surface-inset border border-border-base rounded-lg px-3 py-1.5 text-xs text-text-secondary hover:text-amber-400 hover:border-amber-500/30 transition-colors">
              <Copy className="w-3.5 h-3.5" />Copy Hex
            </button>
            <button onClick={onCopyCode}
              className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-lg px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-shadow">
              <Copy className="w-3.5 h-3.5" />Copy Skin Code
            </button>
          </div>
        </div>
        {shareLinkNeedsSave && (
          <p className="mt-2 text-[10px] text-amber-400/90 leading-snug">
            Share links only encode seed and settings — not manual color edits. Use <strong className="font-semibold">Save</strong> to share your exact skin.
          </p>
        )}
        <pre className="bg-surface-inset rounded-lg p-4 border border-border-subtle text-xs font-mono text-text-secondary overflow-x-auto leading-relaxed">{jsonStr}</pre>
      </div>
    </div>
  );
});
