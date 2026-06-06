import { useState, useMemo, memo, useCallback } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Eye, Zap, ArrowRight } from 'lucide-react';
import { IsleSkin, ColorChannelKey, DINO_OPTIONS, SkinMode } from './skinGenerator';
import { predictRenderResult, AESTHETIC_TEMPLATES, GLITCH_AESTHETIC_TARGETS, RuleScope, classifyValue } from './colorKnowledge';
import type { AestheticTarget } from './aestheticTypes';
import { skinMatchesCanonicalPreset } from './aestheticPresets';

const CHANNEL_LABELS: Record<ColorChannelKey, string> = {
  MaleDisplayColor: 'Display',
  MarkingsColor: 'Markings',
  BodyColor: 'Body',
  FlankColor: 'Flank',
  UnderbellyColor: 'Underbelly',
  Detail1Color: 'Detail',
  EyesColor: 'Eyes',
};

const TIER_COLORS: Record<string, string> = {
  giga_negative: 'text-text-faint',
  deep_negative: 'text-text-muted',
  standard_negative: 'text-text-secondary',
  zero: 'text-text-faint',
  normalized: 'text-teal-400',
  normal_vivid: 'text-cyan-400',
  extreme_high: 'text-amber-400',
  giga_positive: 'text-orange-400',
  unknown: 'text-text-muted',
};

const TIER_LABELS: Record<string, string> = {
  giga_negative: 'VOID',
  deep_negative: 'DARK',
  standard_negative: 'NEG',
  zero: 'OFF',
  normalized: 'REAL',
  normal_vivid: 'VIVID',
  extreme_high: 'BRIGHT',
  giga_positive: 'SPARK',
  unknown: '?',
};

const CHANNEL_KEYS: ColorChannelKey[] = [
  'MaleDisplayColor', 'MarkingsColor', 'BodyColor',
  'FlankColor', 'UnderbellyColor', 'Detail1Color', 'EyesColor',
];

const TierBadge = memo(function TierBadge({ value }: { value: number }) {
  const tier = classifyValue(value);
  return (
    <span className={`text-[9px] font-bold tracking-wider ${TIER_COLORS[tier] ?? 'text-text-muted'}`}>
      {TIER_LABELS[tier] ?? '?'}
    </span>
  );
});

interface ChannelRowProps {
  label: string;
  colorKey: ColorChannelKey;
  skin: IsleSkin;
  channelPrediction: ReturnType<typeof predictRenderResult>['channels'][number] | undefined;
  expanded: boolean;
  onToggle: () => void;
}

