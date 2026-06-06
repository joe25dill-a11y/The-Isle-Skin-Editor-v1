import { useState, useEffect } from 'react';
import type { AestheticTarget } from '../aestheticTypes';
import type { AestheticColorHints, SkinMode } from '../skinGenerator';

export interface AestheticHintsState {
  hints: AestheticColorHints | null;
  /** False while colorKnowledge is loading for an active aesthetic target. */
  ready: boolean;
}

/** Lazily loads colorKnowledge only when an aesthetic target is active. */
export function useAestheticHints(aestheticTarget: AestheticTarget | null, mode: SkinMode): AestheticHintsState {
  const [hints, setHints] = useState<AestheticColorHints | null>(null);
  const [ready, setReady] = useState(!aestheticTarget);

  useEffect(() => {
    if (!aestheticTarget) {
      setHints(null);
      setReady(true);
      return;
    }
    setReady(false);
    let cancelled = false;
    import('../colorKnowledge').then(({ getAestheticTemplate }) => {
      if (cancelled) return;
      const tmpl = getAestheticTemplate(aestheticTarget);
      if (!tmpl || (tmpl.requiredMode !== 'any' && tmpl.requiredMode !== mode)) {
        setHints(null);
      } else {
        setHints({ channelHints: tmpl.channelHints, patternSuggestion: tmpl.patternSuggestion });
      }
      setReady(true);
    }).catch(() => {
      if (!cancelled) {
        setHints(null);
        setReady(true);
      }
    });
    return () => { cancelled = true; };
  }, [aestheticTarget, mode]);

  return { hints, ready };
}

/** Clear aesthetic target when mode becomes incompatible (lazy validation). */
export function useAestheticModeGuard(
  aestheticTarget: AestheticTarget | null,
  mode: SkinMode,
  onClear: () => void,
) {
  useEffect(() => {
    if (!aestheticTarget) return;
    let cancelled = false;
    import('../colorKnowledge').then(({ getAestheticTemplate }) => {
      if (cancelled) return;
      const tmpl = getAestheticTemplate(aestheticTarget);
      if (tmpl && tmpl.requiredMode !== 'any' && tmpl.requiredMode !== mode) {
        onClear();
      }
    });
    return () => { cancelled = true; };
  }, [mode, aestheticTarget, onClear]);
}
