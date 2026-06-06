import { X, ArrowLeftRight } from 'lucide-react';
import { useEffect } from 'react';
import { IsleSkin, ColorRGBA, COLOR_CHANNELS, gameColorToCSS, CHANNEL_LABELS } from './skinGenerator';
import { MiniDinoPreview } from './DinoPreview';

interface ComparePanelProps {
  skinA: IsleSkin;
  skinB: IsleSkin;
  labelA: string;
  labelB: string;
  isGlitchA: boolean;
  isGlitchB: boolean;
  onClose: () => void;
  onSwap: () => void;
}

function colorEqual(a: ColorRGBA, b: ColorRGBA): boolean {
  return a.R === b.R && a.G === b.G && a.B === b.B && a.A === b.A;
}

export function ComparePanel({ skinA, skinB, labelA, labelB, isGlitchA, isGlitchB, onClose, onSwap }: ComparePanelProps) {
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
            <ArrowLeftRight className="w-4 h-4 text-cyan-400" />
            <h2 className="text-base font-bold text-white">Skin Compare</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onSwap}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-cyan-400 hover:border-cyan-500/30 transition-colors"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />Swap
            </button>
            <button onClick={onClose} className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {/* Preview row */}
          <div className="grid grid-cols-2 gap-5 mb-6">
            {[
              { skin: skinA, label: labelA, isGlitch: isGlitchA },
              { skin: skinB, label: labelB, isGlitch: isGlitchB },
            ].map(({ skin, label, isGlitch }, idx) => (
              <div key={idx} className={`bg-surface-card rounded-xl border p-4 ${idx === 0 ? 'border-cyan-500/30' : 'border-amber-500/30'}`}>
                <div className={`text-xs font-bold mb-3 tracking-wider ${idx === 0 ? 'text-cyan-400' : 'text-amber-400'}`}>
                  {idx === 0 ? 'SKIN A' : 'SKIN B'} — {label}
                </div>
                <MiniDinoPreview
                  bodyColor={skin.BodyColor}
                  flankColor={skin.FlankColor}
                  underbellyColor={skin.UnderbellyColor}
                  markingsColor={skin.MarkingsColor}
                  detail1Color={skin.Detail1Color}
                  eyesColor={skin.EyesColor}
                  displayColor={skin.MaleDisplayColor}
                  isGlitch={isGlitch}
                />
              </div>
            ))}
          </div>

          {/* Channel diff table */}
          <div className="bg-surface-card rounded-xl border border-border-subtle overflow-hidden">
            <div className="grid grid-cols-3 text-[10px] font-bold text-slate-400 tracking-widest uppercase px-4 py-2 border-b border-border-subtle bg-surface-thead">
              <span>CHANNEL</span>
              <span className="text-center text-cyan-400/70">SKIN A</span>
              <span className="text-center text-amber-400/70">SKIN B</span>
            </div>
            <div className="divide-y divide-border-subtle">
              {COLOR_CHANNELS.map(key => {
                const colA = skinA[key];
                const colB = skinB[key];
                const changed = !colorEqual(colA, colB);
                const cssA = gameColorToCSS(colA);
                const cssB = gameColorToCSS(colB);
                return (
                  <div
                    key={key}
                    className={`grid grid-cols-3 items-center px-4 py-2.5 transition-colors ${changed ? 'bg-amber-400/5' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-200 font-medium">{CHANNEL_LABELS[key]}</span>
                      {changed && (
                        <span className="text-[9px] font-bold text-amber-400 bg-amber-400/10 px-1.5 rounded tracking-wider">DIFF</span>
                      )}
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-6 h-6 rounded border border-white/15" style={{ backgroundColor: cssA }} />
                      <span className="text-[10px] font-mono text-slate-400 hidden sm:block">{cssA.slice(0, 20)}</span>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-6 h-6 rounded border border-white/15" style={{ backgroundColor: cssB }} />
                      <span className="text-[10px] font-mono text-slate-400 hidden sm:block">{cssB.slice(0, 20)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary */}
          <div className="mt-4 text-center">
            {(() => {
              const diffs = COLOR_CHANNELS.filter(k => !colorEqual(skinA[k], skinB[k])).length;
              return diffs === 0
                ? <p className="text-xs text-emerald-400">Skins are identical across all channels.</p>
                : <p className="text-xs text-slate-400"><span className="text-amber-400 font-bold">{diffs}</span> channel{diffs !== 1 ? 's' : ''} differ between these skins.</p>;
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
