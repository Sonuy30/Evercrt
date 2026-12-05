import { useEffect, useState } from 'react';
import { Search, Tv, X } from 'lucide-react';
import { MediaCard } from '../components/cards/MediaCard';
import { MediaCarousel } from '../components/media/MediaCarousel';
import { MediaCardSkeleton } from '../components/ui/Skeleton';
import type { MediaItem } from '../types/media';

interface AniListHubPayload {
  trending: MediaItem[];
  popular: MediaItem[];
  topRated: MediaItem[];
  airing: MediaItem[];
  upcoming: MediaItem[];
  movies: MediaItem[];
  seasonal: MediaItem[];
  tvShort: MediaItem[];
  ova: MediaItem[];
  ona: MediaItem[];
  special: MediaItem[];
}

interface AnimePageProps {
  onSelectMedia: (key: string) => void;
}

const ANIME_GENRES = [
  'Action',
  'Adventure',
  'Drama',
  'Fantasy',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
];

const ANIME_FORMATS = [
  { value: '', label: 'All Formats' },
  { value: 'TV', label: 'TV Series' },
  { value: 'MOVIE', label: 'Anime Films' },
  { value: 'TV_SHORT', label: 'Short TV' },
  { value: 'OVA', label: 'OVA' },
  { value: 'ONA', label: 'ONA' },
  { value: 'SPECIAL', label: 'Special' },
];

export function AnimePage({ onSelectMedia }: AnimePageProps) {
  const [hub, setHub] = useState<AniListHubPayload | null>(null);
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('');
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  const isFiltering = Boolean(query.trim() || selectedGenre || selectedFormat);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (isFiltering) setSearching(true);
      try {
        const qs = new URLSearchParams();
        if (query.trim()) qs.set('q', query.trim());
        if (selectedGenre) qs.set('genre', selectedGenre);
        if (selectedFormat) qs.set('format', selectedFormat);
        const res = await fetch(`/api/anime?${qs.toString()}`, { signal: controller.signal });
        if (!res.ok) throw new Error('Anime fetch failed');
        const data = await res.json();
        setHub(data.hub);
        setSearchResults(data.searchResults || []);
      } catch (err: any) {
        if (err?.name !== 'AbortError') setSearchResults([]);
      } finally {
        setLoading(false);
        setSearching(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, selectedGenre, selectedFormat, isFiltering]);

  return (
    <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 py-8 pb-16 space-y-10">
      {/* Editorial Anime Hub Header */}
      <section className="rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
              <Tv className="h-3.5 w-3.5" />
              Dedicated Anime Experience · Powered by AniList
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F0F1E9]">
              Anime Hub
            </h1>
            <p className="mt-2 text-sm text-[#B8C1B6] leading-relaxed">
              Explore seasonal releases, feature films, short TV series, OVAs, ONAs, specials, and verified character &amp; voice actor credits—cleanly separated from live-action cinema.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8B968D]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anime titles..."
                className="h-10 w-full rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#171D19] pl-9 pr-8 text-sm text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear anime search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B968D] hover:text-[#F0F1E9]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              aria-label="Filter by anime format"
              className="h-10 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#171D19] px-3 text-xs font-medium text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
            >
              {ANIME_FORMATS.map((f) => (
                <option key={f.value || 'all'} value={f.value} className="bg-[#222A24]">
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Genre bar */}
        <div className="mt-5 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedGenre('')}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              !selectedGenre
                ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
            }`}
          >
            All Genres
          </button>
          {ANIME_GENRES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGenre((prev) => (prev === g ? '' : g))}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                selectedGenre === g
                  ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                  : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </section>

      {/* Filtered Results */}
      {isFiltering && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">
              Matching Anime
              {selectedGenre ? ` · ${selectedGenre}` : ''}
              {selectedFormat ? ` · ${ANIME_FORMATS.find((f) => f.value === selectedFormat)?.label}` : ''}
            </h2>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedGenre('');
                setSelectedFormat('');
              }}
              className="text-xs font-medium text-[#A3B9A4] hover:underline"
            >
              Reset filters
            </button>
          </div>

          {searching ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <MediaCardSkeleton key={i} />
              ))}
            </div>
          ) : searchResults.length === 0 ? (
            <div className="rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-10 text-center text-sm text-[#8B968D]">
              No anime titles matched your search criteria.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
              {searchResults.map((item) => (
                <MediaCard key={item.key} item={item} onSelect={onSelectMedia} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Curated AniList Format & Season Sections */}
      {loading || !hub ? (
        <div className="space-y-10">
          {[0, 1, 2].map((r) => (
            <div key={r} className="flex gap-4 overflow-hidden">
              {Array.from({ length: 7 }).map((_, i) => (
                <MediaCardSkeleton key={i} />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-12">
          <MediaCarousel
            kicker="Right Now"
            title="Trending Anime"
            items={hub.trending}
            onSelect={onSelectMedia}
            ranked
          />
          <MediaCarousel
            kicker="Broadcast"
            title="Currently Airing"
            items={hub.airing}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="Current Season"
            title="Seasonal Spotlight"
            items={hub.seasonal}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="TV Series"
            title="Popular Anime TV"
            items={hub.popular}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="Theatrical"
            title="Acclaimed Anime Films"
            items={hub.movies}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="On The Horizon"
            title="Upcoming Anime"
            items={hub.upcoming}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="Short Format"
            title="Short TV Series"
            items={hub.tvShort}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="Original Video Animation"
            title="Anime OVAs"
            items={hub.ova}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="Original Net Animation"
            title="Anime ONAs"
            items={hub.ona}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="Bonus & Side Stories"
            title="Anime Specials"
            items={hub.special}
            onSelect={onSelectMedia}
          />
          <MediaCarousel
            kicker="All-Time Acclaim"
            title="Top Rated Anime"
            items={hub.topRated}
            onSelect={onSelectMedia}
            ranked
          />
        </div>
      )}
    </div>
  );
}
