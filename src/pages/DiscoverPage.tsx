import { useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  List as ListIcon,
  RotateCcw,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { MediaCard } from '../components/cards/MediaCard';
import { PosterImage } from '../components/media/PosterImage';
import { BottomSheet } from '../components/ui/BottomSheet';
import { MediaCardSkeleton } from '../components/ui/Skeleton';
import {
  getLanguageDisplayName,
  mapIndustryFilterToRegion,
  REGION_LABELS,
} from '../lib/classification';
import type { MediaFormat, MediaItem, MediaMedium, MediaRegion } from '../types/media';

export interface DiscoverPreset {
  industry?: string;
  region?: string;
  mediaType?: string;
  format?: string;
  medium?: string;
  language?: string;
  genre?: string;
  sortBy?: string;
  query?: string;
}

interface DiscoverPageProps {
  initialPreset?: DiscoverPreset;
  onSelectMedia: (key: string) => void;
}

const FORMAT_OPTIONS: Array<{ value: 'all' | MediaFormat; label: string }> = [
  { value: 'all', label: 'All Formats' },
  { value: 'film', label: 'Feature Film' },
  { value: 'series', label: 'TV Series' },
  { value: 'tv_short', label: 'Short TV' },
  { value: 'ova', label: 'OVA' },
  { value: 'ona', label: 'ONA' },
  { value: 'special', label: 'Special' },
];

const MEDIUM_OPTIONS: Array<{ value: 'all' | MediaMedium; label: string }> = [
  { value: 'all', label: 'All Mediums' },
  { value: 'live_action', label: 'Live Action' },
  { value: 'anime', label: 'Anime' },
  { value: 'other_animation', label: 'Animation' },
  { value: 'documentary', label: 'Documentary' },
  { value: 'reality', label: 'Reality' },
];

const REGION_OPTIONS: Array<{ value: MediaRegion; label: string }> = [
  { value: 'US_HOLLYWOOD', label: 'Hollywood' },
  { value: 'IN_BOLLYWOOD', label: 'Bollywood' },
  { value: 'IN_SOUTH', label: 'South Indian' },
  { value: 'IN_REGIONAL', label: 'Indian Regional' },
  { value: 'KR', label: 'Korean' },
  { value: 'JP', label: 'Japanese' },
  { value: 'CN', label: 'Chinese' },
  { value: 'TH', label: 'Thai' },
  { value: 'EUROPE', label: 'European' },
  { value: 'INTERNATIONAL', label: 'International' },
];

const LANGUAGE_OPTIONS = [
  { code: 'all', label: 'Any Language' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil (South Indian)' },
  { code: 'te', label: 'Telugu (South Indian)' },
  { code: 'ml', label: 'Malayalam (South Indian)' },
  { code: 'kn', label: 'Kannada (South Indian)' },
  { code: 'mr', label: 'Marathi' },
  { code: 'bn', label: 'Bengali' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
  { code: 'zh', label: 'Mandarin' },
  { code: 'th', label: 'Thai' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'es', label: 'Spanish' },
];

const GENRE_OPTIONS = [
  'Action',
  'Drama',
  'Thriller',
  'Mystery',
  'Crime',
  'Science Fiction',
  'Comedy',
  'Romance',
  'Fantasy',
  'Horror',
  'History',
  'Adventure',
  'Documentary',
];

export function DiscoverPage({ initialPreset, onSelectMedia }: DiscoverPageProps) {
  const [query, setQuery] = useState(initialPreset?.query || '');
  const [format, setFormat] = useState<'all' | MediaFormat>(
    (initialPreset?.format as 'all' | MediaFormat) ||
      (initialPreset?.mediaType === 'movie'
        ? 'film'
        : initialPreset?.mediaType === 'tv'
          ? 'series'
          : 'all')
  );
  const [medium, setMedium] = useState<'all' | MediaMedium>(
    (initialPreset?.medium as 'all' | MediaMedium) ||
      (initialPreset?.mediaType === 'anime'
        ? 'anime'
        : initialPreset?.mediaType === 'documentary'
          ? 'documentary'
          : 'all')
  );
  const [selectedRegions, setSelectedRegions] = useState<MediaRegion[]>(() => {
    if (initialPreset?.region) {
      return initialPreset.region
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean) as MediaRegion[];
    }
    if (initialPreset?.industry) {
      const mapped = mapIndustryFilterToRegion(initialPreset.industry);
      if (mapped) return [mapped];
    }
    return [];
  });
  const [selectedGenres, setSelectedGenres] = useState<string[]>(
    initialPreset?.genre
      ? initialPreset.genre
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean)
      : []
  );
  const [language, setLanguage] = useState(initialPreset?.language || 'all');
  const [minRating, setMinRating] = useState<number>(0);
  const [maxRuntime, setMaxRuntime] = useState<number>(0);
  const [yearFrom, setYearFrom] = useState<string>('');
  const [yearTo, setYearTo] = useState<string>('');
  const [sortBy, setSortBy] = useState<'popularity' | 'rating' | 'recent'>(
    (initialPreset?.sortBy as 'popularity' | 'rating' | 'recent') || 'popularity'
  );
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!initialPreset) return;
    setQuery(initialPreset.query || '');
    setFormat(
      (initialPreset.format as 'all' | MediaFormat) ||
        (initialPreset.mediaType === 'movie'
          ? 'film'
          : initialPreset.mediaType === 'tv'
            ? 'series'
            : 'all')
    );
    setMedium(
      (initialPreset.medium as 'all' | MediaMedium) ||
        (initialPreset.mediaType === 'anime'
          ? 'anime'
          : initialPreset.mediaType === 'documentary'
            ? 'documentary'
            : 'all')
    );
    if (initialPreset.region) {
      setSelectedRegions(
        initialPreset.region
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean) as MediaRegion[]
      );
    } else if (initialPreset.industry) {
      const mapped = mapIndustryFilterToRegion(initialPreset.industry);
      setSelectedRegions(mapped ? [mapped] : []);
    } else {
      setSelectedRegions([]);
    }
    setSelectedGenres(
      initialPreset.genre
        ? initialPreset.genre
            .split(',')
            .map((g) => g.trim())
            .filter(Boolean)
        : []
    );
    setLanguage(initialPreset.language || 'all');
    if (initialPreset.sortBy) {
      setSortBy(initialPreset.sortBy as 'popularity' | 'rating' | 'recent');
    }
    setPage(1);
  }, [initialPreset]);

  const toggleRegion = (reg: MediaRegion) => {
    setPage(1);
    setSelectedRegions((prev) =>
      prev.includes(reg) ? prev.filter((r) => r !== reg) : [...prev, reg]
    );
  };

  const toggleGenre = (g: string) => {
    setPage(1);
    setSelectedGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
    );
  };

  const resetAll = () => {
    setQuery('');
    setFormat('all');
    setMedium('all');
    setSelectedRegions([]);
    setSelectedGenres([]);
    setLanguage('all');
    setMinRating(0);
    setMaxRuntime(0);
    setYearFrom('');
    setYearTo('');
    setSortBy('popularity');
    setPage(1);
  };

  // Sync URL query params for refresh & shareability
  useEffect(() => {
    const qs = new URLSearchParams();
    if (query.trim()) qs.set('q', query.trim());
    if (format !== 'all') qs.set('format', format);
    if (medium !== 'all') qs.set('medium', medium);
    if (selectedRegions.length > 0) qs.set('region', selectedRegions.join(','));
    if (language !== 'all') qs.set('language', language);
    if (selectedGenres.length > 0) qs.set('genre', selectedGenres.join(','));
    if (sortBy !== 'popularity') qs.set('sortBy', sortBy);
    const nextUrl = qs.toString() ? `/discover?${qs.toString()}` : '/discover';
    if (window.location.pathname === '/discover') {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [query, format, medium, selectedRegions, language, selectedGenres, sortBy]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (query.trim()) qs.set('query', query.trim());
        if (format !== 'all') qs.set('format', format);
        if (medium !== 'all') qs.set('medium', medium);
        if (selectedRegions.length > 0) qs.set('regions', selectedRegions.join(','));
        if (selectedGenres.length > 0) qs.set('genres', selectedGenres.join(','));
        if (language !== 'all') qs.set('language', language);
        if (minRating > 0) qs.set('minRating', String(minRating));
        if (maxRuntime > 0) qs.set('maxRuntime', String(maxRuntime));
        if (yearFrom) qs.set('yearFrom', yearFrom);
        if (yearTo) qs.set('yearTo', yearTo);
        qs.set('sortBy', sortBy);
        qs.set('page', String(page));
        qs.set('limit', '24');

        const res = await fetch(`/api/discover?${qs.toString()}`, { signal: controller.signal });
        if (!res.ok) throw new Error('Discover failed');
        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      } catch (err: any) {
        if (err?.name !== 'AbortError') setItems([]);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    query,
    format,
    medium,
    selectedRegions,
    selectedGenres,
    language,
    minRating,
    maxRuntime,
    yearFrom,
    yearTo,
    sortBy,
    page,
  ]);

  const activeChips = useMemo(() => {
    const chips: Array<{ label: string; clear: () => void }> = [];
    if (format !== 'all') {
      chips.push({
        label: `Format: ${FORMAT_OPTIONS.find((f) => f.value === format)?.label || format}`,
        clear: () => setFormat('all'),
      });
    }
    if (medium !== 'all') {
      chips.push({
        label: `Medium: ${MEDIUM_OPTIONS.find((m) => m.value === medium)?.label || medium}`,
        clear: () => setMedium('all'),
      });
    }
    for (const r of selectedRegions) {
      chips.push({
        label: REGION_LABELS[r],
        clear: () => toggleRegion(r),
      });
    }
    for (const g of selectedGenres) {
      chips.push({
        label: g,
        clear: () => toggleGenre(g),
      });
    }
    if (language !== 'all') {
      chips.push({
        label: `Language: ${getLanguageDisplayName(language) || language}`,
        clear: () => setLanguage('all'),
      });
    }
    if (minRating > 0) {
      chips.push({ label: `Rating ${minRating}+`, clear: () => setMinRating(0) });
    }
    if (maxRuntime > 0) {
      chips.push({ label: `≤ ${maxRuntime}m`, clear: () => setMaxRuntime(0) });
    }
    if (yearFrom || yearTo) {
      chips.push({
        label: `Years: ${yearFrom || '…'}–${yearTo || '…'}`,
        clear: () => {
          setYearFrom('');
          setYearTo('');
        },
      });
    }
    return chips;
  }, [format, medium, selectedRegions, selectedGenres, language, minRating, maxRuntime, yearFrom, yearTo]);

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Keyword */}
      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
          Keyword or Creator
        </label>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Title, director, genre..."
          className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-3 py-2 text-sm text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
        />
      </div>

      {/* Format */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
          Format
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {FORMAT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setFormat(opt.value);
                setPage(1);
              }}
              className={`rounded-lg border px-2.5 py-2 text-xs font-medium text-left transition-colors ${
                format === opt.value
                  ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                  : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Medium */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
          Medium
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {MEDIUM_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setMedium(opt.value);
                setPage(1);
              }}
              className={`rounded-lg border px-2.5 py-2 text-xs font-medium text-left transition-colors ${
                medium === opt.value
                  ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                  : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Region */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
          Region &amp; Industry
        </p>
        <div className="flex flex-wrap gap-1.5">
          {REGION_OPTIONS.map((reg) => {
            const active = selectedRegions.includes(reg.value);
            return (
              <button
                key={reg.value}
                type="button"
                onClick={() => toggleRegion(reg.value)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                    : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
                }`}
              >
                {reg.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Language Facet */}
      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
          Original Language
        </label>
        <select
          value={language}
          onChange={(e) => {
            setLanguage(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-3 py-2 text-sm text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
        >
          {LANGUAGE_OPTIONS.map((l) => (
            <option key={l.code} value={l.code} className="bg-[#222A24]">
              {l.label}
            </option>
          ))}
        </select>
      </div>

      {/* Genres */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
          Genres
        </p>
        <div className="flex flex-wrap gap-1.5">
          {GENRE_OPTIONS.map((g) => {
            const active = selectedGenres.includes(g);
            return (
              <button
                key={g}
                type="button"
                onClick={() => toggleGenre(g)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                    : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      {/* Rating & Runtime */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-1.5">
            Min Rating
          </label>
          <select
            value={minRating}
            onChange={(e) => {
              setMinRating(Number(e.target.value));
              setPage(1);
            }}
            className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
          >
            <option value={0} className="bg-[#222A24]">Any Rating</option>
            <option value={6} className="bg-[#222A24]">6.0+</option>
            <option value={7} className="bg-[#222A24]">7.0+</option>
            <option value={7.5} className="bg-[#222A24]">7.5+</option>
            <option value={8} className="bg-[#222A24]">8.0+</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-1.5">
            Max Runtime
          </label>
          <select
            value={maxRuntime}
            onChange={(e) => {
              setMaxRuntime(Number(e.target.value));
              setPage(1);
            }}
            className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
          >
            <option value={0} className="bg-[#222A24]">Any Length</option>
            <option value={45} className="bg-[#222A24]">≤ 45 min</option>
            <option value={90} className="bg-[#222A24]">≤ 90 min</option>
            <option value={120} className="bg-[#222A24]">≤ 2 hours</option>
            <option value={160} className="bg-[#222A24]">≤ 2h 40m</option>
          </select>
        </div>
      </div>

      {/* Release Years */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-1.5">
            Year From
          </label>
          <input
            type="number"
            min={1920}
            max={2030}
            value={yearFrom}
            onChange={(e) => {
              setYearFrom(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. 2010"
            className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-1.5">
            Year To
          </label>
          <input
            type="number"
            min={1920}
            max={2030}
            value={yearTo}
            onChange={(e) => {
              setYearTo(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. 2026"
            className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={resetAll}
        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#2B352D] px-3 py-2 text-xs font-medium text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9] transition-colors"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 py-8 pb-16">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(232,238,228,0.10)] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
            Catalog Explorer
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F0F1E9]">
            Discover Across Every Medium &amp; Region
          </h1>
          <p className="mt-1 text-sm text-[#8B968D]">
            Combine independent format, medium, region, language, genre, rating, and runtime filters.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#222A24] px-3.5 py-2 text-xs font-semibold text-[#F0F1E9]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#A3B9A4]" />
            Filters {activeChips.length > 0 ? `(${activeChips.length})` : ''}
          </button>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as 'popularity' | 'rating' | 'recent');
              setPage(1);
            }}
            aria-label="Sort catalog"
            className="rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3 py-2 text-xs font-medium text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
          >
            <option value="popularity" className="bg-[#222A24]">Sort: Popularity</option>
            <option value="rating" className="bg-[#222A24]">Sort: Acclaimed</option>
            <option value="recent" className="bg-[#222A24]">Sort: Newest</option>
          </select>

          <div className="hidden sm:flex items-center rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'grid' ? 'bg-[#333E35] text-[#F0F1E9]' : 'text-[#8B968D] hover:text-[#F0F1E9]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'list' ? 'bg-[#333E35] text-[#F0F1E9]' : 'text-[#8B968D] hover:text-[#F0F1E9]'
              }`}
            >
              <ListIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Active filter summary */}
      {activeChips.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.clear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#A3B9A4]/35 bg-[#2B352D] px-2.5 py-1 text-xs font-medium text-[#F0F1E9] hover:bg-[#333E35]"
            >
              {chip.label}
              <X className="h-3 w-3 text-[#A3B9A4]" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAll}
            className="text-xs font-medium text-[#8B968D] hover:text-[#F0F1E9] ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-5 max-h-[calc(100vh-7rem)] overflow-y-auto no-scrollbar">
            {filterPanelContent}
          </div>
        </aside>

        <div className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs text-[#8B968D]">
            <span>
              {loading ? 'Updating catalog...' : `${total} matching ${total === 1 ? 'title' : 'titles'}`}
            </span>
            {totalPages > 1 && (
              <span className="font-mono tabular-nums">
                Page {page} / {totalPages}
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {Array.from({ length: 12 }).map((_, idx) => (
                <MediaCardSkeleton key={idx} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-12 text-center">
              <p className="font-display text-lg font-semibold text-[#F0F1E9]">
                No titles match all active filters
              </p>
              <p className="mt-2 text-sm text-[#8B968D]">
                Try broadening your language, runtime, rating floor, or region combination.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-5 rounded-lg bg-[#A3B9A4] px-4 py-2 text-sm font-semibold text-[#171D19] hover:bg-[#B6CDB6]"
              >
                Reset Filters
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {items.map((item) => (
                <MediaCard key={item.key} item={item} onSelect={onSelectMedia} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectMedia(item.key)}
                  className="flex w-full items-start gap-4 rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-3.5 text-left hover:border-[rgba(232,238,228,0.22)] hover:bg-[#2B352D] transition-colors"
                >
                  <PosterImage
                    src={item.posterUrl}
                    alt={item.title}
                    titleFallback={item.title}
                    className="h-28 w-20 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-base font-semibold text-[#F0F1E9] truncate">
                        {item.title}
                      </h3>
                      {item.rating !== null && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#C6AD7C] shrink-0">
                          <Star className="h-3.5 w-3.5 fill-[#C6AD7C] text-[#C6AD7C]" />
                          {item.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#8B968D]">
                      {[
                        item.releaseYear,
                        item.subCategory,
                        item.region !== 'UNKNOWN' ? item.industry : null,
                        item.originalLanguage ? getLanguageDisplayName(item.originalLanguage) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#B8C1B6] line-clamp-2">
                      {item.overview}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {totalPages > 1 && !loading && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#222A24] px-4 py-2 text-xs font-medium text-[#F0F1E9] disabled:opacity-40 hover:bg-[#333E35]"
              >
                Previous
              </button>
              <span className="font-mono text-xs tabular-nums text-[#8B968D]">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#222A24] px-4 py-2 text-xs font-medium text-[#F0F1E9] disabled:opacity-40 hover:bg-[#333E35]"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      <BottomSheet
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Catalog"
      >
        {filterPanelContent}
      </BottomSheet>
    </div>
  );
}
