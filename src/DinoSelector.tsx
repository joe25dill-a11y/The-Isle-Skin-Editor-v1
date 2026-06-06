import { useState, useEffect } from 'react';
import { X, Search, Star } from 'lucide-react';
import { DINO_OPTIONS } from './skinGenerator';

interface DinoSelectorProps {
  value: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

const FAV_KEY = 'isle_fav_dinos';

function loadFavs(): Set<number> {
  try { return new Set(JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]')); }
  catch { return new Set(); }
}

function saveFavs(favs: Set<number>) {
  localStorage.setItem(FAV_KEY, JSON.stringify([...favs]));
}

export function DinoSelector({ value, onChange, onClose }: DinoSelectorProps) {
  const [search, setSearch] = useState('');
  const [favs, setFavs] = useState<Set<number>>(loadFavs);

  useEffect(() => { saveFavs(favs); }, [favs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggleFav = (e: React.MouseEvent, i: number) => {
    e.stopPropagation();
    setFavs(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const handleSelect = (i: number) => {
    onChange(i);
    onClose();
  };

  const allDinos = DINO_OPTIONS.map((name, i) => ({ name, i }));
  const matchSearch = (name: string) => name.toLowerCase().includes(search.toLowerCase());

  const favDinos = allDinos.filter(d => favs.has(d.i) && matchSearch(d.name));
  const otherDinos = allDinos.filter(d => !favs.has(d.i) && matchSearch(d.name));
  const noResults = favDinos.length === 0 && otherDinos.length === 0;

  return (
    <div className="fixed inset-0 z-50 bg-surface-overlay/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface-card border border-border-base rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[80vh]" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle shrink-0">
          <h3 className="text-sm font-bold text-text-primary">Select Dinosaur</h3>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-border-subtle shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
            <input
              autoFocus
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search dinos..."
              className="w-full bg-surface-inset border border-border-base rounded-lg pl-9 pr-3 py-2 text-sm text-text-primary placeholder-text-faint focus:outline-none focus:border-cyan-500/50 transition-colors"
            />
          </div>
        </div>

        <div className="overflow-y-auto p-3 space-y-3">
          {favDinos.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-amber-400/70 tracking-widest uppercase px-1 mb-1.5 flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400/70" />Favorites
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {favDinos.map(({ name, i }) => (
                  <DinoButton key={i} name={name} i={i} selected={value === i} isFav={true} onSelect={handleSelect} onToggleFav={toggleFav} />
                ))}
              </div>
            </div>
          )}

          {otherDinos.length > 0 && (
            <div>
              {favDinos.length > 0 && (
                <p className="text-[10px] font-bold text-text-faint tracking-widest uppercase px-1 mb-1.5">All</p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {otherDinos.map(({ name, i }) => (
                  <DinoButton key={i} name={name} i={i} selected={value === i} isFav={false} onSelect={handleSelect} onToggleFav={toggleFav} />
                ))}
              </div>
            </div>
          )}

          {noResults && (
            <div className="text-center py-8 text-text-muted text-sm">No dinos match</div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-border-subtle shrink-0">
          <p className="text-[10px] text-text-muted text-center">Click <Star className="w-3 h-3 inline text-amber-400/60" /> to add favorites — they float to the top</p>
        </div>
      </div>
    </div>
  );
}

function DinoButton({ name, i, selected, isFav, onSelect, onToggleFav }: {
  name: string; i: number; selected: boolean; isFav: boolean;
  onSelect: (i: number) => void;
  onToggleFav: (e: React.MouseEvent, i: number) => void;
}) {
  return (
    <div
      className={`relative group flex items-stretch rounded-xl border transition-all hover:scale-[1.02] ${
        selected
          ? 'bg-cyan-500/15 border-cyan-500/50'
          : 'bg-surface-inset border-border-subtle hover:border-ui-ghost-border'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(i)}
        className={`flex-1 text-left px-3 py-2.5 min-w-0 ${selected ? 'text-cyan-300' : 'text-text-secondary hover:text-text-primary'}`}
      >
        <span className="text-xs font-semibold leading-tight block pr-2">{name}</span>
        {selected && <div className="absolute top-1.5 left-[calc(100%-2rem)] w-2 h-2 bg-cyan-400 rounded-full" />}
      </button>
      <button
        type="button"
        onClick={e => onToggleFav(e, i)}
        aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
        className={`shrink-0 px-2 py-2.5 rounded-r-xl transition-colors ${
          isFav ? 'text-amber-400' : 'text-text-faint hover:text-amber-400/70 opacity-0 group-hover:opacity-100'
        }`}
      >
        <Star className={`w-3 h-3 ${isFav ? 'fill-amber-400' : ''}`} />
      </button>
    </div>
  );
}
