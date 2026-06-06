import { useState, useEffect, useCallback } from 'react';
import { Heart, X, Clock, TrendingUp, Loader2, Globe, AlertTriangle, RefreshCw } from 'lucide-react';
import { SavedSkin, fetchGallerySkins, voteSkin, fetchMyVotes, SupabaseError, isSupabaseConfigured } from './supabase';
import { MiniDinoPreview } from './DinoPreview';
import { DINO_OPTIONS, determineRarity } from './skinGenerator';
import { ReportButton } from './ReportButton';

interface GalleryProps {
  onClose: () => void;
  onLoadSkin: (skin: SavedSkin) => void;
  onVoteFailed?: (message: string) => void;
  onReported?: () => void;
  onReportFailed?: (message: string) => void;
}

export function Gallery({ onClose, onLoadSkin, onVoteFailed, onReported, onReportFailed }: GalleryProps) {
  const [skins, setSkins] = useState<SavedSkin[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [order, setOrder] = useState<'created_at' | 'upvotes'>('created_at');
  const [votedIds, setVotedIds] = useState<Set<string>>(new Set());
  const [votingId, setVotingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      if (!isSupabaseConfigured) {
        setFetchError('Gallery is not configured — set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
        setSkins([]);
        return;
      }
      const data = await fetchGallerySkins(order, 24);
      setSkins(data);
      const ids = data.map(s => s.id);
      const voted = await fetchMyVotes(ids);
      setVotedIds(voted);
    } catch (err) {
      setFetchError(err instanceof SupabaseError ? err.message : 'Failed to load gallery');
      setSkins([]);
    } finally {
      setLoading(false);
    }
  }, [order]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleVote = async (e: React.MouseEvent, skinId: string) => {
    e.stopPropagation();
    if (votedIds.has(skinId) || votingId === skinId) return;
    setVotingId(skinId);
    const result = await voteSkin(skinId);
    if (result === 'ok') {
      setVotedIds(prev => new Set([...prev, skinId]));
      setSkins(prev => prev.map(s => s.id === skinId ? { ...s, upvotes: s.upvotes + 1 } : s));
    } else if (result === 'duplicate') {
      onVoteFailed?.('You already voted on this skin');
    } else {
      onVoteFailed?.('Could not register vote — try again');
    }
    setVotingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-surface-overlay/90 backdrop-blur-sm flex items-stretch justify-center p-3 sm:p-5" onClick={onClose}>
      <div
        className="flex flex-col w-full max-w-6xl bg-surface-header border border-border-base rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-base shrink-0">
          <div className="flex items-center gap-3">
            <Globe className="w-4 h-4 text-cyan-400" />
            <div>
              <h2 className="text-base font-bold text-white">Community Gallery</h2>
              <p className="text-xs text-slate-400">
                {loading ? 'Loading...' : fetchError ? 'Could not load' : `${skins.length} skins shared`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-surface-card rounded-lg p-1 gap-1">
              <button
                onClick={() => setOrder('created_at')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${order === 'created_at' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                <Clock className="w-3 h-3" />Newest
              </button>
              <button
                onClick={() => setOrder('upvotes')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${order === 'upvotes' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                <TrendingUp className="w-3 h-3" />Top
              </button>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
            </div>
          ) : fetchError ? (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <div className="w-14 h-14 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/20">
                <AlertTriangle className="w-7 h-7 text-red-400" />
              </div>
              <div className="text-center px-4">
                <p className="text-sm font-semibold text-white">Failed to load gallery</p>
                <p className="text-xs text-slate-400 mt-1">{fetchError}</p>
              </div>
              <button
                onClick={load}
                className="flex items-center gap-2 bg-surface-card border border-white/15 rounded-lg px-4 py-2 text-sm text-slate-300 hover:text-white hover:border-white/25 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />Retry
              </button>
            </div>
          ) : skins.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 gap-3">
              <Globe className="w-12 h-12 text-slate-600" />
              <p className="text-slate-400 text-sm">No skins saved yet.</p>
              <p className="text-xs text-slate-500">Close this and hit the Save button to add yours!</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {skins.map(saved => {
                const rarity = determineRarity(saved.skin_json, saved.mode);
                const isGlitch = saved.mode === 'glitch';
                const voted = votedIds.has(saved.id);
                const voting = votingId === saved.id;
                return (
                  <div
                    key={saved.id}
                    onClick={() => onLoadSkin(saved)}
                    className="group relative bg-surface-card rounded-xl border border-border-subtle hover:border-white/20 p-3 cursor-pointer transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-black/40"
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
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-white truncate">{saved.name}</span>
                        <span className="text-[9px] font-bold shrink-0" style={{ color: rarity.color }}>{rarity.name.toUpperCase()}</span>
                      </div>
                      {saved.description && (
                        <p className="text-[10px] text-slate-400 leading-snug line-clamp-2">{saved.description}</p>
                      )}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-500">{DINO_OPTIONS[saved.dino_index]?.split(' ')[0]}</span>
                        <div className="flex items-center gap-0.5">
                          <ReportButton
                            contentType="skin"
                            contentId={saved.id}
                            variant="inline"
                            onReported={onReported}
                            onReportFailed={onReportFailed}
                          />
                          <button
                          onClick={e => handleVote(e, saved.id)}
                          disabled={voted || voting}
                          title={voted ? 'Already voted' : 'Upvote this skin'}
                          className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium transition-all ${
                            voted
                              ? 'text-rose-400 bg-rose-400/10 cursor-default'
                              : 'text-slate-500 hover:text-rose-400 hover:bg-rose-400/10'
                          }`}
                        >
                          {voting
                            ? <Loader2 className="w-3 h-3 animate-spin" />
                            : <Heart className={`w-3 h-3 transition-all duration-300 ${voted ? 'fill-rose-400 scale-110' : ''}`} />
                          }
                          {saved.upvotes}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
