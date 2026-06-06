import { memo, useState, useEffect, useMemo } from 'react';
import { Search, X, Pin, PinOff, Download, Upload } from 'lucide-react';
import type { SkinPreset } from '../presets';
import type { PersonalPreset } from '../personalPresets';
import type { IsleSkin } from '../skinGenerator';

export interface PresetSidebarProps {
  compact?: boolean;
  activePreset: string | null;
  personalPresets: PersonalPreset[];
  presetSearch: string;
  presetTagFilter: string;
  presetEnvFilter: string;
  showPresetsDropdown: boolean;
  showSavePersonalPreset: boolean;
  personalPresetName: string;
  onPresetSearchChange: (v: string) => void;
  onPresetTagFilterChange: (v: string) => void;
  onPresetEnvFilterChange: (v: string) => void;
  onShowPresetsDropdownChange: (v: boolean) => void;
  onShowSavePersonalPresetChange: (v: boolean) => void;
  onPersonalPresetNameChange: (v: string) => void;
  onApplyPreset: (preset: SkinPreset) => void;
  onApplyPersonalPreset: (preset: PersonalPreset) => void;
  onSavePersonalPreset: () => void;
  onDeletePersonalPreset: (id: string) => void;
  onExportPersonalPresets: () => void;
  onImportPersonalPresets: () => void;
  onPinBuiltInPreset: (preset: { name: string; description: string; skin: IsleSkin }) => void;
}

