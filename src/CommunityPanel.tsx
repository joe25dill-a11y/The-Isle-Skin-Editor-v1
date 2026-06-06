import { useState, useCallback } from 'react';
import { ChevronDown, ChevronUp, Heart, Loader2, RefreshCw, Sparkles, TrendingUp, Users, Wand2 } from 'lucide-react';
import { MiniDinoPreview } from './DinoPreview';
import { DINO_OPTIONS, determineRarity, GenerationBias, SkinMode } from './skinGenerator';
import { SavedSkin, isSupabaseConfigured } from './supabase';
import { CommunityInsights } from './communityLearning';
import { getPersonalSuggestions, PersonalSuggestion } from './personalLearning';

interface CommunityPanelProps {
  communityStyleEnabled: boolean;
  onCommunityStyleChange: (enabled: boolean) => void;
  onApplyBias: (bias: GenerationBias) => void;
  onLoadSkin: (saved: SavedSkin) => void;
  onApplySuggestion: (s: { dinoIndex?: number; mode?: SkinMode }) => void;
  insights: CommunityInsights | null;
  insightsLoading: boolean;
  insightsError: string | null;
  onRefreshInsights: () => void | Promise<void>;
}

export function CommunityPanel({
  communityStyleEnabled,
  onCommunityStyleChange,
  onApplyBias,
  onLoadSkin,
  onApplySuggestion,
  insights,
  insightsLoading,
  insightsError,
  onRefreshInsights,
}: CommunityPanelProps) {
  const [open, setOpen] = useState(false);
  const [personalTips, setPersonalTips] = useState<PersonalSuggestion[]>(() => getPersonalSuggestions(DINO_OPTIONS));

  const refresh = useCallback(() => {
    setPersonalTips(getPersonalSuggestions(DINO_OPTIONS));
    void onRefreshInsights();
  }, [onRefreshInsights]);

  const stats = insights?.stats;
  const topDinoName = stats?.topDinoIndex != null ? DINO_OPTIONS[stats.topDinoIndex]?.split(' ')[0] : null;

  return (
    <div className="bg-surface-card/80 rounded-xl border border-border-subtle overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-ui-hover/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-violet-400" />
          <span className="text-xs font-bold text-text-muted tracking-widest uppercase">Learn &amp; Improve</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-text-muted" /> : <ChevronDown className="w-4 h-4 text-text-muted" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-border-subtle pt-3">
          {/* Personal suggestions — always available */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Wand2 className="w-3 h-3 text-cyan-400" />
              <span className="text-[10px] font-bold text-text-secondary tracking-wider uppercase">For You</span>
            </div>
            <div className="space-y-1.5">
              {personalTips.map(tip => (
                <div
                  key={tip.id}
                  className="flex items-start justify-between gap-2 bg-surface-inset border border-border-subtle rounded-lg px-2.5 py-2"
                >
                  <p className="text-[11px] text-text-secondary leading-snug">{tip.message}</p>
                  {(tip.bias || tip.dinoIndex !== undefined || tip.mode) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (tip.bias) onApplyBias(tip.bias);
                        if (tip.dinoIndex !== undefined || tip.mode) {
                          onApplySuggestion({ dinoIndex: tip.dinoIndex, mode: tip.mode });
                        }
                      }}
                      className="shrink-0 text-[10px] font-semibold text-cyan-400 hover:text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30 hover:border-cyan-400/50 transition-colors"
                    >
                      Apply
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Community section */}
          {!isSupabaseConfigured ? (
            <p className="text-[11px] text-text-muted leading-relaxed">
              Connect Supabase to see trending community skins and what others save. Your personal tips above still work locally.
            </p>
          ) : insightsLoading && !insights ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-5 h-5 text-violet-400 animate-spin" />
            </div>
          ) : insightsError ? (
            <div className="text-center py-4">
              <p className="text-xs text-red-400 mb-2">{insightsError}</p>
              <button
                type="button"
                onClick={() => void refresh()}
                className="text-xs text-text-secondary hover:text-white flex items-center gap-1 mx-auto"
              >
                <RefreshCw className="w-3 h-3" /> Retry
              </button>
            </div>
          ) : insights ? (
            <>
              {/* Stats row */}
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-1.5 bg-surface-inset border border-border-subtle rounded-lg px-2.5 py-1.5">
                  <Users className="w-3 h-3 text-violet-400" />
                  <span className="text-[10px] text-text-secondary">
                    <span className="font-bold text-text-primary">{stats?.totalSkins ?? 0}</span> saved skins
                  </span>
                </div>
                {topDinoName && (
                  <div className="flex items-center gap-1.5 bg-surface-inset border border-border-subtle rounded-lg px-2.5 py-1.5">
                    <TrendingUp className="w-3 h-3 text-emerald-400" />
                    <span className="text-[10px] text-text-secondary">
                      Popular: <span className="font-bold text-text-primary">{topDinoName}</span>
                      {stats?.topMode ? ` · ${stats.topMode}` : ''}
                    </span>
                  </div>
                )}
              </div>

              {/* Community style toggle */}
              <label className="flex items-center justify-between gap-3 bg-violet-500/5 border border-violet-500/20 rounded-lg px-3 py-2.5 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-violet-300">Community style</p>
                  <p className="text-[10px] text-text-muted mt-0.5">
                    Gently nudge colors toward what gets upvoted (your seed stays the same)
                  </p>
                </div>
                <div className="relative shrink-0">
                  <input
                    type="checkbox"
                    checked={communityStyleEnabled}
                    onChange={e => onCommunityStyleChange(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 rounded-full bg-ui-selected peer-checked:bg-violet-500 transition-colors" />
                  <div className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
                </div>
              </label>

              {communityStyleEnabled && (
                <button
                  type="button"
                  onClick={() => onApplyBias(insights.suggestedBias)}
                  className="w-full text-[10px] text-violet-300 hover:text-violet-200 border border-violet-500/25 rounded-lg py-1.5 transition-colors"
                >
                  Apply full community bias (B:{insights.suggestedBias.brightness} N:{insights.suggestedBias.negativity} S:{insights.suggestedBias.saturation})
                </button>
              )}

              {/* Trending skins */}
              {insights.trending.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-text-secondary tracking-wider uppercase">Trending Skins</span>
                    <button
                      type="button"
                      onClick={() => void refresh()}
                      className="text-text-muted hover:text-text-secondary transition-colors"
                      title="Refresh"
                    >
                      <RefreshCw className={`w-3 h-3 ${insightsLoading ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                    {insights.trending.slice(0, 8).map(saved => {
                      const rarity = determineRarity(saved.skin_json, saved.mode);
                      const isGlitch = saved.mode === 'glitch';
                      return (
                        <button
                          key={saved.id}
                          type="button"
                          onClick={() => onLoadSkin(saved)}
                          className="shrink-0 w-28 bg-surface-inset border border-border-subtle hover:border-violet-500/30 rounded-lg p-2 text-left transition-colors"
                        >
                          <MiniDinoPreview
                            bodyColor={saved.skin_json.BodyColor}
                            flankColor={saved.skin_json.FlankColor}
                            underbellyColor={saved.skin_json.UnderbellyColor}
                            markingsColor={saved.skin_json.MarkingsColor}
                            detail1Color={saved.skin_json.Detail1Color}
                            eyesColor={saved.skin_json.EyesColor}
                            displayColor={saved.skin_json.MaleDisplayColor}
                            isGlitch={isGlitch}
                          />
                          <p className="text-[10px] font-semibold text-text-primary truncate mt-1">{saved.name || 'Untitled'}</p>
                          <div className="flex items-center justify-between mt-0.5">
                            <span className="text-[9px] font-bold" style={{ color: rarity.color }}>{rarity.name}</span>
                            <span className="flex items-center gap-0.5 text-[9px] text-rose-400">
                              <Heart className="w-2.5 h-2.5" />{saved.upvotes}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-text-muted mt-1.5">Tap a skin to load its seed, colors, and settings.</p>
                </div>
              )}

              {insights.trending.length === 0 && (
                <p className="text-[11px] text-text-muted text-center py-2">
                  No community saves yet — be the first to save a skin others can learn from!
                </p>
              )}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
