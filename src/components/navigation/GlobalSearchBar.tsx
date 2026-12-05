import { useEffect, useRef, useState } from 'react';
import { Clock, Search, Sparkles, Star, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { MediaItem } from '../../types/media';
import { PosterImage } from '../media/PosterImage';

interface GlobalSearchBarProps {
  onSelectMedia: (key: string) => void;
  onFindSimilar: (key: string) => void;
  routeKey?: string;
}

export function GlobalSearchBar({
  onSelectMedia,
  onFindSimilar,
  routeKey,
}: GlobalSearchBarProps) {
  const { workspace, recordLocalSearch, clearLocalSearches, getToken } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [routeKey]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const token = await getToken();
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (!res.ok) return;
        const data = await res.json();
        setResults(data.items || []);
      } catch (err: any) {
        if (err?.name !== 'AbortError') setResults([]);
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, getToken]);

  const handlePick = (item: MediaItem) => {
    recordLocalSearch(item.title);
    setOpen(false);
    setQuery('');
    onSelectMedia(item.key);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-[#8B968D]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search films, series, anime..."
          aria-label="Search titles"
          className="h-9 w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] pl-9 pr-8 text-sm text-[#F0F1E9] placeholder-[#8B968D] transition-colors focus:border-[#A3B9A4]/60 focus:bg-[#2B352D] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 text-[#8B968D] hover:text-[#F0F1E9]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-[rgba(232,238,228,0.14)] bg-[#222A24] p-2 shadow-2xl">
          {query.trim().length < 2 ? (
            <div className="p-2">
              {workspace.recentSearches.length > 0 ? (
                <>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D]">
                      Recent Searches
                    </span>
                    <button
                      type="button"
                      onClick={clearLocalSearches}
                      className="text-[11px] text-[#8B968D] hover:text-[#F0F1E9]"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {workspace.recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#2B352D] px-2.5 py-1.5 text-xs text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9]"
                      >
                        <Clock className="h-3 w-3 text-[#8B968D]" />
                        {term}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="px-2 py-3 text-xs text-[#8B968D]">
                  Type at least 2 characters to search global cinema, television, and anime.
                </p>
              )}
            </div>
          ) : loading ? (
            <div className="px-3 py-6 text-center text-xs text-[#8B968D]">Searching catalog...</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-[#8B968D]">
              No matching titles found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1">
              {results.slice(0, 10).map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-3 rounded-lg p-2 hover:bg-[#2B352D] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handlePick(item)}
                    className="flex flex-1 min-w-0 items-center gap-3 text-left"
                  >
                    <PosterImage
                      src={item.posterUrl}
                      alt={item.title}
                      titleFallback={item.title}
                      className="h-12 w-8 shrink-0 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#F0F1E9]">{item.title}</p>
                      <p className="truncate text-xs text-[#8B968D]">
                        {[item.releaseYear, item.subCategory, item.region !== 'UNKNOWN' ? item.industry : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.rating !== null && (
                      <span className="inline-flex items-center gap-0.5 font-mono text-xs tabular-nums text-[#C6AD7C]">
                        <Star className="h-3 w-3 fill-[#C6AD7C] text-[#C6AD7C]" />
                        {item.rating.toFixed(1)}
                      </span>
                    )}
                    <button
                      type="button"
                      title="Find similar titles"
                      onClick={() => {
                        recordLocalSearch(item.title);
                        setOpen(false);
                        setQuery('');
                        onFindSimilar(item.key);
                      }}
                      className="rounded-md border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2 py-1 text-[11px] font-medium text-[#A3B9A4] hover:bg-[#333E35]"
                    >
                      <Sparkles className="h-3 w-3 inline mr-1" />
                      Similar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
