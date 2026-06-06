import { Skull, Sparkles, Zap } from 'lucide-react';
import type { SkinMode } from '../skinGenerator';

export function editorModeIcon(mode: SkinMode) {
  return mode === 'glitch' ? <Skull className="w-4 h-4" /> :
    mode === 'albino' ? <Sparkles className="w-4 h-4" /> : <Zap className="w-4 h-4" />;
}
