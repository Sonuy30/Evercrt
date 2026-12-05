import React, { useEffect, useRef, useState } from 'react';
import { Clock, Search, Sparkles, Star, X } from 'lucide-react';
import { MediaItem } from '../../types/media';
import { useApp } from '../../context/AppContext';

interface GlobalSearchBarProps {
  onSelectMedia: (key: string) => void;
  onFindSimilar: (key: string) => void;
}

export function GlobalSearchBar({ onSelectMedia, onFindSimilar }: GlobalSearchBarProps) {
  const { workspace, recordLocalSearch, clearLocalSearches, getToken } = useApp();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<MediaItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Search unavailable');
        const data = await res.json();
        setResults(data.items || []);
        recordLocalSearch(trimmed);
      } catch {
        setError('Unable to reach search right now.');
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [query, getToken, recordLocalSearch]);

  const handlePick = (item: MediaItem) => {
    recordLocalSearch(item.title);
    setQuery('');
    setResults([]);
    setOpen(false);
    onSelectMedia(item.key);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setError(null);
  };

  return (
    <div ref={containerRef} className="border-b border-white/[0.06] bg-[#0B0C0F]">
      <div className="mx-auto max-w-[1400px] px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="relative">
          <label htmlFor="everctrl-global-search" className="sr-only">
            Search movies, TV shows, anime, or K-dramas
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            id="everctrl-global-search"
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Search movies, series, anime, K-dramas, or original titles..."
            className="h-10 w-full rounded-lg border border-white/10 bg-[#14161C] pl-10 pr-10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {open && (query.trim() !== '' || workspace.recentSearches.length > 0) && (
            <div className="absolute left-0 right-0 top-12 z-50 max-h-[440px] overflow-y-auto rounded-xl border border-white/12 bg-[#14161C] shadow-2xl">
              {query.trim() === '' ? (
                <div className="p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-400">Recent searches</span>
                    <button
                      type="button"
                      onClick={clearLocalSearches}
                      className="text-xs text-zinc-500 hover:text-orange-400"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {workspace.recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1E26] px-3 py-1.5 text-xs text-zinc-200 hover:border-orange-500/40"
                      >
                        <Clock className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : loading ? (
                <div className="space-y-2 p-4">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="flex items-center gap-3 animate-pulse">
                      <div className="h-14 w-10 rounded bg-white/10" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-1/3 rounded bg-white/10" />
                        <div className="h-3 w-1/2 rounded bg-white/5" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="p-6 text-center text-sm text-zinc-400">{error}</div>
              ) : results.length === 0 ? (
                <div className="p-6 text-center text-sm text-zinc-400">
                  No titles matched "{query}". Try another title or original language name.
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {results.slice(0, 10).map((item) => (
                    <li key={item.key} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-white/[0.04]">
                      <button
                        type="button"
                        onClick={() => handlePick(item)}
                        className="flex flex-1 items-center gap-3 text-left min-w-0"
                      >
                        <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-[#1C1F28] border border-white/10">
                          {item.posterUrl ? (
                            <img
                              src={item.posterUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-sm font-semibold text-zinc-100">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-zinc-400 tabular-nums">
                            {item.releaseYear || 'Upcoming'} · {item.subCategory} · {item.industry}
                            {item.rating !== null && (
                              <span className="ml-2 inline-flex items-center gap-0.5 text-zinc-200">
                                <Star className="h-3 w-3 fill-orange-400 text-orange-400" aria-hidden="true" />
                                {item.rating.toFixed(1)}
                              </span>
                            )}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          onFindSimilar(item.key);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#1B1E26] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-orange-500/50 hover:text-orange-300 shrink-0 whitespace-nowrap"
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Similar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
