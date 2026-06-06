import { useState, useCallback, memo, useRef } from 'react';
import { ColorRGBA, gameColorToCSS, isGlitchColor, SkinMode } from './skinGenerator';
import { ChevronDown, ChevronUp, RotateCcw, AlertTriangle, Copy, Check } from 'lucide-react';
import {
  channelMax,
  isOutOfNormalRange,
  gameColorToEditorHex,
  hexToGameColor,
  linearRgbCss,
  hasExtremeChannelValues,
  clampChannel,
} from './colorEditorUtils';

export type ChannelEditorChangeMeta = { skipUndo?: boolean };

interface ChannelEditorProps {
  label: string;
  color: ColorRGBA;
  onChange: (color: ColorRGBA, meta?: ChannelEditorChangeMeta) => void;
  onEditStart?: () => void;
  onReset?: () => void;
  mode?: SkinMode;
}

export const ChannelEditor = memo(function ChannelEditor({
  label, color, onChange, onEditStart, onReset, mode = 'normal',
}: ChannelEditorProps) {
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'visual' | 'raw'>('visual');
  const [copied, setCopied] = useState(false);
  const [rawDraft, setRawDraft] = useState<Partial<Record<keyof ColorRGBA, string>>>({});
  const editSessionRef = useRef(false);

  const maxVal = channelMax(mode);
  const previewCss = gameColorToCSS(color);
  const visualCss = linearRgbCss(color, maxVal);
  const glitch = isGlitchColor(color);
  const hasExtreme = hasExtremeChannelValues(color, mode);
  const editorHex = gameColorToEditorHex(color, maxVal);
  const sliderStep = mode === 'albino' ? 1 : 100;

  const beginEditSession = useCallback(() => {
    if (!editSessionRef.current) {
      editSessionRef.current = true;
      onEditStart?.();
    }
  }, [onEditStart]);

  const endEditSession = useCallback(() => {
    editSessionRef.current = false;
  }, []);

  const applyChange = useCallback((next: ColorRGBA, skipUndo = true) => {
    onChange(next, { skipUndo });
  }, [onChange]);

  const set = useCallback((key: keyof ColorRGBA, raw: string) => {
    beginEditSession();
    const v = parseFloat(raw);
    if (Number.isFinite(v)) applyChange({ ...color, [key]: v });
  }, [color, applyChange, beginEditSession]);

  const commitRaw = useCallback((key: keyof ColorRGBA) => {
    const raw = rawDraft[key];
    if (raw === undefined) return;
    const v = parseFloat(raw);
    if (Number.isFinite(v)) onChange({ ...color, [key]: v });
    setRawDraft(d => { const next = { ...d }; delete next[key]; return next; });
  }, [rawDraft, color, onChange]);

  const handleHexChange = useCallback((hex: string) => {
    beginEditSession();
    applyChange(hexToGameColor(hex, color, maxVal));
  }, [color, applyChange, beginEditSession, maxVal]);

  const handleCopy = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    const snippet = JSON.stringify({ R: color.R, G: color.G, B: color.B, A: color.A });
    let ok = false;
    try {
      await navigator.clipboard.writeText(snippet);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = snippet;
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch { /* ignore */ }
    }
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }, [color]);

  const toggleOpen = useCallback(() => setOpen(o => !o), []);

  return (
    <div className={`rounded-lg border transition-colors ${glitch ? 'border-red-500/20' : 'border-border-subtle'}`}>
      <div className="flex items-center gap-1">
        <button
          onClick={toggleOpen}
          className="flex-1 flex items-center gap-2 px-2.5 py-1.5 text-left min-w-0"
        >
          <div
            className="w-6 h-6 rounded shrink-0 border border-border-base"
            style={{ backgroundColor: previewCss }}
          />
          <span className="flex-1 text-xs font-medium text-text-secondary truncate">{label}</span>
          {glitch && (
            <span className="text-[10px] font-bold text-red-400 bg-red-400/10 px-1 rounded shrink-0">
              GLITCH
            </span>
          )}
          {open
            ? <ChevronUp className="w-3 h-3 text-text-muted shrink-0" />
            : <ChevronDown className="w-3 h-3 text-text-muted shrink-0" />}
        </button>
        <button
          onClick={handleCopy}
          title="Copy RGBA values"
          className="shrink-0 p-1.5 text-text-muted hover:text-text-secondary hover:bg-ui-hover rounded transition-colors mr-1"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
        </button>
      </div>

      {open && (
        <div className="px-2.5 pb-2.5 space-y-2">
          <div className="flex items-center gap-1">
            <div className="flex bg-surface-inset rounded-md p-0.5 gap-0.5 flex-1">
              <button
                onClick={() => setViewMode('visual')}
                className={`flex-1 text-[10px] py-1 rounded transition-colors font-medium ${viewMode === 'visual' ? 'bg-ui-selected text-text-soft' : 'text-text-muted hover:text-text-secondary'}`}
              >
                Visual
              </button>
              <button
                onClick={() => setViewMode('raw')}
                className={`flex-1 text-[10px] py-1 rounded transition-colors font-medium ${viewMode === 'raw' ? 'bg-ui-selected text-text-soft' : 'text-text-muted hover:text-text-secondary'}`}
              >
                Raw
              </button>
            </div>
            {onReset && (
              <button
                onClick={onReset}
                title="Reset to generated"
                className="p-1.5 rounded-md text-text-muted hover:text-text-secondary hover:bg-ui-hover transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>

          {viewMode === 'visual' ? (
            <div
              className="space-y-2"
              onPointerUp={endEditSession}
              onPointerLeave={endEditSession}
            >
              {hasExtreme && (
                <div className="flex items-start gap-1.5 text-[10px] text-amber-400/90 bg-amber-400/8 border border-amber-400/20 rounded-md px-2 py-1.5 leading-snug">
                  <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                  <span>
                    Visual sets standard {mode === 'albino' ? '0–9999' : '0–3000'} colors. Use Raw for exact glitch values.
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded border border-border-base shrink-0" style={{ backgroundColor: visualCss }} />
                <input
                  type="color"
                  value={editorHex}
                  onPointerDown={beginEditSession}
                  onChange={e => handleHexChange(e.target.value)}
                  className="flex-1 h-8 rounded border border-border-base bg-surface-inset cursor-pointer"
                />
                <span className="text-[10px] font-mono text-text-muted w-16 shrink-0">{editorHex}</span>
              </div>
              {(['R', 'G', 'B'] as (keyof ColorRGBA)[]).map(ch => (
                <div key={ch} className="flex items-center gap-2">
                  <span className="text-[10px] text-text-muted w-3 shrink-0">{ch}</span>
                  <input
                    type="range"
                    min={0}
                    max={maxVal}
                    step={sliderStep}
                    value={clampChannel(color[ch], maxVal)}
                    onPointerDown={beginEditSession}
                    onChange={e => set(ch, e.target.value)}
                    className="flex-1 accent-cyan-400 h-1.5"
                  />
                  <span className="text-[10px] font-mono text-text-muted w-10 text-right shrink-0">{color[ch]}</span>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-text-muted w-3 shrink-0">A</span>
                <input
                  type="range"
                  min={0}
                  max={maxVal}
                  step={sliderStep}
                  value={clampChannel(color.A, maxVal)}
                  onPointerDown={beginEditSession}
                  onChange={e => set('A', e.target.value)}
                  className="flex-1 accent-cyan-400 h-1.5"
                />
                <span className="text-[10px] font-mono text-text-muted w-10 text-right shrink-0">{color.A}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-1.5">
                {(['R', 'G', 'B', 'A'] as (keyof ColorRGBA)[]).map(ch => {
                  const outOfRange = isOutOfNormalRange(color[ch], mode);
                  const draft = rawDraft[ch];
                  return (
                    <div key={ch}>
                      <div className="text-[10px] text-text-muted mb-0.5 text-center">{ch}</div>
                      <input
                        type="number"
                        value={draft ?? color[ch]}
                        step={ch === 'A' ? 100 : 1}
                        onChange={e => setRawDraft(d => ({ ...d, [ch]: e.target.value }))}
                        onBlur={() => commitRaw(ch)}
                        onKeyDown={e => { if (e.key === 'Enter') commitRaw(ch); }}
                        className={`w-full bg-surface-inset border rounded px-1.5 py-1 text-xs font-mono focus:outline-none text-center transition-colors ${
                          outOfRange
                            ? 'border-amber-500/50 text-amber-300 focus:border-amber-400'
                            : 'border-border-base text-text-soft focus:border-cyan-500/50'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
              {hasExtreme && !glitch && mode !== 'albino' && (
                <div className="flex items-center gap-1.5 text-[10px] text-amber-400 bg-amber-400/8 border border-amber-400/20 rounded-md px-2 py-1">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  Values outside 0–3000 create glitch effects
                </div>
              )}
              <p className="text-[10px] text-text-faint">
                {mode === 'albino'
                  ? 'Albino range: 0–9999 per channel (all channels share tint).'
                  : mode === 'glitch'
                    ? 'Raw accepts any number — negatives and giga values included.'
                    : 'Normal range: 0–3000. Values outside this range create glitch effects.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
