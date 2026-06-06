import { useState, useEffect, useCallback } from 'react';
import {
  X, Camera, Clock, TrendingUp, Loader2, AlertTriangle, RefreshCw,
  Heart, Upload, Maximize2, Link2, Code2, Copy, Check, ChevronDown, ChevronUp,
} from 'lucide-react';
import { DinoPhoto, fetchDinoPhotos, votePhoto, fetchMyPhotoVotes, SupabaseError, isSupabaseConfigured } from './supabase';
import { ReportButton } from './ReportButton';

interface PhotoGalleryProps {
  onClose: () => void;
  onUploadClick: () => void;
  onLoadSkin: (skinId: string) => void;
  onVoteFailed?: (message: string) => void;
  onReported?: () => void;
  onReportFailed?: (message: string) => void;
}

function timeAgo(ts: string): string {
  const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function useCopyCode(code: string | null) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!code) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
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
  }, [code]);
  return { copied, copy };
}

function CodeBadge({ code }: { code: string }) {
  const { copied, copy } = useCopyCode(code);
  return (
    <button
      onClick={copy}
      title="Copy skin code"
      className={`absolute top-2 right-2 backdrop-blur-sm text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider flex items-center gap-1 transition-colors ${
        copied
          ? 'bg-amber-400/90 text-black'
          : 'bg-black/60 text-amber-300 hover:bg-amber-500/70 hover:text-white'
      }`}
    >
      {copied ? <Check className="w-2.5 h-2.5" /> : <Code2 className="w-2.5 h-2.5" />}
      {copied ? 'COPIED' : 'CODE'}
    </button>
  );
}

