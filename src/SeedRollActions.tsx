import { memo } from 'react';
import { Shuffle, ScanSearch, Layers } from 'lucide-react';
import type { AestheticTarget } from './aestheticTypes';
import { SkinMode } from './skinGenerator';

interface Props {
  seed: number;
  onSeedChange: (seed: number) => void;
  onRoll: () => void;
  onSimilar: () => void;
  onKeepLayout: () => void;
  lockedCount?: number;
  mode?: SkinMode;
  aestheticTarget?: AestheticTarget | null;
  showLabel?: boolean;
}

const segmentClass =
  'flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-1 min-w-0 transition-colors hover:bg-ui-hover text-text-muted hover:text-text-secondary';

export const SeedRollActions = memo(function SeedRollActions({
  seed,
  onSeedChange,
  onRoll,
  onSimilar,
  onKeepLayout,
  lockedCount = 0,
  mode = 'normal',
  aestheticTarget = null,
  showLabel = true,
}: Props) {
  const rollTitle =
    lockedCount > 0 ? `Re-roll (${lockedCount} channel${lockedCount !== 1 ? 's' : ''} locked)` : 'Random seed — new layout and colors';

  const nearbyTitle =
    mode === 'glitch'
      ? 'Seed ±100 from current — same SkinVariation / PatternIndex, subtle color shift'
      : 'Seed ±100 from current — pattern and colors may shift slightly';

  const layoutTitle =
    'Random seed — same SkinVariation / PatternIndex, bigger color change';

  const helperText =
    mode === 'glitch'
      ? aestheticTarget
        ? 'Target locks pattern — Roll / Nearby / New colors all keep layout and re-roll guided colors.'
        : 'Roll = all new. Nearby = subtle color shift, same pattern. New colors = bigger palette drift, same pattern.'
      : 'Roll = random seed. Nearby = seed ±100. New colors = new seed, same pattern only.';

  return (
    <div className="space-y-2">
      <input
        type="number"
        min={1}
        value={seed}
        onChange={e => onSeedChange(Math.max(1, parseInt(e.target.value, 10) || 1))}
        className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-sm text-text-primary font-mono focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors"
      />
      <div
        className="flex rounded-lg border border-border-base bg-surface-inset overflow-hidden divide-x divide-border-base"
        role="group"
        aria-label="Seed roll actions"
      >
        <button
          type="button"
          onClick={onRoll}
          title={rollTitle}
          className={segmentClass}
        >
          <Shuffle className="w-4 h-4 shrink-0" />
          {showLabel && <span className="text-[9px] font-semibold tracking-wide">Roll</span>}
        </button>
        <button
          type="button"
          onClick={onSimilar}
          title={nearbyTitle}
          className={segmentClass}
        >
          <ScanSearch className="w-4 h-4 shrink-0" />
          {showLabel && <span className="text-[9px] font-semibold tracking-wide">Nearby</span>}
        </button>
        <button
          type="button"
          onClick={onKeepLayout}
          title={layoutTitle}
          className={`${segmentClass} hover:text-cyan-400`}
        >
          <Layers className="w-4 h-4 shrink-0" />
          {showLabel && <span className="text-[9px] font-semibold tracking-wide text-cyan-500/80">New colors</span>}
        </button>
      </div>
      <p className="text-[10px] text-text-muted leading-snug">{helperText}</p>
      {lockedCount > 0 && (
        <p className="text-[10px] text-amber-400 -mt-1">
          {lockedCount} channel{lockedCount !== 1 ? 's' : ''} locked — all three rolls keep them
        </p>
      )}
    </div>
  );
});
