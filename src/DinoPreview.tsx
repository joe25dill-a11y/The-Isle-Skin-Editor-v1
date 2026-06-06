import { useState, useRef, useMemo, useEffect, memo, Suspense, lazy, useId } from 'react';
import { Maximize2, X, ImageDown, Trees, Droplets, Sun, Mountain, Box, Square } from 'lucide-react';
import { ColorRGBA, gameColorToCSS, isGlitchColor } from './skinGenerator';

const DinoPreview3D = lazy(() =>
  import('./DinoPreview3D').then(m => ({ default: m.DinoPreview3D }))
);

export type PreviewBackground = 'dark' | 'grass' | 'swamp' | 'desert' | 'night';

interface BgOption {
  id: PreviewBackground;
  label: string;
  icon: React.ReactNode;
  css: string;
}

const BG_OPTIONS: BgOption[] = [
  { id: 'dark',   label: 'Dark',   icon: <span className="w-3 h-3 rounded-full bg-slate-900 border border-white/20 inline-block" />, css: '#0a0e17' },
  { id: 'grass',  label: 'Grass',  icon: <Trees className="w-3 h-3" />,    css: 'linear-gradient(to bottom, #2d4a1e 0%, #3d6b28 60%, #4a7a30 100%)' },
  { id: 'swamp',  label: 'Swamp',  icon: <Droplets className="w-3 h-3" />, css: 'linear-gradient(to bottom, #1a2e1a 0%, #1e3a28 50%, #243d2c 100%)' },
  { id: 'desert', label: 'Desert', icon: <Sun className="w-3 h-3" />,      css: 'linear-gradient(to bottom, #8c6d3f 0%, #a67c50 50%, #c49060 100%)' },
  { id: 'night',  label: 'Night',  icon: <Mountain className="w-3 h-3" />, css: 'linear-gradient(to bottom, #050810 0%, #0a1020 60%, #0c1428 100%)' },
];

interface DinoPreviewProps {
  bodyColor: ColorRGBA;
  flankColor: ColorRGBA;
  underbellyColor: ColorRGBA;
  markingsColor: ColorRGBA;
  detail1Color: ColorRGBA;
  eyesColor: ColorRGBA;
  displayColor: ColorRGBA;
  isGlitch: boolean;
  showLabels?: boolean;
}