export const PresetSidebar = memo(function PresetSidebar({
  compact = false,
  activePreset,
  personalPresets,
  presetSearch,
  presetTagFilter,
  presetEnvFilter,
  showPresetsDropdown,
  showSavePersonalPreset,
  personalPresetName,
  onPresetSearchChange,
  onPresetTagFilterChange,
  onPresetEnvFilterChange,
  onShowPresetsDropdownChange,
  onShowSavePersonalPresetChange,
  onPersonalPresetNameChange,
  onApplyPreset,
  onApplyPersonalPreset,
  onSavePersonalPreset,
  onDeletePersonalPreset,
  onExportPersonalPresets,
  onImportPersonalPresets,
  onPinBuiltInPreset,
}: PresetSidebarProps) {
  const [skinPresets, setSkinPresets] = useState<SkinPreset[] | null>(null);
  const [presetsLoading, setPresetsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    import('../presets').then(({ SKIN_PRESETS }) => {
      if (!cancelled) {
        setSkinPresets(SKIN_PRESETS);
        setPresetsLoading(false);
      }
    }).catch(() => {
      if (!cancelled) setPresetsLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    if (!skinPresets) return [];
    return skinPresets.filter(p => {
      const matchSearch = !presetSearch ||
        p.name.toLowerCase().includes(presetSearch.toLowerCase()) ||
        p.tag.toLowerCase().includes(presetSearch.toLowerCase()) ||
        p.description.toLowerCase().includes(presetSearch.toLowerCase()) ||
        (p.species?.toLowerCase().includes(presetSearch.toLowerCase()) ?? false) ||
        (p.environment?.toLowerCase().includes(presetSearch.toLowerCase()) ?? false);
      const matchTag = presetTagFilter === 'ALL' || p.tag === presetTagFilter;
      const matchEnv = presetEnvFilter === 'ALL' || p.environment === presetEnvFilter;
      return matchSearch && matchTag && matchEnv;
    });
  }, [skinPresets, presetSearch, presetTagFilter, presetEnvFilter]);

  const hasActiveFilter = presetTagFilter !== 'ALL' || presetEnvFilter !== 'ALL' || !!presetSearch;
  const visible = (showPresetsDropdown || hasActiveFilter || compact) ? filtered : filtered.slice(0, 5);

  const statusDot: Record<string, string> = {
    favorite: 'bg-amber-400',
    tested: 'bg-emerald-400',
    proposed: 'bg-blue-400',
    experimental: 'bg-slate-400',
  };
  const statusLabel: Record<string, string> = {
    favorite: 'User favorite',
    tested: 'Tested in-game',
    proposed: 'Not yet tested',
    experimental: 'Reference only',
  };

  return (
    <div className="bg-surface-card/80 rounded-xl border border-border-subtle p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold text-text-muted tracking-widest uppercase">Presets</h2>
        {!compact && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onShowSavePersonalPresetChange(!showSavePersonalPreset)}
              title="Pin current skin as personal preset"
              className="flex items-center gap-1 text-[10px] text-text-muted hover:text-amber-400 transition-colors"
            >
              <Pin className="w-3 h-3" />Pin
            </button>
            {personalPresets.length > 0 && (
              <button onClick={onExportPersonalPresets} title="Export pinned presets"
                className="flex items-center gap-1 text-[10px] text-text-muted hover:text-teal-400 transition-colors">
                <Download className="w-3 h-3" />Export
              </button>
            )}
            <button onClick={onImportPersonalPresets} title="Import pinned presets"
              className="flex items-center gap-1 text-[10px] text-text-muted hover:text-teal-400 transition-colors">
              <Upload className="w-3 h-3" />Import
            </button>
          </div>
        )}
      </div>

      {showSavePersonalPreset && !compact && (
        <div className="flex gap-2">
          <input
            autoFocus
            value={personalPresetName}
            onChange={e => onPersonalPresetNameChange(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') onSavePersonalPreset(); if (e.key === 'Escape') onShowSavePersonalPresetChange(false); }}
            placeholder="Preset name…"
            className="flex-1 bg-surface-inset border border-amber-500/30 rounded-lg px-2.5 py-1.5 text-xs text-text-primary placeholder-text-faint focus:outline-none focus:border-amber-400/60"
          />
          <button onClick={onSavePersonalPreset} className="px-3 py-1.5 text-xs bg-amber-500/20 border border-amber-500/40 text-amber-300 rounded-lg hover:bg-amber-500/30 transition-colors">
            Save
          </button>
          <button onClick={() => onShowSavePersonalPresetChange(false)} className="px-2 py-1.5 text-xs text-text-muted hover:text-text-primary transition-colors">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {personalPresets.length > 0 && (
        <div className="space-y-1">
          <p className="text-[9px] text-amber-400/70 tracking-widest uppercase font-bold">Pinned</p>
          {personalPresets.map(preset => {
            const active = activePreset === preset.name;
            return (
              <div key={preset.id} className={`flex items-center gap-1 ${compact ? '' : 'group'}`}>
                <button
                  onClick={() => onApplyPersonalPreset(preset)}
                  className={`flex-1 text-left px-2.5 py-2 rounded-lg border transition-all ${
                    active ? 'bg-amber-500/10 border-amber-500/40 text-amber-300' : 'bg-surface-inset border-border-subtle hover:border-amber-500/20 text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{preset.name}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 tracking-wider text-amber-400 bg-amber-400/10">PIN</span>
                  </div>
                  <p className="text-[10px] text-text-muted mt-0.5 leading-snug truncate">{preset.description}</p>
                </button>
                {!compact && (
                  <button onClick={() => onDeletePersonalPreset(preset.id)} title="Remove pinned preset"
                    className="shrink-0 p-1.5 text-text-faint hover:text-red-400 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all">
                    <PinOff className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          <div className="border-t border-border-subtle pt-1.5" />
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-text-muted pointer-events-none" />
        <input
          value={presetSearch}
          onChange={e => onPresetSearchChange(e.target.value)}
          placeholder={compact ? 'Search…' : 'Search presets…'}
          className="w-full bg-surface-inset border border-border-subtle rounded-lg pl-7 pr-3 py-1.5 text-xs text-text-primary placeholder-text-faint focus:outline-none focus:border-cyan-500/40 transition-colors"
        />
        {presetSearch && (
          <button onClick={() => onPresetSearchChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors">
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1">
        {(['ALL', 'LEGENDARY', 'GLITCH', 'CAMO', 'EXPERIMENTAL'] as const).map(tag => {
          const colors: Record<string, string> = {
            ALL: 'text-text-muted border-border-subtle hover:border-text-faint',
            LEGENDARY: 'border-amber-500/30 hover:border-amber-400/60',
            GLITCH: 'border-red-500/30 hover:border-red-400/60',
            CAMO: 'border-lime-500/30 hover:border-lime-400/60',
            EXPERIMENTAL: 'border-slate-500/30 hover:border-slate-400/60',
          };
          const activeColors: Record<string, string> = {
            ALL: 'bg-white/10 border-white/20 text-white',
            LEGENDARY: 'bg-amber-500/15 border-amber-500/50 text-amber-300',
            GLITCH: 'bg-red-500/15 border-red-500/50 text-red-300',
            CAMO: 'bg-lime-500/15 border-lime-500/50 text-lime-300',
            EXPERIMENTAL: 'bg-slate-500/15 border-slate-500/50 text-slate-300',
          };
          const isActive = presetTagFilter === tag;
          return (
            <button key={tag} onClick={() => onPresetTagFilterChange(tag)}
              className={`text-[9px] font-bold px-2 py-0.5 rounded-full border tracking-wider transition-all ${
                isActive ? activeColors[tag] : `text-text-faint bg-transparent ${colors[tag]}`
              }`}>
              {tag}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1">
        {(['ALL', 'Show', 'Dry Grass', 'Jungle', 'Water'] as const).map(env => {
          const envColors: Record<string, string> = {
            ALL: 'border-border-subtle hover:border-text-faint',
            Show: 'border-cyan-500/30 hover:border-cyan-400/60',
            'Dry Grass': 'border-yellow-600/30 hover:border-yellow-500/60',
            Jungle: 'border-green-600/30 hover:border-green-500/60',
            Water: 'border-blue-500/30 hover:border-blue-400/60',
          };
          const envActiveColors: Record<string, string> = {
            ALL: 'bg-white/10 border-white/20 text-white',
            Show: 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300',
            'Dry Grass': 'bg-yellow-600/15 border-yellow-600/50 text-yellow-300',
            Jungle: 'bg-green-600/15 border-green-600/50 text-green-300',
            Water: 'bg-blue-500/15 border-blue-500/50 text-blue-300',
          };
          const isActive = presetEnvFilter === env;
          return (
            <button key={env} onClick={() => onPresetEnvFilterChange(env)}
              className={`text-[9px] font-medium px-2 py-0.5 rounded-full border tracking-wide transition-all ${
                isActive ? envActiveColors[env] : `text-text-faint bg-transparent ${envColors[env]}`
              }`}>
              {env}
            </button>
          );
        })}
      </div>

      {presetsLoading ? (
        <p className="text-xs text-text-muted text-center py-4">Loading presets…</p>
      ) : (
        <>
          {filtered.length > 0 && (
            <p className="text-[9px] text-text-faint">
              {filtered.length} preset{filtered.length !== 1 ? 's' : ''}
              {presetTagFilter !== 'ALL' || presetEnvFilter !== 'ALL' ? ' matching filters' : ''}
            </p>
          )}
          <div className="space-y-1.5">
            {filtered.length === 0 && (
              <p className="text-xs text-text-muted text-center py-4">No presets match</p>
            )}
            {visible.map(preset => {
              const active = activePreset === preset.name;
              const alreadyPinned = personalPresets.some(p => p.name === preset.name);
              return (
                <div key={preset.name} className={`flex items-center gap-1 ${compact ? '' : 'group/preset'}`}>
                  <button onClick={() => onApplyPreset(preset)}
                    className={`flex-1 text-left ${compact ? 'px-3 py-2' : 'px-3 py-2.5'} rounded-lg border transition-all group ${
                      active ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300' : 'bg-surface-inset border-border-subtle hover:border-ui-ghost-border text-text-secondary hover:text-text-primary'
                    }`}>
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {preset.status && (
                          <span className={`shrink-0 w-1.5 h-1.5 rounded-full ${statusDot[preset.status]}`} title={statusLabel[preset.status]} />
                        )}
                        <span className="text-xs font-semibold truncate">{preset.name}</span>
                      </div>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 tracking-wider"
                        style={{ color: preset.tagColor, backgroundColor: preset.tagColor + '20' }}>
                        {preset.tag}
                      </span>
                    </div>
                    {(preset.species || preset.environment) && (
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {preset.species && <span className="text-[9px] text-text-faint font-medium">{preset.species}</span>}
                        {preset.species && preset.environment && <span className="text-[9px] text-text-faint/40">·</span>}
                        {preset.environment && <span className="text-[9px] text-text-faint">{preset.environment}</span>}
                      </div>
                    )}
                    <p className="text-[10px] text-text-muted leading-snug group-hover:text-text-secondary transition-colors line-clamp-2">
                      {preset.description}
                    </p>
                  </button>
                  {!compact && (
                    <button
                      onClick={() => !alreadyPinned && onPinBuiltInPreset(preset)}
                      title={alreadyPinned ? 'Already pinned' : 'Pin as personal preset'}
                      className={`shrink-0 p-1.5 rounded-md transition-all opacity-0 group-hover/preset:opacity-100 ${
                        alreadyPinned ? 'text-amber-400 cursor-default' : 'text-text-muted hover:text-amber-400 hover:bg-ui-hover'
                      }`}>
                      <Pin className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {!compact && !showPresetsDropdown && !hasActiveFilter && filtered.length > 5 && (
            <button onClick={() => onShowPresetsDropdownChange(true)}
              className="w-full text-[10px] text-text-muted hover:text-text-secondary transition-colors py-1 border border-dashed border-border-subtle rounded-lg hover:border-ui-ghost-border">
              + {filtered.length - 5} more presets
            </button>
          )}
          {!compact && showPresetsDropdown && (
            <button onClick={() => onShowPresetsDropdownChange(false)}
              className="w-full text-[10px] text-text-muted hover:text-text-secondary transition-colors py-1">
              Show less
            </button>
          )}
        </>
      )}
    </div>
  );
});