function LightboxSkinCode({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  const { copied, copy } = useCopyCode(code);

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 gap-2">
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="flex-1 flex items-center gap-2 min-w-0 text-left hover:bg-white/5 transition-colors rounded-lg px-1 py-0.5"
        >
          <Code2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-300 shrink-0">Skin Code</span>
          <span className="text-[10px] text-slate-500 font-mono truncate">
            {code.slice(0, 40)}…
          </span>
          {open ? <ChevronUp className="w-3.5 h-3.5 text-slate-500 shrink-0 ml-auto" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0 ml-auto" />}
        </button>
        <button
          type="button"
          onClick={copy}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors shrink-0 ${
            copied
              ? 'bg-amber-400/20 text-amber-300'
              : 'bg-white/8 text-slate-400 hover:bg-amber-500/15 hover:text-amber-300'
          }`}
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      {open && (
        <div className="px-4 pb-4 border-t border-white/8">
          <pre className="mt-3 text-[10px] font-mono text-slate-400 bg-black/40 rounded-lg p-3 overflow-x-auto max-h-48 overflow-y-auto leading-relaxed whitespace-pre-wrap break-all">
            {code}
          </pre>
        </div>
      )}
    </div>
  );
}

interface LightboxProps {
  photo: DinoPhoto;
  onClose: () => void;
  onLoadSkin: (id: string) => void;
  onReported?: () => void;
  onReportFailed?: (message: string) => void;
}

function Lightbox({ photo, onClose, onLoadSkin, onReported, onReportFailed }: LightboxProps) {
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        onClick={onClose}
      >
        <X className="w-5 h-5" />
      </button>
      <div className="max-w-4xl w-full space-y-3" onClick={e => e.stopPropagation()}>
        <img
          src={photo.photo_url}
          alt={photo.note || 'Dino screenshot'}
          className="w-full max-h-[65vh] object-contain rounded-2xl shadow-2xl"
        />
        <div className="bg-white/5 border border-white/10 rounded-xl px-5 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            {photo.dino_name && (
              <p className="text-xs font-bold text-teal-400 tracking-wider uppercase">{photo.dino_name}</p>
            )}
            {photo.note && (
              <p className="text-sm text-slate-200 leading-relaxed">{photo.note}</p>
            )}
            <p className="text-[10px] text-slate-500">{timeAgo(photo.created_at)}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ReportButton
              contentType="photo"
              contentId={photo.id}
              variant="inline"
              onReported={onReported}
              onReportFailed={onReportFailed}
            />
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              <span className="text-xs font-bold text-slate-200">{photo.upvotes}</span>
            </div>
            {photo.linked_skin_id && (
              <button
                onClick={() => { onLoadSkin(photo.linked_skin_id!); onClose(); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-semibold hover:bg-teal-500/25 transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" />Load Skin
              </button>
            )}
          </div>
        </div>
        {photo.skin_code && (
          <LightboxSkinCode code={photo.skin_code} />
        )}
      </div>
    </div>
  );
}

export function PhotoGallery({ onClose, onUploadClick, onLoadSkin, onVoteFailed, onReported, onReportFailed }: PhotoGalleryProps) {
  const [photos, setPhotos] = useState<DinoPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [order, setOrder] = useState<'created_at' | 'upvotes'>('created_at');
  const [votedIds, setVotedIds] = useState<Set<string>>(new Set());
  const [votingId, setVotingId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<DinoPhoto | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      if (!isSupabaseConfigured) {
        setFetchError('Photo gallery is not configured — set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
        setPhotos([]);
        return;
      }
      const data = await fetchDinoPhotos(order, 30);
      setPhotos(data);
      const ids = data.map(p => p.id);
      const voted = await fetchMyPhotoVotes(ids);
      setVotedIds(voted);
    } catch (err) {
      setFetchError(err instanceof SupabaseError ? err.message : 'Failed to load photos');
      setPhotos([]);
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

  const handleVote = async (e: React.MouseEvent, photoId: string) => {
    e.stopPropagation();
    if (votedIds.has(photoId) || votingId === photoId) return;
    setVotingId(photoId);
    const result = await votePhoto(photoId);
    if (result === 'ok') {
      setVotedIds(prev => new Set([...prev, photoId]));
      setPhotos(prev => prev.map(p => p.id === photoId ? { ...p, upvotes: p.upvotes + 1 } : p));
    } else if (result === 'duplicate') {
      onVoteFailed?.('You already liked this photo');
    } else {
      onVoteFailed?.('Could not register vote — try again');
    }
    setVotingId(null);
  };

  return (
    <>
      {lightbox && (
        <Lightbox
          photo={lightbox}
          onClose={() => setLightbox(null)}
          onLoadSkin={onLoadSkin}
          onReported={onReported}
          onReportFailed={onReportFailed}
        />
      )}

      <div className="fixed inset-0 z-50 bg-surface-overlay/90 backdrop-blur-sm flex items-stretch justify-center p-3 sm:p-5" onClick={onClose}>
        <div
          className="flex flex-col w-full max-w-6xl bg-surface-header border border-border-base rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
          onClick={e => e.stopPropagation()}
        >

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border-base shrink-0">
            <div className="flex items-center gap-3">
              <Camera className="w-4 h-4 text-teal-400" />
              <div>
                <h2 className="text-base font-bold text-white">Community Photos</h2>
                <p className="text-xs text-slate-400">
                  {loading ? 'Loading...' : fetchError ? 'Could not load' : `${photos.length} screenshot${photos.length !== 1 ? 's' : ''} shared`}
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
              <button
                onClick={() => { onClose(); onUploadClick(); }}
                className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-shadow"
              >
                <Upload className="w-3.5 h-3.5" />Upload Photo
              </button>
              <button onClick={onClose} className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-5">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 text-teal-400 animate-spin" />
              </div>
            ) : fetchError ? (
              <div className="flex flex-col items-center justify-center h-64 gap-4">
                <div className="w-14 h-14 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/20">
                  <AlertTriangle className="w-7 h-7 text-red-400" />
                </div>
                <div className="text-center px-4">
                  <p className="text-sm font-semibold text-white">Failed to load photos</p>
                  <p className="text-xs text-slate-400 mt-1">{fetchError}</p>
                </div>
                <button
                  onClick={load}
                  className="flex items-center gap-2 bg-surface-card border border-white/15 rounded-lg px-4 py-2 text-sm text-slate-300 hover:text-white hover:border-white/25 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />Retry
                </button>
              </div>
            ) : photos.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 gap-4">
                <div className="w-16 h-16 bg-teal-500/10 rounded-full flex items-center justify-center border border-teal-500/20">
                  <Camera className="w-8 h-8 text-teal-500/60" />
                </div>
                <div className="text-center">
                  <p className="text-slate-300 text-sm font-semibold">No photos yet</p>
                  <p className="text-xs text-slate-500 mt-1">Be the first to share an in-game screenshot!</p>
                </div>
                <button
                  onClick={() => { onClose(); onUploadClick(); }}
                  className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-lg px-4 py-2 text-sm font-bold text-white shadow-lg shadow-cyan-500/20"
                >
                  <Upload className="w-4 h-4" />Upload First Photo
                </button>
              </div>
            ) : (
              <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-5 gap-4 space-y-0">
                {photos.map(photo => {
                  const voted = votedIds.has(photo.id);
                  const voting = votingId === photo.id;
                  return (
                    <div
                      key={photo.id}
                      onClick={() => setLightbox(photo)}
                      className="group relative break-inside-avoid mb-4 bg-surface-card rounded-xl border border-border-subtle hover:border-white/20 overflow-hidden cursor-pointer transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-black/40"
                    >
                      <div className="relative overflow-hidden">
                        <img
                          src={photo.photo_url}
                          alt={photo.note || 'Dino screenshot'}
                          className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          loading="lazy"
                        />
                        {/* Expand hint */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <div className="bg-black/60 rounded-lg p-2">
                            <Maximize2 className="w-4 h-4 text-white" />
                          </div>
                        </div>
                        {/* Species badge */}
                        {photo.dino_name && (
                          <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-teal-300 text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider">
                            {photo.dino_name.split(' ')[0].toUpperCase()}
                          </div>
                        )}
                        {/* Skin link badge */}
                        {photo.linked_skin_id && !photo.skin_code && (
                          <div className="absolute top-2 right-2 bg-teal-500/80 backdrop-blur-sm text-white text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider flex items-center gap-1">
                            <Link2 className="w-2.5 h-2.5" />SKIN
                          </div>
                        )}
                        {/* Code copy badge */}
                        {photo.skin_code && (
                          <CodeBadge code={photo.skin_code} />
                        )}
                      </div>

                      <div className="p-2.5 space-y-1.5">
                        {photo.note && (
                          <p className="text-[11px] text-text-secondary leading-snug line-clamp-2">{photo.note}</p>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-text-muted">{timeAgo(photo.created_at)}</span>
                          <div className="flex items-center gap-1">
                            <ReportButton
                              contentType="photo"
                              contentId={photo.id}
                              variant="inline"
                              onReported={onReported}
                              onReportFailed={onReportFailed}
                            />
                            {photo.linked_skin_id && (
                              <button
                                onClick={e => { e.stopPropagation(); onLoadSkin(photo.linked_skin_id!); onClose(); }}
                                title="Load this skin"
                                className="text-[9px] font-bold text-teal-400 hover:text-teal-300 transition-colors"
                              >
                                Load Skin
                              </button>
                            )}
                            <button
                              onClick={e => handleVote(e, photo.id)}
                              disabled={voted || voting}
                              title={voted ? 'Already liked' : 'Like this photo'}
                              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium transition-all ${
                                voted
                                  ? 'text-rose-400 bg-rose-400/10 cursor-default'
                                  : 'text-text-muted hover:text-rose-400 hover:bg-rose-400/10'
                              }`}
                            >
                              {voting
                                ? <Loader2 className="w-3 h-3 animate-spin" />
                                : <Heart className={`w-3 h-3 transition-all duration-300 ${voted ? 'fill-rose-400 scale-110' : ''}`} />
                              }
                              {photo.upvotes}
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
    </>
  );
}