function DinoSVG({
  body, flank, underbelly, markings, detail, eyes, display, isGlitch, showLabels,
}: {
  body: string; flank: string; underbelly: string; markings: string;
  detail: string; eyes: string; display: string; isGlitch: boolean; showLabels: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const bodyGradId = `${uid}-bodyGrad`;
  const bellyGradId = `${uid}-bellyGrad`;
  const softShadowId = `${uid}-softShadow`;
  const spines = [0, 1, 2, 3, 4, 5, 6];

  return (
    <svg viewBox="0 0 700 360" className="w-full drop-shadow-2xl">
      <defs>
        <radialGradient id={bodyGradId} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor={body} stopOpacity="1" />
          <stop offset="100%" stopColor={body} stopOpacity="0.8" />
        </radialGradient>
        <radialGradient id={bellyGradId} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor={underbelly} stopOpacity="1" />
          <stop offset="100%" stopColor={underbelly} stopOpacity="0.7" />
        </radialGradient>
        <filter id={softShadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000" floodOpacity="0.5" />
        </filter>
      </defs>

      {/* Tail */}
      <path d="M 55 215 Q 30 200 18 178 Q 10 162 20 155 Q 32 150 48 168 Q 68 192 90 205 Z" fill={body} />
      <path d="M 55 218 Q 35 205 22 185 Q 28 190 45 205 Q 62 218 82 222 Z" fill={underbelly} opacity="0.85" />
      <path d="M 55 215 Q 35 198 20 162" stroke={markings} strokeWidth="5" fill="none" opacity="0.75" strokeLinecap="round" />
      <ellipse cx="19" cy="155" rx="7" ry="5" fill={detail} opacity="0.9" transform="rotate(-20, 19, 155)" />

      {/* Main body */}
      <ellipse cx="280" cy="205" rx="200" ry="95" fill={`url(#${bodyGradId})`} filter={`url(#${softShadowId})`} />

      {/* Underbelly */}
      <ellipse cx="265" cy="252" rx="175" ry="42" fill={`url(#${bellyGradId})`} opacity="0.92" />

      {/* Flank */}
      <ellipse cx="285" cy="185" rx="155" ry="48" fill={flank} opacity="0.72" />

      {/* Markings — dorsal stripe + spots */}
      <path d="M 90 185 Q 180 155 290 162 Q 360 155 420 130"
        stroke={markings} strokeWidth="9" fill="none" opacity="0.8" strokeLinecap="round" />
      <circle cx="160" cy="178" r="11" fill={markings} opacity="0.6" />
      <circle cx="210" cy="168" r="9" fill={markings} opacity="0.55" />
      <circle cx="270" cy="165" r="10" fill={markings} opacity="0.6" />
      <circle cx="325" cy="168" r="8" fill={markings} opacity="0.55" />
      <circle cx="370" cy="172" r="7" fill={markings} opacity="0.5" />

      {/* Detail spines */}
      {spines.map(i => {
        const x = 118 + i * 44;
        const baseY = 175 - Math.sin((i / 6) * Math.PI) * 28;
        const h = 16 + Math.sin((i / 6) * Math.PI) * 18;
        return (
          <path key={i}
            d={`M ${x - 6} ${baseY} L ${x} ${baseY - h} L ${x + 6} ${baseY} Z`}
            fill={detail} opacity="0.88" />
        );
      })}

      {/* Neck */}
      <path d="M 445 172 Q 500 128 528 95 Q 534 82 522 76 L 516 80 Q 492 112 438 165 Z" fill={body} />
      <path d="M 448 178 Q 502 138 530 102 Q 525 110 500 140 Q 470 168 442 182 Z" fill={underbelly} opacity="0.7" />
      <path d="M 520 78 Q 498 115 442 168" stroke={markings} strokeWidth="4" fill="none" opacity="0.6" strokeLinecap="round" />

      {/* Head */}
      <ellipse cx="546" cy="72" rx="52" ry="32" fill={body} filter={`url(#${softShadowId})`} />
      <ellipse cx="548" cy="88" rx="42" ry="16" fill={underbelly} opacity="0.75" />
      <path d="M 570 65 L 605 72 L 570 82 Q 580 74 570 65 Z" fill={detail} opacity="0.85" />

      {/* Display crest */}
      <path d="M 518 52 Q 524 32 538 40 Q 533 48 522 56 Z" fill={display} opacity="0.95" />
      <path d="M 528 48 Q 534 30 546 36 Q 540 44 530 52 Z" fill={display} opacity="0.85" />

      {/* Eye */}
      <circle cx="563" cy="64" r="9" fill={eyes} />
      <circle cx="563" cy="64" r="4.5" fill="#0a0e17" opacity="0.85" />
      <circle cx="565" cy="62" r="2" fill="white" opacity="0.6" />

      {/* Back legs */}
      <rect x="170" y="285" width="28" height="48" rx="9" fill={body} />
      <rect x="173" y="322" width="20" height="11" rx="4" fill={detail} opacity="0.75" />
      <rect x="210" y="288" width="28" height="42" rx="9" fill={body} opacity="0.85" />
      <rect x="213" y="318" width="20" height="11" rx="4" fill={detail} opacity="0.65" />

      {/* Front legs */}
      <rect x="355" y="285" width="26" height="50" rx="9" fill={body} />
      <rect x="358" y="324" width="18" height="11" rx="4" fill={detail} opacity="0.75" />
      <rect x="390" y="288" width="26" height="44" rx="9" fill={body} opacity="0.85" />
      <rect x="393" y="320" width="18" height="11" rx="4" fill={detail} opacity="0.65" />

      {/* Zone labels */}
      {showLabels && (
        <g className="pointer-events-none" style={{ fontFamily: 'monospace' }}>
          {/* Body */}
          <line x1="280" y1="195" x2="280" y2="140" stroke="white" strokeWidth="1" opacity="0.4" strokeDasharray="3,3" />
          <rect x="248" y="126" width="64" height="14" rx="3" fill="#0a0e17" opacity="0.75" />
          <text x="280" y="137" textAnchor="middle" fill="white" fontSize="10" opacity="0.9" fontWeight="600">BODY</text>

          {/* Flank */}
          <line x1="340" y1="182" x2="400" y2="148" stroke="white" strokeWidth="1" opacity="0.4" strokeDasharray="3,3" />
          <rect x="402" y="136" width="52" height="14" rx="3" fill="#0a0e17" opacity="0.75" />
          <text x="428" y="147" textAnchor="middle" fill="white" fontSize="10" opacity="0.9" fontWeight="600">FLANK</text>

          {/* Belly */}
          <line x1="200" y1="255" x2="120" y2="290" stroke="white" strokeWidth="1" opacity="0.4" strokeDasharray="3,3" />
          <rect x="70" y="288" width="50" height="14" rx="3" fill="#0a0e17" opacity="0.75" />
          <text x="95" y="299" textAnchor="middle" fill="white" fontSize="10" opacity="0.9" fontWeight="600">BELLY</text>

          {/* Markings */}
          <line x1="215" y1="168" x2="215" y2="130" stroke="white" strokeWidth="1" opacity="0.4" strokeDasharray="3,3" />
          <rect x="180" y="116" width="70" height="14" rx="3" fill="#0a0e17" opacity="0.75" />
          <text x="215" y="127" textAnchor="middle" fill="white" fontSize="10" opacity="0.9" fontWeight="600">MARKINGS</text>

          {/* Detail */}
          <line x1="250" y1="145" x2="250" y2="108" stroke="white" strokeWidth="1" opacity="0.4" strokeDasharray="3,3" />
          <rect x="220" y="94" width="60" height="14" rx="3" fill="#0a0e17" opacity="0.75" />
          <text x="250" y="105" textAnchor="middle" fill="white" fontSize="10" opacity="0.9" fontWeight="600">DETAIL</text>

          {/* Display */}
          <line x1="532" y1="42" x2="532" y2="18" stroke="white" strokeWidth="1" opacity="0.4" strokeDasharray="3,3" />
          <rect x="504" y="4" width="60" height="14" rx="3" fill="#0a0e17" opacity="0.75" />
          <text x="534" y="15" textAnchor="middle" fill="white" fontSize="10" opacity="0.9" fontWeight="600">DISPLAY</text>

          {/* Eyes */}
          <line x1="563" y1="55" x2="620" y2="40" stroke="white" strokeWidth="1" opacity="0.4" strokeDasharray="3,3" />
          <rect x="618" y="26" width="46" height="14" rx="3" fill="#0a0e17" opacity="0.75" />
          <text x="641" y="37" textAnchor="middle" fill="white" fontSize="10" opacity="0.9" fontWeight="600">EYES</text>
        </g>
      )}

      {/* Glitch scan lines */}
      {isGlitch && (
        <>
          <rect x="100" y="200" width="300" height="2.5" fill="#0ff" opacity="0.35">
            <animate attributeName="y" values="200;207;200" dur="0.7s" repeatCount="indefinite" />
          </rect>
          <rect x="80" y="230" width="260" height="1.5" fill="#f0f" opacity="0.25">
            <animate attributeName="y" values="230;224;230" dur="1.0s" repeatCount="indefinite" />
          </rect>
          <rect x="500" y="60" width="60" height="1.5" fill="#ff0" opacity="0.4">
            <animate attributeName="x" values="500;508;500" dur="0.5s" repeatCount="indefinite" />
          </rect>
        </>
      )}
    </svg>
  );
}

interface DinoPreviewExtendedProps extends DinoPreviewProps {
  onExport?: (container: HTMLElement) => void;
  background?: PreviewBackground;
  onBackgroundChange?: (bg: PreviewBackground) => void;
  dinoName?: string;
  skinVariation?: number;
  patternIndex?: number;
}

// Isolated so it never re-renders when the rest of DinoPreview updates
const GlitchOverlay = memo(function GlitchOverlay() {
  return (
    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
      <svg className="absolute inset-0 w-full h-full opacity-30">
        {Array.from({ length: 10 }).map((_, i) => (
          <line key={i} x1="0" y1={`${i * 10 + 5}%`} x2="100%" y2={`${i * 10 + 5}%`}
            stroke={i % 2 === 0 ? '#0ff' : '#f0f'} strokeWidth="1" opacity="0.4" />
        ))}
      </svg>
    </div>
  );
});

export const DinoPreview = memo(function DinoPreview({
  bodyColor, flankColor, underbellyColor, markingsColor,
  detail1Color, eyesColor, displayColor, isGlitch, showLabels = false, onExport,
  background = 'dark', onBackgroundChange, dinoName, skinVariation = 7, patternIndex = 0,
}: DinoPreviewExtendedProps) {
  const [fullscreen, setFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const svgRef = useRef<HTMLDivElement>(null);
  const activeBg = BG_OPTIONS.find(b => b.id === background) ?? BG_OPTIONS[0];

  const show3d = viewMode === '3d';

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFullscreen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  // Only recompute CSS strings when the raw color objects change
  const colors = useMemo(() => ({
    body: gameColorToCSS(bodyColor),
    flank: gameColorToCSS(flankColor),
    underbelly: gameColorToCSS(underbellyColor),
    markings: gameColorToCSS(markingsColor),
    detail: gameColorToCSS(detail1Color),
    eyes: gameColorToCSS(eyesColor),
    display: gameColorToCSS(displayColor),
  }), [bodyColor, flankColor, underbellyColor, markingsColor, detail1Color, eyesColor, displayColor]);

  const svgProps = useMemo(() => ({
    ...colors, isGlitch, showLabels,
  }), [colors, isGlitch, showLabels]);

  const swatches = useMemo(() => [
    { label: 'Body',     color: colors.body,       raw: bodyColor },
    { label: 'Flank',    color: colors.flank,       raw: flankColor },
    { label: 'Belly',    color: colors.underbelly,  raw: underbellyColor },
    { label: 'Markings', color: colors.markings,    raw: markingsColor },
    { label: 'Detail',   color: colors.detail,      raw: detail1Color },
    { label: 'Display',  color: colors.display,     raw: displayColor },
    { label: 'Eyes',     color: colors.eyes,        raw: eyesColor },
  ], [colors, bodyColor, flankColor, underbellyColor, markingsColor, detail1Color, displayColor, eyesColor]);

  return (
    <>
      {/* Fullscreen modal */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-50 bg-surface-overlay/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 gap-6"
          onClick={() => setFullscreen(false)}
        >
          <button
            className="absolute top-4 right-4 text-slate-400 hover:text-white bg-white/5 rounded-lg p-2 transition-colors"
            onClick={() => setFullscreen(false)}
            aria-label="Close fullscreen preview"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-full max-w-4xl" onClick={e => e.stopPropagation()}>
            <DinoSVG {...svgProps} showLabels={true} />
          </div>
          <div className="grid grid-cols-7 gap-3 w-full max-w-2xl">
            {swatches.map(({ label, color, raw }) => {
              const glitch = isGlitchColor(raw);
              return (
                <div key={label} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-full aspect-square rounded-xl border-2 shadow-lg ${glitch ? 'border-red-500/60' : 'border-white/10'}`}
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-xs text-slate-300 font-medium text-center">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Glitch ring — lightweight wrapper animation instead of pulsing the whole SVG */}
      <div className={`space-y-4 ${isGlitch ? 'ring-1 ring-red-500/20' : ''}`}>
        <div
          className="relative rounded-xl overflow-hidden"
          style={{ background: activeBg.css, minHeight: show3d ? '340px' : undefined }}
        >
          {isGlitch && viewMode === '2d' && <GlitchOverlay />}
          {onBackgroundChange && (
            <div className="absolute bottom-2 left-2 z-20 flex gap-1">
              {BG_OPTIONS.map(bg => (
                <button
                  key={bg.id}
                  onClick={() => onBackgroundChange(bg.id)}
                  title={bg.label}
                  aria-label={`${bg.label} background`}
                  aria-pressed={background === bg.id}
                  className={`flex items-center justify-center w-6 h-6 rounded-md border transition-all text-slate-300 ${background === bg.id ? 'border-white/60 bg-white/20 scale-110' : 'border-white/15 bg-black/30 hover:border-white/30 hover:bg-black/50'}`}
                >
                  {bg.icon}
                </button>
              ))}
            </div>
          )}
          <div className="absolute top-2 right-2 z-20 flex gap-1">
            {dinoName && (
              <button
                onClick={() => setViewMode(v => v === '2d' ? '3d' : '2d')}
                title={viewMode === '2d' ? 'Switch to 3D view' : 'Switch to 2D view'}
                aria-label={viewMode === '2d' ? 'Switch to 3D view' : 'Switch to 2D view'}
                aria-pressed={viewMode === '3d'}
                className={`bg-black/40 border rounded-lg p-1.5 transition-colors flex items-center gap-1 text-xs font-bold tracking-wider ${
                  viewMode === '3d'
                    ? 'border-cyan-500/60 text-cyan-400 bg-cyan-500/10'
                    : 'border-white/15 text-slate-300 hover:text-cyan-400 hover:border-cyan-500/30'
                }`}
              >
                {viewMode === '2d' ? <Box className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                <span>{viewMode === '2d' ? '3D' : '2D'}</span>
              </button>
            )}
            {onExport && (
              <button
                onClick={() => { if (svgRef.current) onExport(svgRef.current); }}
                className="bg-black/40 border border-white/15 rounded-lg p-1.5 text-slate-300 hover:text-teal-400 hover:border-teal-500/30 transition-colors"
                title="Export PNG"
                aria-label="Export PNG"
              >
                <ImageDown className="w-4 h-4" />
              </button>
            )}
            {viewMode === '2d' && (
            <button
              onClick={() => setFullscreen(true)}
              className="bg-black/40 border border-white/15 rounded-lg p-1.5 text-slate-300 hover:text-white hover:border-white/30 transition-colors"
              title="Fullscreen"
              aria-label="Fullscreen preview"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            )}
          </div>

          {/* 2D view — hidden when 3D active or fullscreen open (avoids duplicate SVG ids) */}
          {!fullscreen && (
          <div ref={svgRef} className="p-2" style={{ display: show3d ? 'none' : undefined }}>
            <DinoSVG {...svgProps} />
          </div>
          )}

          {/* 3D view — mounted only while active to avoid idle GPU use */}
          {show3d && dinoName && (
            <div style={{ height: '340px' }}>
              <Suspense fallback={
                <div className="flex items-center justify-center h-full">
                  <div className="relative w-48 h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="absolute inset-y-0 w-1/2 bg-cyan-500/60 rounded-full" style={{ animation: 'shimmer 1.2s ease-in-out infinite' }} />
                  </div>
                </div>
              }>
                <DinoPreview3D
                  dinoName={dinoName}
                  skinVariation={skinVariation}
                  patternIndex={patternIndex}
                  bodyColor={bodyColor}
                  flankColor={flankColor}
                  underbellyColor={underbellyColor}
                  markingsColor={markingsColor}
                  detail1Color={detail1Color}
                  eyesColor={eyesColor}
                  displayColor={displayColor}
                  background={background}
                  isGlitch={isGlitch}
                />
              </Suspense>
            </div>
          )}
        </div>

        {/* Color swatches */}
        <div className="grid grid-cols-7 gap-2">
          {swatches.map(({ label, color, raw }) => {
            const glitch = isGlitchColor(raw);
            return (
              <div key={label} className="flex flex-col items-center gap-1">
                <div
                  className={`w-full aspect-square rounded-lg border-2 shadow-lg ${glitch ? 'border-red-500/60 ring-1 ring-red-400/30' : 'border-white/10'}`}
                  style={{ backgroundColor: color }}
                >
                  {glitch && (
                    <div className="w-full h-full rounded-md opacity-40 bg-gradient-to-br from-cyan-400 to-red-500 mix-blend-overlay" />
                  )}
                </div>
                <span className="text-[10px] text-text-secondary font-medium text-center leading-tight">{label}</span>
                {glitch && <span className="text-[8px] font-bold text-red-400 tracking-wider">GLITCH</span>}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
});

interface ColorSwatchProps {
  label: string;
  color: ColorRGBA;
}

export const ColorSwatch = memo(function ColorSwatch({ label, color }: ColorSwatchProps) {
  const css = gameColorToCSS(color);
  const glitch = isGlitchColor(color);

  return (
    <div className="flex items-center gap-2 py-1">
      <div
        className={`w-8 h-8 rounded border shrink-0 ${glitch ? 'border-red-500/60 ring-1 ring-red-500/30' : 'border-white/10'}`}
        style={{ backgroundColor: css }}
      >
        {glitch && (
          <div className="w-full h-full rounded opacity-30 bg-gradient-to-br from-cyan-400 to-red-400 mix-blend-overlay" />
        )}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-text-secondary">{label}</span>
          {glitch && (
            <span className="text-[10px] font-bold tracking-wider text-red-400 bg-red-400/10 px-1 py-0.5 rounded">
              GLITCH
            </span>
          )}
        </div>
        <div className="text-[10px] font-mono text-text-muted">
          R:{color.R} G:{color.G} B:{color.B} A:{color.A}
        </div>
      </div>
    </div>
  );
});

// Mini preview used in batch/history panels
export const MiniDinoPreview = memo(function MiniDinoPreview({
  bodyColor, flankColor, underbellyColor, markingsColor,
  detail1Color, eyesColor, displayColor, isGlitch,
}: Omit<DinoPreviewProps, 'showLabels'>) {
  const body = gameColorToCSS(bodyColor);
  const flank = gameColorToCSS(flankColor);
  const underbelly = gameColorToCSS(underbellyColor);
  const markings = gameColorToCSS(markingsColor);
  const detail = gameColorToCSS(detail1Color);
  const eyes = gameColorToCSS(eyesColor);
  const display = gameColorToCSS(displayColor);

  return (
    <svg viewBox="0 0 700 340" className={`w-full drop-shadow-lg ${isGlitch ? 'animate-pulse' : ''}`}>
      <ellipse cx="55" cy="218" rx="38" ry="22" fill={body} />
      <ellipse cx="280" cy="205" rx="200" ry="95" fill={body} />
      <ellipse cx="265" cy="252" rx="175" ry="42" fill={underbelly} opacity="0.92" />
      <ellipse cx="285" cy="185" rx="155" ry="48" fill={flank} opacity="0.72" />
      <path d="M 90 185 Q 180 155 290 162 Q 360 155 420 130" stroke={markings} strokeWidth="9" fill="none" opacity="0.8" strokeLinecap="round" />
      {[0,1,2,3,4,5,6].map(i => {
        const x = 118 + i * 44;
        const baseY = 175 - Math.sin((i / 6) * Math.PI) * 28;
        const h = 16 + Math.sin((i / 6) * Math.PI) * 18;
        return <path key={i} d={`M ${x-6} ${baseY} L ${x} ${baseY-h} L ${x+6} ${baseY} Z`} fill={detail} opacity="0.88" />;
      })}
      <path d="M 445 172 Q 500 128 528 95 Q 534 82 522 76 L 516 80 Q 492 112 438 165 Z" fill={body} />
      <ellipse cx="546" cy="72" rx="52" ry="32" fill={body} />
      <ellipse cx="548" cy="88" rx="42" ry="16" fill={underbelly} opacity="0.75" />
      <path d="M 518 52 Q 524 32 538 40 Q 533 48 522 56 Z" fill={display} opacity="0.95" />
      <circle cx="563" cy="64" r="9" fill={eyes} />
      <circle cx="563" cy="64" r="4.5" fill="#0a0e17" opacity="0.85" />
    </svg>
  );
});
