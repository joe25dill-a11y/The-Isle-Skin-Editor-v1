import { useState } from 'react';
import { X, Save, Loader2, Check, Link, ExternalLink } from 'lucide-react';
import { IsleSkin, GlitchChannels, SkinMode } from './skinGenerator';
import { SavedSkin, saveSkin, SupabaseError } from './supabase';

interface SaveModalProps {
  skin: IsleSkin;
  seed: number;
  mode: SkinMode;
  dinoIndex: number;
  isFemale: boolean;
  glitchChannels: GlitchChannels;
  onClose: () => void;
  onSaved: (saved: SavedSkin) => void;
}

const MAX_NAME = 48;
const MAX_DESC = 200;

export function SaveModal({
  skin, seed, mode, dinoIndex, isFemale, glitchChannels, onClose, onSaved,
}: SaveModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SavedSkin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required'); return; }
    setSaving(true);
    setError(null);
    try {
      const result = await saveSkin({
        name: name.trim(),
        description: description.trim(),
        seed,
        mode,
        dinoIndex,
        isFemale,
        glitchChannels,
        skinJson: skin,
      });
      setSaved(result);
      onSaved(result);
    } catch (err) {
      setError(err instanceof SupabaseError ? err.message : 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const shareUrl = saved
    ? `${window.location.origin}${window.location.pathname}?s=${saved.id}`
    : '';

  const copyShareLink = async () => {
    if (!shareUrl) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(shareUrl);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch { /* ignore */ }
    }
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-surface-overlay/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface-card border border-border-base rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
          <div className="flex items-center gap-2">
            <Save className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-text-primary">Save to Gallery</h3>
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!saved ? (
            <>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-text-secondary">Skin Name <span className="text-red-400">*</span></label>
                  <span className={`text-[10px] font-mono transition-colors ${name.length >= MAX_NAME ? 'text-red-400' : name.length >= MAX_NAME * 0.8 ? 'text-amber-400' : 'text-text-muted'}`}>
                    {name.length}/{MAX_NAME}
                  </span>
                </div>
                <input
                  autoFocus
                  type="text"
                  value={name}
                  onChange={e => { setName(e.target.value.slice(0, MAX_NAME)); setError(null); }}
                  placeholder="e.g. Void Stalker, Ice Queen..."
                  className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-sm text-text-primary placeholder-text-faint focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-text-secondary">Description <span className="text-text-muted">(optional)</span></label>
                  <span className={`text-[10px] font-mono transition-colors ${description.length >= MAX_DESC ? 'text-red-400' : description.length >= MAX_DESC * 0.8 ? 'text-amber-400' : 'text-text-muted'}`}>
                    {description.length}/{MAX_DESC}
                  </span>
                </div>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value.slice(0, MAX_DESC))}
                  placeholder="Describe your skin build..."
                  rows={3}
                  className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-sm text-text-primary placeholder-text-faint focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors resize-none"
                />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-400/8 border border-red-400/20 rounded-lg px-3 py-2">
                  <X className="w-3 h-3 shrink-0" />{error}
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <button onClick={onClose} className="flex-1 bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-text-primary transition-colors">
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !name.trim()}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-lg py-2 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  {saving ? 'Saving...' : 'Save to Gallery'}
                </button>
              </div>
            </>
          ) : (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 bg-emerald-500/15 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                <Check className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-text-primary">{saved.name}</p>
                <p className="text-xs text-text-muted mt-0.5">Saved to community gallery!</p>
              </div>
              <div className="bg-surface-inset border border-border-base rounded-lg p-3 text-left">
                <p className="text-[10px] text-text-muted mb-1.5">Share link</p>
                <div className="flex items-center gap-2">
                  <p className="flex-1 text-[10px] font-mono text-text-secondary break-all">{shareUrl}</p>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => window.open(shareUrl, '_blank', 'noopener')}
                      title="Open in new tab"
                      className="p-1.5 rounded-md bg-ui-hover hover:bg-ui-selected text-text-secondary hover:text-cyan-400 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={copyShareLink}
                      title="Copy link"
                      className="p-1.5 rounded-md bg-ui-hover hover:bg-ui-selected text-text-secondary hover:text-cyan-400 transition-colors"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
              <button onClick={onClose} className="w-full bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-text-primary transition-colors">
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
