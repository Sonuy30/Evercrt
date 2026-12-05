import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Clock, Search, Sparkles, Star, X } from 'lucide-react';
import { MediaItem } from '../../types/media';
import { useApp } from '../../context/AppContext';

interface GlobalSearchBarProps {
  routeKey?: string;
  onSelectMedia: (key: string) => void;
  onFindSimilar: (key: string) => void;
}

export function GlobalSearchBar({
  routeKey,
  onSelectMedia,
  onFindSimilar,
}: GlobalSearchBarProps) {
  const { workspace, recordLocalSearch, clearLocalSearches, getToken } = useApp();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<MediaItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOpen(false);
    setMobileExpanded(false);
  }, [routeKey]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setMobileExpanded(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        setMobileExpanded(true);
        setOpen(true);
        requestAnimationFrame(() => inputRef.current?.focus());
      } else if (e.key === 'Escape' && (open || mobileExpanded)) {
        setOpen(false);
        setMobileExpanded(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, mobileExpanded]);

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
      } catch {
        setError('Unable to reach search right now.');
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query, getToken]);

  const handlePick = (item: MediaItem) => {
    recordLocalSearch(item.title);
    setQuery('');
    setResults([]);
    setOpen(false);
    setMobileExpanded(false);
    onSelectMedia(item.key);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    recordLocalSearch(trimmed);
    if (results.length > 0) {
      handlePick(results[0]);
    } else {
      setOpen(true);
    }
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setError(null);
    inputRef.current?.focus();
  };

  const toggleMobileSearch = () => {
    const next = !mobileExpanded;
    setMobileExpanded(next);
    setOpen(next);
    if (next) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  return (
    <div ref={containerRef} className="flex items-center lg:relative">
      {/* Compact trigger for mobile & tablet (< 1024px) */}
      <button
        type="button"
        onClick={toggleMobileSearch}
        aria-label={mobileExpanded ? 'Close search' : 'Search titles'}
        aria-expanded={mobileExpanded}
        className="flex lg:hidden h-10 min-w-[40px] items-center justify-center gap-2 rounded-md border border-white/12 bg-white/[0.04] px-2.5 text-zinc-200 hover:border-orange-500/50 hover:text-white transition-colors shrink-0"
      >
        {mobileExpanded ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        <span className="hidden md:inline text-xs font-medium text-zinc-300">Search</span>
      </button>

      {/* Unified Search Form: inline on lg+, drop-bar beneath header on < lg */}
      <form
        onSubmit={handleSubmit}
        role="search"
        className={`${
          mobileExpanded
            ? 'fixed left-0 right-0 top-14 z-50 border-b border-white/10 bg-[#0B0C10]/98 px-4 py-2.5 backdrop-blur-md shadow-2xl lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none'
            : 'hidden lg:block'
        }`}
      >
        <div className="relative flex h-9 items-center rounded-md border border-white/12 bg-[#111318]/90 px-3 transition-colors focus-within:border-orange-500/60 focus-within:bg-[#14171E] lg:w-64 xl:w-72">
          <label htmlFor="everctrl-global-search" className="sr-only">
            Search movies, TV shows, anime, or K-dramas
          </label>
          <Search
            className="pointer-events-none h-3.5 w-3.5 text-zinc-400 shrink-0"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="everctrl-global-search"
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Search films, series, anime..."
            className="h-full w-full bg-transparent pl-2.5 pr-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-white/10 hover:text-zinc-100 shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center rounded border border-white/10 bg-[#090A0D] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 shrink-0">
              /
            </kbd>
          )}
        </div>

        <AnimatePresence>
          {open && (query.trim() !== '' || workspace.recentSearches.length > 0) && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-4 right-4 top-14 lg:left-auto lg:right-0 lg:top-11 lg:w-[480px] z-50 max-h-[440px] overflow-y-auto rounded-lg border border-white/12 bg-[#111318] shadow-2xl"
            >
              {query.trim() === '' ? (
                <div className="p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-400">Recent searches</span>
                    <button
                      type="button"
                      onClick={clearLocalSearches}
                      className="text-xs text-zinc-500 hover:text-orange-400 transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {workspace.recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          inputRef.current?.focus();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#171A21] px-3 py-1.5 text-xs text-zinc-200 hover:border-orange-500/50 transition-colors"
                      >
                        <Clock className="h-3 w-3 text-zinc-500" aria-hidden="true" />
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : loading ? (
                <div className="space-y-3 p-4">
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
                    <li
                      key={item.key}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-white/[0.03] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handlePick(item)}
                        className="flex flex-1 items-center gap-3.5 text-left min-w-0"
                      >
                        <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-[#171A21] border border-white/10">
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
                          <p className="mt-0.5 truncate text-xs text-zinc-400 tabular-nums">
                            {item.releaseYear || 'Upcoming'} · {item.subCategory} · {item.industry}
                            {item.rating !== null && (
                              <span className="ml-2 inline-flex items-center gap-1 text-zinc-200">
                                <Star className="h-3 w-3 fill-orange-400 text-orange-400" aria-hidden="true" />
                                {item.rating.toFixed(1)} {item.ratingSource}
                              </span>
                            )}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            recordLocalSearch(item.title);
                            setOpen(false);
                            setMobileExpanded(false);
                            onFindSimilar(item.key);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#171A21] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-orange-500/50 hover:text-orange-300 transition-colors whitespace-nowrap"
                        >
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          Similar
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePick(item)}
                          aria-label={`View ${item.title}`}
                          className="hidden sm:flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-white/[0.06] hover:text-white transition-colors"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
}
