import { memo, useMemo, useState } from 'react';
import {
  IsleSkin,
  HueVariant,
  HUE_VARIANTS,
  HueRemapProfile,
  remapSkinHue,
  isGlitchColor,
  COLOR_CHANNELS,
  detectHueVariant,
  CHANNEL_LABELS,
} from './skinGenerator';
import { MiniDinoPreview } from './DinoPreview';

const HueSwatchCard = memo(function HueSwatchCard({
  variant,
  sourceSkin,
  profile,
  active,
  suggested,
  onApply,
}: {
  variant: HueVariant;
  sourceSkin: IsleSkin;
  profile: HueRemapProfile;
  active: boolean;
  suggested?: boolean;
  onApply: (remapped: IsleSkin) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const remappedSkin = useMemo(
    () => (hovered || active) ? remapSkinHue(sourceSkin, variant, sourceSkin, profile) : null,
    [hovered, active, sourceSkin, variant, profile]
  );
  const isGlitch = remappedSkin ? COLOR_CHANNELS.some(k => isGlitchColor(remappedSkin[k])) : false;

  return (
    <button
      onClick={() => {
        const skin = remappedSkin ?? remapSkinHue(sourceSkin, variant, sourceSkin, profile);
        onApply(skin);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-colors ${
        active
          ? 'border-cyan-500/40 bg-cyan-500/10'
          : suggested
            ? 'border-amber-500/30 bg-amber-500/5 hover:border-amber-400/40'
            : 'border-border-subtle bg-ui-hover hover:border-ui-ghost-border hover:bg-ui-selected'
      }`}
    >
      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: variant.css }} />
      {remappedSkin ? (
        <MiniDinoPreview
          bodyColor={remappedSkin.BodyColor}
          flankColor={remappedSkin.FlankColor}
          underbellyColor={remappedSkin.UnderbellyColor}
          markingsColor={remappedSkin.MarkingsColor}
          detail1Color={remappedSkin.Detail1Color}
          eyesColor={remappedSkin.EyesColor}
          displayColor={remappedSkin.MaleDisplayColor}
          isGlitch={isGlitch}
        />
      ) : (
        <div className="w-8 h-8 rounded opacity-30" style={{ backgroundColor: variant.css }} />
      )}
      <span className={`text-[10px] font-semibold ${active ? 'text-cyan-300' : 'text-text-muted'}`}>
        {variant.name}
      </span>
    </button>
  );
});

interface Props {
  /** Original colors to remap from — keeps variants stable when switching between hues */
  baseSkin: IsleSkin;
  profile: HueRemapProfile;
  activeVariantName: string | null;
  onApply: (remapped: IsleSkin, variant: HueVariant) => void;
}

export const HueRemapPanel = memo(function HueRemapPanel({ baseSkin, profile, activeVariantName, onApply }: Props) {
  const suggested = useMemo(() => detectHueVariant(baseSkin), [baseSkin]);
  const isColoredBase = profile.id === 'colored_base';

  return (
    <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">Hue Variants</h2>
        <span className="text-[10px] text-text-faint">
          {isColoredBase ? 'Colored base' : 'Void spark'}
        </span>
      </div>
      <p className="text-[10px] text-text-muted leading-relaxed">
        {isColoredBase
          ? 'Locks the blue/base layer and swaps glitter hue on accent channels only.'
          : 'Rotates spark channels on void-base skins — black body stays, hue shifts on accents.'}
        {suggested && !activeVariantName && (
          <span className="text-amber-400"> Suggested: {suggested.name}.</span>
        )}
      </p>
      {isColoredBase && (
        <p className="text-[9px] text-text-faint leading-relaxed">
          Locked: {profile.locked.map(k => CHANNEL_LABELS[k]).join(', ')} ·
          Swaps: {profile.accent.map(k => CHANNEL_LABELS[k]).join(', ')}
        </p>
      )}
      <div className="grid grid-cols-6 gap-1.5">
        {HUE_VARIANTS.map(variant => (
          <HueSwatchCard
            key={variant.name}
            variant={variant}
            sourceSkin={baseSkin}
            profile={profile}
            active={activeVariantName === variant.name}
            suggested={!activeVariantName && suggested?.name === variant.name}
            onApply={remapped => onApply(remapped, variant)}
          />
        ))}
      </div>
    </div>
  );
});
