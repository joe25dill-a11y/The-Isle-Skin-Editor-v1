import { memo } from 'react';
import { Upload } from 'lucide-react';

interface Props {
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
  onDrop: (e: React.DragEvent) => void;
  showImport: boolean;
  setShowImport: (v: boolean | ((prev: boolean) => boolean)) => void;
  showHexImport: boolean;
  setShowHexImport: (v: boolean | ((prev: boolean) => boolean)) => void;
  importText: string;
  setImportText: (v: string) => void;
  importError: string | null;
  setImportError: (v: string | null) => void;
  hexImportText: string;
  setHexImportText: (v: string) => void;
  hexImportError: string | null;
  setHexImportError: (v: string | null) => void;
  onImportJson: () => void;
  onImportHex: () => void;
}

export const SkinImportSection = memo(function SkinImportSection({
  isDragging,
  setIsDragging,
  onDrop,
  showImport,
  setShowImport,
  showHexImport,
  setShowHexImport,
  importText,
  setImportText,
  importError,
  setImportError,
  hexImportText,
  setHexImportText,
  hexImportError,
  setHexImportError,
  onImportJson,
  onImportHex,
}: Props) {
  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        isDragging ? 'border-amber-400/60 bg-amber-400/5' :
        (showImport || showHexImport) ? 'bg-amber-500/5 border-amber-500/20' : 'bg-surface-card/80 border-border-subtle'
      }`}
      onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={onDrop}
    >
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-amber-400" />
          <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">Import Skin Code</h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setShowHexImport(v => !v); setShowImport(false); setHexImportError(null); setImportError(null); }}
            className={`flex items-center gap-1.5 border rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${showHexImport ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-surface-inset border-border-base text-text-secondary hover:text-amber-400 hover:border-amber-500/30'}`}
          >
            {showHexImport ? 'Cancel' : 'Paste Hex'}
          </button>
          <button
            type="button"
            onClick={() => { setShowImport(v => !v); setShowHexImport(false); setImportError(null); setHexImportError(null); }}
            className={`flex items-center gap-1.5 border rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${showImport ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-surface-inset border-border-base text-text-secondary hover:text-amber-400 hover:border-amber-500/30'}`}
          >
            {showImport ? 'Cancel' : 'Paste JSON'}
          </button>
        </div>
      </div>
      {!showImport && !showHexImport && (
        <p className="text-xs text-text-muted">
          Paste game JSON, a <span className="text-amber-400/70">hex palette</span>, or <span className="text-amber-400/70">drag & drop</span> a .json file.
        </p>
      )}
      {showImport && (
        <div className="space-y-2">
          <textarea
            autoFocus
            value={importText}
            onChange={e => { setImportText(e.target.value); setImportError(null); }}
            placeholder={'{\n  "bIsFemale": false,\n  "BodyColor": { "R": 1200, "G": 800, "B": 400, "A": 3000 },\n  ...\n}'}
            rows={7}
            className="w-full bg-surface-inset border border-border-base rounded-lg p-3 text-xs font-mono text-text-primary placeholder-text-faint focus:outline-none focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 transition-colors resize-none"
          />
          {importError && (
            <div className="text-[11px] text-red-400 bg-red-400/8 border border-red-400/20 rounded-lg px-3 py-2 leading-relaxed">
              {importError}
            </div>
          )}
          <button type="button" onClick={onImportJson}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-lg shadow-amber-500/20">
            <Upload className="w-3.5 h-3.5" />Load Colors
          </button>
        </div>
      )}
      {showHexImport && (
        <div className="space-y-2">
          <textarea
            autoFocus
            value={hexImportText}
            onChange={e => { setHexImportText(e.target.value); setHexImportError(null); }}
            placeholder={'Body: #aa9382\nFlank: #f2c688\n...'}
            rows={7}
            className="w-full bg-surface-inset border border-border-base rounded-lg p-3 text-xs font-mono text-text-primary placeholder-text-faint focus:outline-none focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 transition-colors resize-none"
          />
          {hexImportError && (
            <div className="text-[11px] text-red-400 bg-red-400/8 border border-red-400/20 rounded-lg px-3 py-2 leading-relaxed">
              {hexImportError}
            </div>
          )}
          <button type="button" onClick={onImportHex}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-lg shadow-amber-500/20">
            <Upload className="w-3.5 h-3.5" />Apply Hex
          </button>
        </div>
      )}
    </div>
  );
});
