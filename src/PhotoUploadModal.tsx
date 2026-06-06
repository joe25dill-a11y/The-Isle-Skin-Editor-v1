import { useState, useRef, useCallback, useEffect } from 'react';
import { X, Camera, Upload, Check, Loader2, Link, ChevronDown, AlertTriangle, Code2 } from 'lucide-react';
import { uploadDinoPhoto, DinoPhoto, SupabaseError } from './supabase';
import { DINO_OPTIONS } from './skinGenerator';

interface PhotoUploadModalProps {
  linkedSkinId: string | null;
  linkedSkinName: string | null;
  skinCode: string | null;
  onClose: () => void;
  onUploaded: (photo: DinoPhoto) => void;
}

const MAX_NOTE = 200;
const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8 MB
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function PhotoUploadModal({ linkedSkinId, linkedSkinName, skinCode, onClose, onUploaded }: PhotoUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [dinoName, setDinoName] = useState('');
  const [linkSkin, setLinkSkin] = useState(linkedSkinId !== null);
  const [attachCode, setAttachCode] = useState(skinCode !== null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState<DinoPhoto | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  const setFileWithPreview = (f: File) => {
    setFileError(null);
    if (!ACCEPTED.includes(f.type)) {
      setFileError('Only JPG, PNG, WEBP, or GIF images are accepted.');
      return;
    }
    if (f.size > MAX_FILE_SIZE) {
      setFileError('File is too large. Maximum size is 8 MB.');
      return;
    }
    setFile(f);
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(f);
    previewUrlRef.current = url;
    setPreview(url);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setFileWithPreview(f);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) setFileWithPreview(f);
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const result = await uploadDinoPhoto({
        file,
        note: note.trim(),
        dinoName,
        linkedSkinId: linkSkin && linkedSkinId ? linkedSkinId : null,
        skinCode: attachCode && skinCode ? skinCode : null,
      });
      setUploaded(result);
      onUploaded(result);
    } catch (err) {
      setUploadError(err instanceof SupabaseError ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreview(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-surface-overlay/90 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface-card border border-border-base rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle shrink-0">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-bold text-text-primary">Upload Dino Photo</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-ui-hover transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {!uploaded ? (
            <>
              {/* Drop zone / preview */}
              {!file ? (
                <div
                  onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative rounded-xl border-2 border-dashed p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-teal-400/60 bg-teal-400/5'
                      : 'border-border-base hover:border-teal-500/40 hover:bg-ui-hover'
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
                    <Upload className="w-5 h-5 text-teal-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-text-primary">Drop your screenshot here</p>
                    <p className="text-xs text-text-muted mt-0.5">or click to browse — JPG, PNG, WEBP, GIF up to 8 MB</p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileInput}
                    className="sr-only"
                  />
                </div>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-border-subtle bg-surface-inset">
                  <img
                    src={preview!}
                    alt="Preview"
                    className="w-full max-h-64 object-contain"
                  />
                  <button
                    onClick={clearFile}
                    className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-lg p-1.5 transition-colors"
                    title="Remove photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <div className="px-3 py-2 border-t border-border-subtle">
                    <p className="text-[10px] text-text-muted truncate">{file.name} — {(file.size / 1024).toFixed(0)} KB</p>
                  </div>
                </div>
              )}

              {fileError && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-400/8 border border-red-400/20 rounded-lg px-3 py-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />{fileError}
                </div>
              )}

              {/* Dino species */}
              <div>
                <label className="block text-xs text-text-secondary mb-1.5">Dinosaur Species <span className="text-text-muted">(optional)</span></label>
                <div className="relative">
                  <select
                    value={dinoName}
                    onChange={e => setDinoName(e.target.value)}
                    className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-sm text-text-primary appearance-none focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/20 transition-colors"
                  >
                    <option value="">— Select species —</option>
                    {DINO_OPTIONS.map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-4 h-4 text-text-muted" />
                </div>
              </div>

              {/* Note */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-text-secondary">Caption <span className="text-text-muted">(optional)</span></label>
                  <span className={`text-[10px] font-mono transition-colors ${note.length >= MAX_NOTE ? 'text-red-400' : note.length >= MAX_NOTE * 0.8 ? 'text-amber-400' : 'text-text-muted'}`}>
                    {note.length}/{MAX_NOTE}
                  </span>
                </div>
                <textarea
                  value={note}
                  onChange={e => setNote(e.target.value.slice(0, MAX_NOTE))}
                  placeholder="Describe the build, where this was taken, etc."
                  rows={2}
                  className="w-full bg-surface-inset border border-border-base rounded-lg px-3 py-2 text-sm text-text-primary placeholder-text-faint focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/20 transition-colors resize-none"
                />
              </div>

              {/* Attach skin code */}
              {skinCode && (
                <div className="flex items-center justify-between bg-surface-inset border border-border-subtle rounded-lg px-3 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Code2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-text-primary">Attach skin code</p>
                      <p className="text-[10px] text-text-muted">Lets viewers copy this skin directly from the photo</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setAttachCode(v => !v)}
                    className={`relative w-9 h-5 rounded-full transition-colors ml-3 shrink-0 ${attachCode ? 'bg-amber-500' : 'bg-ui-selected'}`}
                  >
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${attachCode ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              )}

              {/* Link to current skin */}
              {linkedSkinId && (
                <div className="flex items-center justify-between bg-surface-inset border border-border-subtle rounded-lg px-3 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Link className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-text-primary truncate">
                        Link to skin: <span className="text-teal-400">{linkedSkinName ?? linkedSkinId}</span>
                      </p>
                      <p className="text-[10px] text-text-muted">Lets viewers load this skin instantly from the photo</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setLinkSkin(v => !v)}
                    className={`relative w-9 h-5 rounded-full transition-colors ml-3 shrink-0 ${linkSkin ? 'bg-teal-500' : 'bg-ui-selected'}`}
                  >
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${linkSkin ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              )}

              {uploadError && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-400/8 border border-red-400/20 rounded-lg px-3 py-2">
                  <X className="w-3.5 h-3.5 shrink-0" />{uploadError}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={onClose}
                  className="flex-1 bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-text-primary transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!file || uploading}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-lg py-2 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {uploading ? 'Uploading...' : 'Share Photo'}
                </button>
              </div>
            </>
          ) : (
            /* Success state */
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 bg-teal-500/15 rounded-full flex items-center justify-center mx-auto border border-teal-500/20">
                <Check className="w-6 h-6 text-teal-400" />
              </div>
              {preview && (
                <div className="rounded-xl overflow-hidden border border-border-subtle">
                  <img src={preview} alt="Uploaded" className="w-full max-h-48 object-contain" />
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-text-primary">Photo shared!</p>
                <p className="text-xs text-text-muted mt-0.5">Your screenshot is now in the community gallery</p>
                {attachCode && skinCode && (
                  <p className="text-[10px] text-amber-400/80 mt-1">Skin code attached — viewers can copy it from the gallery</p>
                )}
              </div>
              <button
                onClick={onClose}
                className="w-full bg-surface-inset border border-border-base rounded-lg py-2 text-xs text-text-secondary hover:text-text-primary transition-colors"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
