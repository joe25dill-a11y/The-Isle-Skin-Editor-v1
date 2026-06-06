import { useState, useRef, useEffect } from 'react';
import { Flag, Loader2, X } from 'lucide-react';
import { reportContent, ReportReason } from './supabase';

const REASONS: { id: ReportReason; label: string }[] = [
  { id: 'inappropriate', label: 'Inappropriate / NSFW' },
  { id: 'spam', label: 'Spam' },
  { id: 'offensive', label: 'Offensive name or text' },
  { id: 'not_game_content', label: 'Not game-related' },
  { id: 'other', label: 'Other' },
];

function reportedKey(contentType: 'skin' | 'photo', contentId: string): string {
  return `isle-reported-${contentType}-${contentId}`;
}

function wasReported(contentType: 'skin' | 'photo', contentId: string): boolean {
  try {
    return localStorage.getItem(reportedKey(contentType, contentId)) === '1';
  } catch {
    return false;
  }
}

function markReported(contentType: 'skin' | 'photo', contentId: string): void {
  try {
    localStorage.setItem(reportedKey(contentType, contentId), '1');
  } catch { /* ignore */ }
}

interface ReportButtonProps {
  contentType: 'skin' | 'photo';
  contentId: string;
  onReported?: () => void;
  onReportFailed?: (message: string) => void;
  /** compact = icon only in card corner; inline = next to vote row */
  variant?: 'compact' | 'inline';
}

export function ReportButton({
  contentType,
  contentId,
  onReported,
  onReportFailed,
  variant = 'compact',
}: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [reported, setReported] = useState(() => wasReported(contentType, contentId));
  const [submitting, setSubmitting] = useState(false);
  const [details, setDetails] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowDetails(false);
        setDetails('');
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const submit = async (reason: ReportReason) => {
    if (reported || submitting) return;
    if (reason === 'other' && !showDetails) {
      setShowDetails(true);
      return;
    }
    setSubmitting(true);
    const result = await reportContent(contentType, contentId, reason, details.trim());
    setSubmitting(false);

    if (result === 'ok') {
      markReported(contentType, contentId);
      setReported(true);
      setOpen(false);
      setShowDetails(false);
      setDetails('');
      onReported?.();
    } else if (result === 'duplicate') {
      markReported(contentType, contentId);
      setReported(true);
      setOpen(false);
      onReportFailed?.('You already reported this item');
    } else {
      onReportFailed?.('Could not submit report — try again later');
    }
  };

  const btnClass = variant === 'compact'
    ? 'absolute top-1.5 right-1.5 z-10 p-1 rounded-md bg-black/50 backdrop-blur-sm text-slate-400 opacity-0 group-hover:opacity-100 hover:text-amber-400 hover:bg-black/70 transition-all'
    : 'flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-slate-500 hover:text-amber-400 hover:bg-amber-400/10 transition-all';

  if (reported) {
    return variant === 'compact' ? (
      <span
        title="You reported this"
        className="absolute top-1.5 right-1.5 z-10 p-1 rounded-md bg-amber-500/20 text-amber-400/80"
      >
        <Flag className="w-3 h-3 fill-amber-400/40" />
      </span>
    ) : (
      <span className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] text-amber-400/70" title="You reported this">
        <Flag className="w-3 h-3 fill-amber-400/30" />
      </span>
    );
  }

  return (
    <div className={variant === 'compact' ? 'absolute top-1.5 right-1.5 z-10' : 'relative'} ref={panelRef}>
      <button
        type="button"
        onClick={e => { e.stopPropagation(); setOpen(v => !v); }}
        title="Report this item"
        className={btnClass}
      >
        <Flag className="w-3 h-3" />
        {variant === 'inline' && <span>Report</span>}
      </button>

      {open && (
        <div
          className={`absolute z-20 w-52 bg-surface-header border border-border-base rounded-xl shadow-2xl shadow-black/60 overflow-hidden ${
            variant === 'compact' ? 'top-full right-0 mt-1' : 'bottom-full right-0 mb-1'
          }`}
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-3 py-2 border-b border-border-subtle">
            <span className="text-[11px] font-semibold text-text-primary">Report</span>
            <button
              type="button"
              onClick={() => { setOpen(false); setShowDetails(false); setDetails(''); }}
              className="text-text-muted hover:text-text-primary"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {!showDetails ? (
            <div className="p-1.5 space-y-0.5">
              {REASONS.map(r => (
                <button
                  key={r.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => void submit(r.id)}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] text-text-secondary hover:bg-ui-hover hover:text-text-primary transition-colors disabled:opacity-50"
                >
                  {r.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="p-2.5 space-y-2">
              <textarea
                value={details}
                onChange={e => setDetails(e.target.value.slice(0, 500))}
                placeholder="Optional details…"
                rows={3}
                className="w-full bg-surface-inset border border-border-base rounded-lg px-2 py-1.5 text-[11px] text-text-primary placeholder-text-faint resize-none focus:outline-none focus:border-amber-500/40"
              />
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submit('other')}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/30 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/30 transition-colors disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                Submit report
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
