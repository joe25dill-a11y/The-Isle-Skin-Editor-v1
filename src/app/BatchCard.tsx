import { memo } from 'react';
import { Check } from 'lucide-react';
import { MiniDinoPreview } from '../DinoPreview';
import { determineRarity, COLOR_CHANNELS, isGlitchColor, type SkinMode, type IsleSkin } from '../skinGenerator';

function skinIsGlitch(bSkin: IsleSkin, mode: SkinMode): boolean {
  return mode === 'glitch' || COLOR_CHANNELS.some(k => isGlitchColor(bSkin[k]));
}

interface BatchCardProps {
  bSeed: number;
  bSkin: IsleSkin;
  mode: SkinMode;
  isSelected: boolean;
  onPick: (seed: number) => void;
}

export const BatchCard = memo(function BatchCard({ bSeed, bSkin, mode, isSelected, onPick }: BatchCardProps) {
  const bRarity = determineRarity(bSkin, mode);
  const isGlitch = skinIsGlitch(bSkin, mode);
  return (
    <button
      onClick={() => onPick(bSeed)}
      className={`relative rounded-xl border p-2 text-left transition-all hover:scale-[1.02] ${isSelected ? 'border-cyan-500/50 bg-cyan-500/5' : 'border-border-subtle bg-surface-inset hover:border-ui-ghost-border'}`}
    >
      <MiniDinoPreview
        bodyColor={bSkin.BodyColor} flankColor={bSkin.FlankColor} underbellyColor={bSkin.UnderbellyColor}
        markingsColor={bSkin.MarkingsColor} detail1Color={bSkin.Detail1Color} eyesColor={bSkin.EyesColor}
        displayColor={bSkin.MaleDisplayColor} isGlitch={isGlitch}
      />
      <div className="flex items-center justify-between mt-1.5 px-0.5">
        <span className="text-[9px] font-mono text-text-muted truncate">{bSeed}</span>
        <span className="text-[9px] font-bold shrink-0" style={{ color: bRarity.color }}>{bRarity.name}</span>
      </div>
      {isSelected && (
        <div className="absolute top-1.5 right-1.5 w-4 h-4 bg-cyan-500 rounded-full flex items-center justify-center">
          <Check className="w-2.5 h-2.5 text-white" />
        </div>
      )}
    </button>
  );
});

export const BatchCardSkeleton = memo(function BatchCardSkeleton() {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-inset p-2 animate-pulse">
      <div className="aspect-[700/340] rounded-lg bg-ui-hover/60" />
      <div className="flex items-center justify-between mt-1.5 px-0.5">
        <div className="h-2.5 w-12 rounded bg-ui-hover/60" />
        <div className="h-2.5 w-8 rounded bg-ui-hover/60" />
      </div>
    </div>
  );
});
