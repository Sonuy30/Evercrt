import { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCard } from '../components/cards/MediaCard';

interface DiscoverPageProps {
  initialPreset?: { industry?: string; mediaType?: string; sortBy?: string };
  onSelectMedia: (key: string) => void;
}

const INDUSTRIES = [
  'Hollywood',
  'Bollywood',
  'South Indian',
  'Tamil',
  'Telugu',
  'Malayalam',
  'Kannada',
  'Korean',
  'Chinese',
  'Japanese',
  'Thai',
  'European',
  'Japanese Anime',
  'International',
];

const GENRES = [
  'Action',
  'Adventure',
  'Thriller',
  'Crime',
  'Romance',
  'Comedy',
  'Horror',
  'Mystery',
  'Science Fiction',
  'Fantasy',
  'Drama',
  'Animation',
  'Family',
  'Documentary',
];

const LANGUAGES = [
  { code: 'all', label: 'All Languages' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'kn', label: 'Kannada' },
  { code: 'zh', label: 'Chinese / Mandarin' },
  { code: 'th', label: 'Thai' },
  { code: 'de', label: 'German' },
];

const COUNTRIES = [
  { code: 'all', label: 'All Countries' },
  { code: 'IN', label: 'India' },
  { code: 'US', label: 'United States' },
  { code: 'KR', label: 'South Korea' },
  { code: 'JP', label: 'Japan' },
  { code: 'CN', label: 'China' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'DE', label: 'Germany' },
  { code: 'TH', label: 'Thailand' },
];

const STREAMING_SERVICES = [
  'all',
  'Netflix',
  'Amazon Prime Video',
  'JioHotstar',
  'Sony LIV',
  'ZEE5',
  'Apple TV+',
  'Crunchyroll',
];

