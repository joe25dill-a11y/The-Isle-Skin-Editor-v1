import { useState, useCallback, useEffect } from 'react';
import { X, Dna, RefreshCw, Check } from 'lucide-react';
import {
  IsleSkin,
  COLOR_CHANNELS,
  gameColorToCSS,
  breedSkins,
  BreedResult,
  CHANNEL_LABELS,
} from './skinGenerator';
import { MiniDinoPreview } from './DinoPreview';

interface BreedPanelProps {
  parentA: IsleSkin;
  parentB: IsleSkin;
  labelA: string;
  labelB: string;
  isGlitchA: boolean;
  isGlitchB: boolean;
  onApply: (baby: IsleSkin) => void;
  onClose: () => void;
}

function randomBreedSeed(): number {
  return Math.floor(Math.random() * 2147483647);
}

function generateNest(parentA: IsleSkin, parentB: IsleSkin, count: number): BreedResult[] {
  return Array.from({ length: count }, () => breedSkins(parentA, parentB, randomBreedSeed()));
}

export function BreedPanel({
  parentA,
  parentB,
  labelA,
  labelB,
  isGlitchA,
  isGlitchB,
  onApply,
  onClose,
}: BreedPanelProps) {
  const [nest, setNest] = useState<BreedResult[]>(() => generateNest(parentA, parentB, 6));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [applied, setApplied] = useState(false);

  const rerollNest = useCallback(() => {
    setNest(generateNest(parentA, parentB, 6));
    setSelectedIdx(0);
    setApplied(false);
  }, [parentA, parentB]);

  const rerollOne = useCallback(() => {
    setNest(prev => {
      const next = [...prev];
      next[selectedIdx] = breedSkins(parentA, parentB, randomBreedSeed());
      return next;
    });
    setApplied(false);
  }, [parentA, parentB, selectedIdx]);

  const selected = nest[selectedIdx];

  const handleApply = () => {
    onApply(selected.skin);
    setApplied(true);
  };

  const isGlitchBaby = COLOR_CHANNELS.some(k => {
    const c = selected.skin[k];
    return [c.R, c.G, c.B, c.A].some(v => v < 0 || v > 9999);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-surface-overlay/90 backdrop-blur-sm flex items-stretch justify-center p-3 sm:p-5" onClick={onClose}>
      <div
        className="flex flex-col w-full max-w-5xl bg-surface-header border border-border-base rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-base shrink-0">
          <div className="flex items-center gap-3">
            <Dna className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-bold text-white">Baby Simulator</h2>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full tracking-wider">GENETICS</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={rerollNest}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-emerald-400 hover:border-emerald-500/30 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />New Nest
            </button>
            <button
              onClick={handleApply}
              disabled={applied}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                applied
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 cursor-default'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400/50'
              }`}
            >
              {applied ? <><Check className="w-3.5 h-3.5" />Applied</> : 'Apply Baby'}
            </button>
            <button onClick={onClose} className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">

          {/* Parents row */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { skin: parentA, label: labelA, isGlitch: isGlitchA, accent: 'cyan' },
              { skin: parentB, label: labelB, isGlitch: isGlitchB, accent: 'amber' },
            ].map(({ skin, label, isGlitch, accent }, idx) => (
              <div key={idx} className={`bg-surface-card rounded-xl border p-4 ${accent === 'cyan' ? 'border-cyan-500/30' : 'border-amber-500/30'}`}>
                <div className={`text-[10px] font-bold mb-2 tracking-wider ${accent === 'cyan' ? 'text-cyan-400' : 'text-amber-400'}`}>
                  PARENT {idx === 0 ? 'A' : 'B'} — {label}
                </div>
                <MiniDinoPreview
                  bodyColor={skin.BodyColor} flankColor={skin.FlankColor}
                  underbellyColor={skin.UnderbellyColor} markingsColor={skin.MarkingsColor}
                  detail1Color={skin.Detail1Color} eyesColor={skin.EyesColor}
                  displayColor={skin.MaleDisplayColor} isGlitch={isGlitch}
                />
              </div>
            ))}
          </div>

          {/* Nest row */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold text-slate-400 tracking-widest uppercase">Nest — {nest.length} babies</p>
              <p className="text-[10px] text-slate-500">Each channel is independently inherited from one parent</p>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {nest.map((result, i) => {
                const isGlitch = COLOR_CHANNELS.some(k => {
                  const c = result.skin[k];
                  return [c.R, c.G, c.B, c.A].some(v => v < 0 || v > 9999);
                });
                return (
                  <button
                    key={`${result.skin.BodyColor.R}-${i}`}
                    onClick={() => { setSelectedIdx(i); setApplied(false); }}
                    className={`rounded-xl border p-2 transition-all ${
                      selectedIdx === i
                        ? 'border-emerald-500/60 bg-emerald-500/10 shadow-lg shadow-emerald-500/10'
                        : 'border-white/10 bg-surface-card hover:border-white/25 hover:bg-white/5'
                    }`}
                  >
                    <div className="text-[9px] font-bold text-slate-400 mb-1 text-center">#{i + 1}</div>
                    <MiniDinoPreview
                      bodyColor={result.skin.BodyColor} flankColor={result.skin.FlankColor}
                      underbellyColor={result.skin.UnderbellyColor} markingsColor={result.skin.MarkingsColor}
                      detail1Color={result.skin.Detail1Color} eyesColor={result.skin.EyesColor}
                      displayColor={result.skin.MaleDisplayColor} isGlitch={isGlitch}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected baby detail */}
          <div className="bg-surface-card rounded-xl border border-emerald-500/20 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 bg-surface-thead">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-400 tracking-wider">BABY #{selectedIdx + 1}</span>
                {isGlitchBaby && (
                  <span className="text-[9px] font-bold text-red-400 bg-red-400/10 px-1.5 rounded tracking-wider animate-pulse">GLITCHED</span>
                )}
              </div>
              <button
                onClick={rerollOne}
                className="flex items-center gap-1.5 text-[10px] text-slate-400 hover:text-emerald-400 transition-colors"
              >
                <RefreshCw className="w-3 h-3" />Re-roll this baby
              </button>
            </div>

            {/* Inheritance breakdown */}
            <div className="divide-y divide-white/8">
              <div className="grid grid-cols-4 text-[10px] font-bold text-slate-400 tracking-widest uppercase px-4 py-2 bg-surface-thead">
                <span>CHANNEL</span>
                <span className="text-center text-cyan-400/70">PARENT A</span>
                <span className="text-center text-amber-400/70">PARENT B</span>
                <span className="text-center text-emerald-400/70">BABY</span>
              </div>
              {COLOR_CHANNELS.map(key => {
                const from = selected.inheritance[key];
                const cssA = gameColorToCSS(parentA[key]);
                const cssB = gameColorToCSS(parentB[key]);
                const cssBaby = gameColorToCSS(selected.skin[key]);
                return (
                  <div key={key} className={`grid grid-cols-4 items-center px-4 py-2.5 ${from === 'A' ? 'bg-cyan-500/5' : 'bg-amber-500/5'}`}>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-200 font-medium">{CHANNEL_LABELS[key]}</span>
                      <span className={`text-[9px] font-bold px-1.5 rounded tracking-wider ${from === 'A' ? 'text-cyan-400 bg-cyan-400/15' : 'text-amber-400 bg-amber-400/15'}`}>
                        {from}
                      </span>
                    </div>
                    <div className="flex justify-center">
                      <div className={`w-6 h-6 rounded border ${from === 'A' ? 'border-cyan-500/40 ring-1 ring-cyan-400/30' : 'border-white/15 opacity-40'}`} style={{ backgroundColor: cssA }} />
                    </div>
                    <div className="flex justify-center">
                      <div className={`w-6 h-6 rounded border ${from === 'B' ? 'border-amber-500/40 ring-1 ring-amber-400/30' : 'border-white/15 opacity-40'}`} style={{ backgroundColor: cssB }} />
                    </div>
                    <div className="flex justify-center">
                      <div className="w-6 h-6 rounded border border-emerald-500/30" style={{ backgroundColor: cssBaby }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Inheritance summary */}
            <div className="px-4 py-3 border-t border-white/8 flex items-center justify-between bg-surface-thead">
              {(() => {
                const fromA = COLOR_CHANNELS.filter(k => selected.inheritance[k] === 'A').length;
                const fromB = COLOR_CHANNELS.length - fromA;
                return (
                  <p className="text-[11px] text-slate-400">
                    <span className="text-cyan-400 font-bold">{fromA}</span> channels from Parent A,{' '}
                    <span className="text-amber-400 font-bold">{fromB}</span> channels from Parent B
                  </p>
                );
              })()}
              <button
                onClick={handleApply}
                disabled={applied}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  applied
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 cursor-default'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400/50'
                }`}
              >
                {applied ? <><Check className="w-3.5 h-3.5 mr-1" />Applied</> : 'Apply as Current Skin'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
