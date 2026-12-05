import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  Check,
  LayoutGrid,
  List as ListIcon,
  RotateCcw,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCard } from '../components/cards/MediaCard';
import { PosterImage } from '../components/media/PosterImage';
import { BottomSheet } from '../components/ui/BottomSheet';
import { PosterGridSkeleton } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';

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
  const { workspace, addToWatchlist, removeFromWatchlist } = useApp();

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
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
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

  const activeFilterCount =
    (query.trim() ? 1 : 0) +
    (mediaType !== 'all' ? 1 : 0) +
    selectedIndustries.length +
    selectedGenres.length +
    (language !== 'all' ? 1 : 0) +
    (country !== 'all' ? 1 : 0) +
    (yearFrom || yearTo ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (maxRuntime ? 1 : 0) +
    (provider !== 'all' ? 1 : 0) +
    (dubbing !== 'all' ? 1 : 0);

  const filterControls = (
    <div className="space-y-6">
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
          className="h-9 w-full rounded-md border border-white/10 bg-[#090A0D] px-3 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
        />
      </div>

      <div className="border-t border-white/[0.07] pt-5">
        <p className="text-xs font-medium text-zinc-300 mb-2.5">Content Type</p>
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
              className={`rounded-md px-2.5 py-2 text-xs font-medium transition-colors text-left ${
                mediaType === t.id
                  ? 'bg-orange-500 text-zinc-950 font-semibold'
                  : 'bg-[#171A21] text-zinc-300 hover:bg-white/[0.08]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-white/[0.07] pt-5">
        <p className="text-xs font-medium text-zinc-300 mb-2.5">Industries</p>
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
                    : 'bg-[#171A21] text-zinc-300 hover:bg-white/[0.08]'
                }`}
              >
                {ind}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-white/[0.07] pt-5">
        <p className="text-xs font-medium text-zinc-300 mb-2.5">Genres</p>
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
                    : 'bg-[#171A21] text-zinc-300 hover:bg-white/[0.08]'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-white/[0.07] pt-5 grid grid-cols-2 gap-3">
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
            className="h-9 w-full rounded-md border border-white/10 bg-[#090A0D] px-2 text-xs text-white"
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
            className="h-9 w-full rounded-md border border-white/10 bg-[#090A0D] px-2 text-xs text-white"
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
            className="h-9 w-full rounded-md border border-white/10 bg-[#090A0D] px-2.5 text-xs text-white tabular-nums"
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
            className="h-9 w-full rounded-md border border-white/10 bg-[#090A0D] px-2.5 text-xs text-white tabular-nums"
          />
        </div>
      </div>

      <div className="border-t border-white/[0.07] pt-5">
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
            className="h-9 w-full rounded-md border border-white/10 bg-[#090A0D] px-2 text-xs text-white"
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
            className="h-9 w-full rounded-md border border-white/10 bg-[#090A0D] px-2 text-xs text-white"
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
          Streaming Service
        </label>
        <select
          id="provider-filter"
          value={provider}
          onChange={(e) => {
            setProvider(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-md border border-white/10 bg-[#090A0D] px-2.5 text-xs text-white"
        >
          {STREAMING_SERVICES.map((s) => (
            <option key={s} value={s}>
              {s === 'all' ? 'All Streaming Services' : s}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 pb-20 sm:px-6 lg:px-8">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-xs font-medium text-orange-400">Catalog Explorer</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Discover Global Cinema & Series
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Combine industries, genres, languages, release eras, and ratings simultaneously.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="inline-flex lg:hidden items-center gap-2 rounded-md border border-white/12 bg-[#111318] px-3.5 py-2 text-xs font-medium text-zinc-100"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="font-mono text-orange-400 tabular-nums">({activeFilterCount})</span>
            )}
          </button>

          {/* Grid / List View Switcher */}
          <div
            role="group"
            aria-label="Result view mode"
            className="flex items-center rounded-md border border-white/10 bg-[#111318] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#1F232D] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#1F232D] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <ListIcon className="h-4 w-4" />
            </button>
          </div>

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
            className="h-9 rounded-md border border-white/10 bg-[#111318] px-3 text-xs font-medium text-zinc-100 focus:border-orange-500/60 focus:outline-none"
          >
            <option value="popularity">Most Popular</option>
            <option value="rating">Top Rated</option>
            <option value="recent">Recently Released</option>
          </select>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#111318] px-3 py-2 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Active Filter Removers */}
      {activeFilterCount > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-zinc-500 mr-1">Active:</span>
          {mediaType !== 'all' && (
            <button
              type="button"
              onClick={() => setMediaType('all')}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50"
            >
              Type: {mediaType}
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          )}
          {selectedIndustries.map((ind) => (
            <button
              key={ind}
              type="button"
              onClick={() => toggleItem(selectedIndustries, ind, setSelectedIndustries)}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50"
            >
              {ind}
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          ))}
          {selectedGenres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => toggleItem(selectedGenres, g, setSelectedGenres)}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50"
            >
              {g}
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          ))}
          {minRating > 0 && (
            <button
              type="button"
              onClick={() => setMinRating(0)}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50 tabular-nums"
            >
              Rating {minRating.toFixed(1)}+
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          )}
          {language !== 'all' && (
            <button
              type="button"
              onClick={() => setLanguage('all')}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50"
            >
              Language: {LANGUAGES.find((l) => l.code === language)?.label || language}
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          )}
          {country !== 'all' && (
            <button
              type="button"
              onClick={() => setCountry('all')}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50"
            >
              Country: {country}
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          )}
          {(yearFrom || yearTo) && (
            <button
              type="button"
              onClick={() => {
                setYearFrom('');
                setYearTo('');
              }}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50 tabular-nums"
            >
              Years: {yearFrom || '…'}–{yearTo || '…'}
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          )}
          {maxRuntime && (
            <button
              type="button"
              onClick={() => setMaxRuntime('')}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50 tabular-nums"
            >
              Up to {maxRuntime}m
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          )}
          {provider !== 'all' && (
            <button
              type="button"
              onClick={() => setProvider('all')}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50"
            >
              Service: {provider}
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          )}
          {dubbing !== 'all' && (
            <button
              type="button"
              onClick={() => setDubbing('all')}
              className="inline-flex items-center gap-1 rounded bg-[#171A21] border border-white/10 px-2.5 py-1 text-zinc-200 hover:border-orange-500/50"
            >
              Dub: {dubbing}
              <X className="h-3 w-3 text-zinc-400" />
            </button>
          )}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        {/* Desktop Filter Rail */}
        <aside className="hidden lg:block rounded-lg border border-white/[0.08] bg-[#111318] p-5 h-fit">
          {filterControls}
        </aside>

        {/* Results Panel */}
        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
            <span>{loading ? 'Updating catalog...' : `${total} titles matched`}</span>
            {totalPages > 1 && <span>Page {page} of {totalPages}</span>}
          </div>

          {loading ? (
            <PosterGridSkeleton count={8} />
          ) : items.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#111318] p-12 text-center">
              <p className="font-display text-lg font-semibold text-white">
                No titles match these filters
              </p>
              <p className="mt-1.5 text-sm text-zinc-400">
                Try broadening your industry, minimum rating, or genre selection.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-md bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              {viewMode === 'grid' ? (
                <motion.div
                  key="discover-grid"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.16 }}
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5"
                >
                  {items.map((item) => (
                    <MediaCard key={item.key} item={item} onSelect={onSelectMedia} />
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="discover-list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.16 }}
                  className="divide-y divide-white/[0.07] border-t border-b border-white/[0.07]"
                >
                  {items.map((item) => {
                    const inWatchlist = workspace.watchlist.some((w) => w.mediaKey === item.key);
                    return (
                      <article
                        key={item.key}
                        className="flex items-start gap-4 py-4 hover:bg-white/[0.02] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectMedia(item.key)}
                          className="h-28 w-[76px] shrink-0 overflow-hidden rounded border border-white/10 bg-[#14171E]"
                        >
                          <PosterImage
                            src={item.posterUrl}
                            alt={item.title}
                            titleFallback={item.title}
                            className="h-full w-full object-cover"
                          />
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onSelectMedia(item.key)}
                                className="text-left font-display text-base font-semibold text-white hover:text-orange-400 transition-colors"
                              >
                                {item.title}
                              </button>
                              <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                                {item.releaseYear || 'Upcoming'} · {item.subCategory} · {item.industry}
                                {item.runtimeMinutes ? ` · ${item.runtimeMinutes}m` : ''}
                                {item.rating !== null && (
                                  <span className="ml-2 inline-flex items-center gap-1 text-zinc-200 font-medium">
                                    <Star className="h-3 w-3 fill-orange-400 text-orange-400" aria-hidden="true" />
                                    {item.rating.toFixed(1)} {item.ratingSource}
                                  </span>
                                )}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                inWatchlist ? removeFromWatchlist(item.key) : addToWatchlist(item)
                              }
                              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors shrink-0 ${
                                inWatchlist
                                  ? 'bg-orange-500 border-orange-400 text-zinc-950 font-semibold'
                                  : 'border-white/12 bg-[#14171E] text-zinc-200 hover:border-orange-500/50'
                              }`}
                            >
                              {inWatchlist ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Bookmark className="h-3.5 w-3.5" />
                              )}
                              {inWatchlist ? 'In Watchlist' : 'Watchlist'}
                            </button>
                          </div>

                          {item.genres.length > 0 && (
                            <p className="mt-1.5 text-xs text-zinc-500">
                              {item.genres.join(', ')}
                            </p>
                          )}
                          {item.overview && (
                            <p className="mt-2 text-sm text-zinc-300 line-clamp-2 max-w-3xl">
                              {item.overview}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </motion.div>
              )}

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-md border border-white/10 bg-[#111318] px-4 py-2 text-xs font-medium text-zinc-200 disabled:opacity-40 hover:border-white/25"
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
                    className="rounded-md border border-white/10 bg-[#111318] px-4 py-2 text-xs font-medium text-zinc-200 disabled:opacity-40 hover:border-white/25"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Drawer */}
      <BottomSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter Catalog"
        subtitle={`${total} matching titles`}
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-md border border-white/12 bg-[#171A21] px-4 py-2.5 text-xs font-medium text-zinc-200"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="flex-1 rounded-md bg-orange-500 px-4 py-2.5 text-xs font-semibold text-zinc-950"
            >
              Show {total} Results
            </button>
          </div>
        }
      >
        {filterControls}
      </BottomSheet>
    </div>
  );
}