const ChannelRow = memo(function ChannelRow({ label, colorKey, skin, channelPrediction, expanded, onToggle }: ChannelRowProps) {
  const color = skin[colorKey];
  const hasWarning = (channelPrediction?.warnings.length ?? 0) > 0;

  return (
    <div className={`rounded-lg border transition-colors ${hasWarning ? 'border-amber-500/20 bg-amber-500/3' : 'border-border-subtle bg-ui-hover'}`}>
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-3 py-2 text-left"
      >
        <span className="text-xs text-text-secondary font-medium w-20 shrink-0">{label}</span>
        <div className="flex items-center gap-1 flex-1 min-w-0">
          <TierBadge value={color.R} />
          <span className="text-text-faint text-[9px]">R</span>
          <TierBadge value={color.G} />
          <span className="text-text-faint text-[9px]">G</span>
          <TierBadge value={color.B} />
          <span className="text-text-faint text-[9px]">B</span>
          <TierBadge value={color.A} />
          <span className="text-text-faint text-[9px]">A</span>
        </div>
        {hasWarning && <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />}
        {expanded ? <ChevronUp className="w-3 h-3 text-text-muted shrink-0" /> : <ChevronDown className="w-3 h-3 text-text-muted shrink-0" />}
      </button>
      {expanded && channelPrediction && (
        <div className="px-3 pb-3 space-y-2">
          <div className="grid grid-cols-4 gap-1 mb-2">
            {(['R', 'G', 'B', 'A'] as const).map(comp => (
              <div key={comp} className="bg-surface-inset rounded px-1.5 py-1 text-center">
                <div className="text-[9px] text-text-muted mb-0.5">{comp}</div>
                <div className="font-mono text-[9px] text-text-secondary truncate">
                  {Math.abs(color[comp]) >= 1000000
                    ? (color[comp] > 0 ? '+' : '') + (color[comp] / 1e6).toFixed(0) + 'M'
                    : color[comp].toFixed(color[comp] % 1 !== 0 ? 3 : 0)}
                </div>
                <TierBadge value={color[comp]} />
              </div>
            ))}
          </div>
          <div className="text-[10px] text-text-secondary leading-relaxed">
            <span className="text-text-muted">Renders as: </span>
            {channelPrediction.visualResult}
          </div>
          {channelPrediction.warnings.map(w => (
            <div key={w} className="flex items-start gap-1.5 bg-amber-500/8 border border-amber-500/20 rounded-md px-2 py-1.5">
              <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
              <span className="text-[10px] text-amber-300 leading-snug">{w}</span>
            </div>
          ))}
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-text-muted">Confidence:</span>
            <span className={`text-[9px] font-bold ${channelPrediction.confidence === 'confirmed' ? 'text-teal-500' : 'text-text-muted'}`}>
              {channelPrediction.confidence === 'confirmed' ? 'Confirmed from logs' : 'Estimated from range rules'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
});

interface AestheticPickerProps {
  skin: IsleSkin;
  selected: AestheticTarget | null;
  onSelect: (t: AestheticTarget | null) => void;
  mode: SkinMode;
}

const AestheticPicker = memo(function AestheticPicker({ skin, selected, onSelect, mode }: AestheticPickerProps) {
  const templates = useMemo(
    () => mode === 'glitch' ? GLITCH_AESTHETIC_TARGETS : AESTHETIC_TEMPLATES,
    [mode]
  );

  const detail = useMemo(
    () => selected ? templates.find(t => t.name === selected) ?? AESTHETIC_TEMPLATES.find(t => t.name === selected) ?? null : null,
    [selected, templates]
  );

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1">
        {templates.map(t => {
          const active = selected === t.name;
          return (
            <button
              key={t.name}
              onClick={() => onSelect(active ? null : t.name)}
              title={t.description}
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border transition-colors ${
                active
                  ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                  : 'bg-ui-hover border-ui-ghost-border text-text-muted hover:text-text-secondary hover:border-ui-strong-border'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {detail && (
        <div className="bg-surface-inset border border-border-subtle rounded-lg p-2.5 space-y-1.5">
          <p className="text-[10px] text-text-secondary leading-relaxed">{detail.description}</p>
          <div className="flex flex-wrap gap-1">
            {detail.tags.map(tag => (
              <span key={tag} className="text-[9px] bg-ui-hover border border-ui-ghost-border text-text-muted px-1.5 py-0.5 rounded uppercase tracking-wider">
                {tag}
              </span>
            ))}
          </div>
          {detail.bestSpecies && (
            <p className="text-[9px] text-teal-500">Best on: {detail.bestSpecies.join(', ')}</p>
          )}
          {detail.avoidSpecies && (
            <p className="text-[9px] text-amber-500">Avoid: {detail.avoidSpecies.join(', ')}</p>
          )}
          {detail.patternSuggestion && (
            <p className="text-[9px] text-text-muted">
              Suggested: SkinVariation {detail.patternSuggestion.skinVariation}, PatternIndex {detail.patternSuggestion.patternIndex}
            </p>
          )}
          {selected && skinMatchesCanonicalPreset(skin, selected) && (
            <p className="text-[9px] text-teal-400 font-semibold">Exact sidebar capture loaded.</p>
          )}
        </div>
      )}
    </div>
  );
});

interface Props {
  skin: IsleSkin;
  dinoIndex: number;
  aestheticTarget: AestheticTarget | null;
  onAestheticChange: (t: AestheticTarget | null) => void;
  mode: SkinMode;
  onModeChange: (m: SkinMode) => void;
}

export const RenderPredictor = memo(function RenderPredictor({
  skin, dinoIndex, aestheticTarget, onAestheticChange, mode, onModeChange,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [expandedChannel, setExpandedChannel] = useState<ColorChannelKey | null>(null);
  const [tab, setTab] = useState<'prediction' | 'aesthetic'>('prediction');

  const species = DINO_OPTIONS[dinoIndex] as RuleScope;

  const prediction = useMemo(
    () => predictRenderResult(skin as IsleSkin & { SkinVariation: number; PatternIndex: number }, species),
    [skin, species]
  );

  const warningCount = useMemo(
    () => prediction.channels.reduce((n, c) => n + c.warnings.length, 0),
    [prediction]
  );

  const toggleChannel = useCallback((key: ColorChannelKey) => {
    setExpandedChannel(v => v === key ? null : key);
  }, []);

  const channelPredictions = useMemo(
    () => Object.fromEntries(prediction.channels.map(c => [c.channel, c])) as Record<ColorChannelKey, typeof prediction.channels[number]>,
    [prediction]
  );

  const aestheticLabel = useMemo(
    () => aestheticTarget ? AESTHETIC_TEMPLATES.find(t => t.name === aestheticTarget)?.label : null,
    [aestheticTarget]
  );

  const referenceLoaded = useMemo(
    () => aestheticTarget != null && skinMatchesCanonicalPreset(skin, aestheticTarget),
    [skin, aestheticTarget]
  );

  return (
    <div className="bg-surface-card/80 rounded-xl border border-border-subtle">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-teal-400" />
          <span className="text-xs font-bold text-text-muted tracking-widest uppercase">Render Intelligence</span>
          {warningCount > 0 && (
            <span className="flex items-center gap-1 bg-amber-500/15 border border-amber-500/25 text-amber-400 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              <AlertTriangle className="w-2.5 h-2.5" />{warningCount}
            </span>
          )}
          {aestheticLabel && (
            <span className="bg-cyan-500/15 border border-cyan-500/25 text-cyan-400 text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-1">
              <Zap className="w-2.5 h-2.5" />
              {aestheticLabel}
            </span>
          )}
          {referenceLoaded && (
            <span className="bg-teal-500/15 border border-teal-500/25 text-teal-400 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              Reference loaded
            </span>
          )}
        </div>
        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-text-muted" /> : <ChevronDown className="w-3.5 h-3.5 text-text-muted" />}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-border-subtle pt-3">
          <div className="flex items-center gap-1 bg-surface-inset rounded-lg p-1">
            <button
              onClick={() => setTab('prediction')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors ${tab === 'prediction' ? 'bg-ui-selected text-text-soft' : 'text-text-muted hover:text-text-secondary'}`}
            >
              <Eye className="w-3 h-3" />Prediction
            </button>
            <button
              onClick={() => setTab('aesthetic')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors ${tab === 'aesthetic' ? 'bg-cyan-500/20 text-cyan-300' : 'text-text-muted hover:text-text-secondary'}`}
            >
              <Zap className="w-3 h-3" />Targets
            </button>
          </div>

          {tab === 'prediction' && (
            <div className="space-y-2">
              <div className="bg-surface-inset border border-border-subtle rounded-lg p-3 space-y-2">
                <div className="text-[10px] text-text-secondary leading-relaxed">{prediction.overallEffect}</div>
                {prediction.aestheticTags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {prediction.aestheticTags.map(tag => (
                      <span key={tag} className="text-[9px] bg-ui-hover border border-ui-ghost-border text-text-muted px-1.5 py-0.5 rounded uppercase tracking-wider">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="text-[9px] text-text-muted">Species: {species}</div>
              </div>

              <p className="text-[10px] text-text-muted">Click a channel to see render analysis:</p>
              <div className="space-y-1">
                {CHANNEL_KEYS.map(key => (
                  <ChannelRow
                    key={key}
                    label={CHANNEL_LABELS[key]}
                    colorKey={key}
                    skin={skin}
                    channelPrediction={channelPredictions[key]}
                    expanded={expandedChannel === key}
                    onToggle={() => toggleChannel(key)}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'aesthetic' && (
            <div className="space-y-3">
              <p className="text-[10px] text-text-muted leading-relaxed">
                {mode === 'glitch'
                  ? <>Pick a target to <span className="text-cyan-400/90">apply immediately</span>. Reference captures load exact colors; other targets roll guided variants. Use <span className="text-text-secondary">New colors</span> beside seed to re-roll while keeping layout.</>
                  : <>Select a target to apply on <span className="text-text-secondary">{species}</span>. Glitch targets switch to glitch mode automatically.</>}
              </p>
              {(() => {
                const selectedTemplate = aestheticTarget
                  ? AESTHETIC_TEMPLATES.find(t => t.name === aestheticTarget)
                  : null;
                const requiredMode = selectedTemplate?.requiredMode as string | undefined;
                const modeMismatch = requiredMode && requiredMode !== 'any' && mode !== requiredMode;
                if (!modeMismatch || !requiredMode || requiredMode === 'any') return null;
                return (
                  <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                    <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                    <p className="text-[10px] text-amber-300 flex-1">
                      This target requires <span className="font-bold capitalize">{requiredMode}</span> mode. You are in <span className="font-bold capitalize">{mode}</span> mode.
                    </p>
                    <button
                      onClick={() => onModeChange(requiredMode as SkinMode)}
                      className="flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 rounded-md px-2 py-0.5 transition-colors shrink-0"
                    >
                      Switch <ArrowRight className="w-2.5 h-2.5" />
                    </button>
                  </div>
                );
              })()}
              <AestheticPicker
                skin={skin}
                selected={aestheticTarget}
                mode={mode}
                onSelect={onAestheticChange}
              />
              {(() => {
                const tmpl = aestheticTarget ? AESTHETIC_TEMPLATES.find(t => t.name === aestheticTarget) : null;
                if (!tmpl) return null;
                const dino = DINO_OPTIONS[dinoIndex];
                const avoid = tmpl.avoidSpecies?.includes(dino as typeof DINO_OPTIONS[number]);
                const notBest = tmpl.bestSpecies && !tmpl.bestSpecies.includes(dino as typeof DINO_OPTIONS[number]);
                if (!avoid && !notBest) return null;
                return (
                  <p className="text-[10px] text-amber-400/90 leading-snug">
                    {avoid ? `${tmpl.label} is not ideal for ${dino}.` : `${tmpl.label} works best on ${tmpl.bestSpecies?.join(', ')}.`}
                  </p>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