export function DiscoverPage({ initialPreset, onSelectMedia }: DiscoverPageProps) {
  const [query, setQuery] = useState('');
  const [mediaType, setMediaType] = useState(initialPreset?.mediaType || 'all');
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>(
    initialPreset?.industry ? [initialPreset.industry] : []
  );
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [language, setLanguage] = useState('all');
  const [country, setCountry] = useState('all');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [maxRuntime, setMaxRuntime] = useState('');
  const [provider, setProvider] = useState('all');
  const [dubbing, setDubbing] = useState('all');
  const [sortBy, setSortBy] = useState(initialPreset?.sortBy || 'popularity');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (initialPreset) {
      setSelectedIndustries(initialPreset.industry ? [initialPreset.industry] : []);
      setMediaType(initialPreset.mediaType || 'all');
      setSortBy(initialPreset.sortBy || 'popularity');
      setPage(1);
    }
  }, [initialPreset]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set('query', query.trim());
    if (mediaType !== 'all') params.set('mediaType', mediaType);
    if (selectedIndustries.length) params.set('industries', selectedIndustries.join(','));
    if (selectedGenres.length) params.set('genres', selectedGenres.join(','));
    if (language !== 'all') params.set('language', language);
    if (country !== 'all') params.set('country', country);
    if (yearFrom) params.set('yearFrom', yearFrom);
    if (yearTo) params.set('yearTo', yearTo);
    if (minRating > 0) params.set('minRating', String(minRating));
    if (maxRuntime) params.set('maxRuntime', maxRuntime);
    if (provider !== 'all') params.set('provider', provider);
    if (dubbing !== 'all') params.set('dubbing', dubbing);
    params.set('sortBy', sortBy);
    params.set('page', String(page));

    const timer = setTimeout(() => {
      fetch(`/api/discover?${params.toString()}`)
        .then((r) => r.json())
        .then((data) => {
          if (active) {
            setItems(data.items || []);
            setTotal(data.total || 0);
            setTotalPages(data.totalPages || 1);
            setLoading(false);
          }
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    query,
    mediaType,
    selectedIndustries,
    selectedGenres,
    language,
    country,
    yearFrom,
    yearTo,
    minRating,
    maxRuntime,
    provider,
    dubbing,
    sortBy,
    page,
  ]);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setPage(1);
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const resetFilters = () => {
    setQuery('');
    setMediaType('all');
    setSelectedIndustries([]);
    setSelectedGenres([]);
    setLanguage('all');
    setCountry('all');
    setYearFrom('');
    setYearTo('');
    setMinRating(0);
    setMaxRuntime('');
    setProvider('all');
    setDubbing('all');
    setSortBy('popularity');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 pb-20 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Discover Global Cinema & Series
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Combine industries, genres, languages, release eras, and ratings simultaneously.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex lg:hidden items-center gap-2 rounded-lg border border-white/10 bg-[#14161C] px-3.5 py-2 text-xs font-medium text-zinc-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            {filtersOpen ? 'Hide Filters' : 'Filters'}
          </button>

          <label htmlFor="discover-sort" className="sr-only">
            Sort results by
          </label>
          <select
            id="discover-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-white/10 bg-[#14161C] px-3 text-xs font-medium text-zinc-100 focus:border-orange-500/60 focus:outline-none"
          >
            <option value="popularity">Most Popular</option>
            <option value="rating">Top Rated</option>
            <option value="recent">Recently Released</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#14161C] px-3 py-2 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Filters
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[290px_1fr]">
        {/* Filter Rail */}
        <aside
          className={`${
            filtersOpen ? 'block' : 'hidden lg:block'
          } space-y-6 rounded-2xl border border-white/[0.08] bg-[#12141A] p-5 h-fit`}
        >
          <div>
            <label htmlFor="discover-keyword" className="block text-xs font-medium text-zinc-300 mb-2">
              Title or Director Keyword
            </label>
            <input
              id="discover-keyword"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by keyword..."
              className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2">Content Type</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'movie', label: 'Movies' },
                { id: 'tv', label: 'TV Series' },
                { id: 'anime', label: 'Anime' },
                { id: 'documentary', label: 'Documentary' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setMediaType(t.id);
                    setPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-2 text-xs font-medium transition-colors text-left ${
                    mediaType === t.id
                      ? 'bg-orange-500 text-zinc-950 font-semibold'
                      : 'bg-[#191C24] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2">Industries (Multi-select)</p>
            <div className="flex flex-wrap gap-1.5">
              {INDUSTRIES.map((ind) => {
                const active = selectedIndustries.includes(ind);
                return (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => toggleItem(selectedIndustries, ind, setSelectedIndustries)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'bg-[#191C24] text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {ind}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2">Genres</p>
            <div className="flex flex-wrap gap-1.5">
              {GENRES.map((g) => {
                const active = selectedGenres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleItem(selectedGenres, g, setSelectedGenres)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'bg-[#191C24] text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="filter-language" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Language
              </label>
              <select
                id="filter-language"
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-2 text-xs text-white"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-country" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Country
              </label>
              <select
                id="filter-country"
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-2 text-xs text-white"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="year-from" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Year From
              </label>
              <input
                id="year-from"
                type="number"
                min={1950}
                max={2030}
                placeholder="1990"
                value={yearFrom}
                onChange={(e) => {
                  setYearFrom(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-2.5 text-xs text-white tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="year-to" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Year To
              </label>
              <input
                id="year-to"
                type="number"
                min={1950}
                max={2030}
                placeholder="2026"
                value={yearTo}
                onChange={(e) => {
                  setYearTo(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-2.5 text-xs text-white tabular-nums"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="min-rating" className="text-xs font-medium text-zinc-300">
                Minimum Rating
              </label>
              <span className="font-mono text-xs text-orange-400 tabular-nums">
                {minRating > 0 ? `${minRating.toFixed(1)}+` : 'Any'}
              </span>
            </div>
            <input
              id="min-rating"
              type="range"
              min={0}
              max={9}
              step={0.5}
              value={minRating}
              onChange={(e) => {
                setMinRating(Number(e.target.value));
                setPage(1);
              }}
              className="w-full accent-orange-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="max-runtime" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Max Runtime
              </label>
              <select
                id="max-runtime"
                value={maxRuntime}
                onChange={(e) => {
                  setMaxRuntime(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-2 text-xs text-white"
              >
                <option value="">Any duration</option>
                <option value="90">Up to 90 min</option>
                <option value="120">Up to 120 min</option>
                <option value="150">Up to 150 min</option>
                <option value="180">Up to 180 min</option>
              </select>
            </div>

            <div>
              <label htmlFor="dubbing-filter" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Dubbing
              </label>
              <select
                id="dubbing-filter"
                value={dubbing}
                onChange={(e) => {
                  setDubbing(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-2 text-xs text-white"
              >
                <option value="all">Any</option>
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Tamil">Tamil</option>
                <option value="Telugu">Telugu</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="provider-filter" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Streaming Service (when live data available)
            </label>
            <select
              id="provider-filter"
              value={provider}
              onChange={(e) => {
                setProvider(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-2.5 text-xs text-white"
            >
              {STREAMING_SERVICES.map((s) => (
                <option key={s} value={s}>
                  {s === 'all' ? 'All Streaming Services' : s}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* Results Grid */}
        <div>
          <div className="mb-4 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
            <span>{loading ? 'Updating catalog...' : `${total} titles matched`}</span>
            {totalPages > 1 && <span>Page {page} of {totalPages}</span>}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="aspect-[3/4] animate-pulse rounded-xl bg-[#14161C]" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#12141A] p-12 text-center">
              <p className="font-display text-lg font-semibold text-white">No titles match these filters</p>
              <p className="mt-1.5 text-sm text-zinc-400">
                Try broadening your industry, minimum rating, or genre selection.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
                {items.map((item) => (
                  <MediaCard key={item.key} item={item} onSelect={onSelectMedia} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-white/10 bg-[#14161C] px-4 py-2 text-xs font-medium text-zinc-200 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-zinc-400 tabular-nums">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-white/10 bg-[#14161C] px-4 py-2 text-xs font-medium text-zinc-200 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
