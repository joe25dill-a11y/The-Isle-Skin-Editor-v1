import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState, useRef, useCallback, useEffect } from 'react';
import { GenerationBias, DEFAULT_BIAS } from './skinGenerator';

interface BiasPanelProps {
  bias: GenerationBias;
  onChange: (bias: GenerationBias) => void;
}

const THEMES: { label: string; description: string; bias: GenerationBias }[] = [
  { label: 'Dark',   description: 'Dim, deep tones',        bias: { brightness: 20, negativity: 60, saturation: 40 } },
  { label: 'Neon',   description: 'Bright, vivid colors',   bias: { brightness: 80, negativity: 30, saturation: 90 } },
  { label: 'Pastel', description: 'Soft, washed out',       bias: { brightness: 75, negativity: 10, saturation: 30 } },
  { label: 'Chaos',  description: 'Wild, unpredictable',    bias: { brightness: 50, negativity: 80, saturation: 70 } },
];

function getBrightnessDesc(v: number): string {
  if (v < 25) return 'Very dark, near-black colors';
  if (v < 45) return 'Dark, muted shades';
  if (v < 60) return 'Balanced mid-tones';
  if (v < 80) return 'Bright, lighter colors';
  return 'Very bright, near-white tones';
}

function getNegDesc(v: number): string {
  if (v < 20) return 'All normal, no glitch effects';
  if (v < 45) return 'Mostly normal, subtle glitches';
  if (v < 60) return 'Mix of normal and negative values';
  if (v < 80) return 'Frequent negative/glitch values';
  return 'Heavy glitch — expect wild results';
}

function getSatDesc(v: number): string {
  if (v < 20) return 'Near-grayscale, desaturated';
  if (v < 45) return 'Muted, low contrast';
  if (v < 60) return 'Natural color spread';
  if (v < 80) return 'Rich, saturated hues';
  return 'Maximum color variation per channel';
}

export function BiasPanel({ bias, onChange }: BiasPanelProps) {
  const [open, setOpen] = useState(false);
  const [localBias, setLocalBias] = useState<GenerationBias>(bias);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalBias(bias);
  }, [bias]);

  const set = useCallback((key: keyof GenerationBias, v: number) => {
    const next = { ...localBias, [key]: v };
    setLocalBias(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onChange(next), 80);
  }, [localBias, onChange]);

  const displayed = localBias;

  const sliders: { key: keyof GenerationBias; label: string; left: string; right: string; desc: (v: number) => string }[] = [
    { key: 'brightness', label: 'Brightness', left: 'Dark',   right: 'Bright',  desc: getBrightnessDesc },
    { key: 'negativity', label: 'Negativity',  left: 'Normal', right: 'Glitchy', desc: getNegDesc },
    { key: 'saturation', label: 'Saturation',  left: 'Muted',  right: 'Vivid',   desc: getSatDesc },
  ];

  return (
    <div className="bg-surface-card/80 rounded-xl border border-border-subtle">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <div>
          <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">Generation Bias</h2>
          {!open && <p className="text-[10px] text-text-faint mt-0.5">Shape the color ranges for random rolls</p>}
        </div>
        {open ? <ChevronUp className="w-3.5 h-3.5 text-text-muted shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-text-muted shrink-0" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4">
          <p className="text-[10px] text-text-muted leading-relaxed">
            App-only roll helpers — not pasted into game skin code. Brightness and saturation shape Normal mode colors;
            Negativity shapes how wild Glitch channel rolls are. Albino ignores these sliders.
          </p>

          {/* Theme quick-picks */}
          <div className="grid grid-cols-2 gap-1.5">
            {THEMES.map(t => (
              <button
                key={t.label}
                onClick={() => { setLocalBias(t.bias); onChange(t.bias); }}
                title={t.description}
                className="flex flex-col items-start px-2.5 py-2 rounded-lg border border-border-base text-text-secondary hover:text-text-on-surface hover:border-ui-ghost-border bg-surface-inset transition-colors"
              >
                <span className="text-xs font-semibold">{t.label}</span>
                <span className="text-[10px] text-text-faint">{t.description}</span>
              </button>
            ))}
          </div>

          {/* Sliders */}
          <div className="space-y-4">
            {sliders.map(({ key, label, left, right, desc }) => (
              <div key={key}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-text-secondary font-semibold">{label}</span>
                  <span className="text-[10px] font-mono text-text-muted">{displayed[key]}</span>
                </div>
                <input
                  type="range" min={0} max={100} step={1}
                  value={displayed[key]}
                  onChange={e => set(key, parseInt(e.target.value))}
                  className="w-full accent-cyan-400 h-1.5"
                />
                <div className="flex justify-between mt-0.5 mb-1">
                  <span className="text-[9px] text-text-faint">{left}</span>
                  <span className="text-[9px] text-text-faint">{right}</span>
                </div>
                <p className="text-[10px] text-text-muted italic">{desc(displayed[key])}</p>
              </div>
            ))}
          </div>

          <button
            onClick={() => { setLocalBias(DEFAULT_BIAS); onChange(DEFAULT_BIAS); }}
            className="w-full text-[10px] text-text-muted hover:text-text-secondary transition-colors py-1 border border-border-subtle rounded-lg hover:border-border-base"
          >
            Reset to defaults
          </button>
        </div>
      )}
    </div>
  );
}
