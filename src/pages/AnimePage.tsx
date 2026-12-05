import { useEffect, useState } from 'react';
import { Play, Search, Star } from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCarousel } from '../components/media/MediaCarousel';
import { MediaCard } from '../components/cards/MediaCard';
import { PosterImage } from '../components/media/PosterImage';
import { PosterGridSkeleton } from '../components/ui/Skeleton';

interface AnimePageProps {
  onSelectMedia: (key: string) => void;
}

const ANIME_GENRES = [
  'Action',
  'Adventure',
  'Comedy',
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

interface AnimeHubData {
  popular: MediaItem[];
  topRated: MediaItem[];
  airing: MediaItem[];
  upcoming: MediaItem[];
  movies: MediaItem[];
  seasonal: MediaItem[];
}

export function AnimePage({ onSelectMedia }: AnimePageProps) {
  const [hub, setHub] = useState<AnimeHubData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetch('/api/anime')
      .then((r) => r.json())
      .then((data) => {
        setHub(data.hub || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q && !selectedGenre) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (selectedGenre) params.set('genre', selectedGenre);
        const res = await fetch(`/api/anime?${params.toString()}`);
        const data = await res.json();
        setSearchResults(data.searchResults || []);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedGenre]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 pb-20 sm:px-6 lg:px-8">
      <div className="border-b border-white/[0.08] pb-6">
        <p className="text-xs font-medium text-orange-400">Powered by AniList GraphQL</p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Japanese Anime Discovery
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400 max-w-2xl">
          Explore currently airing shows, seasonal highlights, anime films, characters, Japanese voice actors, and studios.
        </p>

        <div className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="anime-search-input" className="sr-only">
              Search anime titles
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              id="anime-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search anime by English, Romaji, or Japanese title..."
              className="h-10 w-full rounded-md border border-white/10 bg-[#111318] pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
            />
          </div>
          {(searchQuery || selectedGenre) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedGenre('');
              }}
              className="rounded-md border border-white/10 bg-[#111318] px-4 py-2 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white self-start"
            >
              Clear Filter
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {ANIME_GENRES.map((genre) => {
            const active = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(active ? '' : genre)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-orange-500 text-zinc-950 font-semibold'
                    : 'bg-[#111318] border border-white/10 text-zinc-300 hover:border-white/25'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </div>

      {searchQuery.trim() || selectedGenre ? (
        <div className="mt-8">
          <h2 className="font-display text-xl font-semibold text-white mb-4">
            {selectedGenre ? `${selectedGenre} Anime` : `Results for "${searchQuery}"`}
          </h2>
          {searching ? (
            <PosterGridSkeleton count={5} />
          ) : searchResults.length === 0 ? (
            <p className="text-sm text-zinc-400">No anime matched that search.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
              {searchResults.map((item) => (
                <MediaCard key={item.key} item={item} onSelect={onSelectMedia} />
              ))}
            </div>
          )}
        </div>
      ) : loading ? (
        <div className="mt-8">
          <PosterGridSkeleton count={6} />
        </div>
      ) : hub ? (
        <div className="mt-6 space-y-2">
          {(hub.seasonal?.[0] || hub.popular?.[0]) && (() => {
            const spotlight = hub.seasonal?.[0] || hub.popular[0];
            return (
              <section
                aria-label="Anime spotlight"
                className="relative mb-6 overflow-hidden rounded-xl border border-white/[0.08] bg-[#111318]"
              >
                <div className="absolute inset-0">
                  <PosterImage
                    src={spotlight.backdropUrl || spotlight.posterUrl}
                    alt=""
                    titleFallback={spotlight.title}
                    className="h-full w-full object-cover opacity-35"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#090A0D] via-[#090A0D]/85 to-[#090A0D]/45" />
                </div>

                <div className="relative grid grid-cols-1 md:grid-cols-[1fr_170px] items-center gap-6 p-6 sm:p-8">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-orange-400">
                      Seasonal Spotlight · {spotlight.subCategory}
                    </p>
                    <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                      {spotlight.title}
                    </h2>
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-zinc-300 tabular-nums">
                      <span>{spotlight.releaseYear || 'Airing'}</span>
                      {spotlight.episodes && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{spotlight.episodes} Episodes</span>
                        </>
                      )}
                      {spotlight.rating !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-white">
                            <Star className="h-3.5 w-3.5 fill-orange-400 text-orange-400" aria-hidden="true" />
                            {spotlight.rating.toFixed(1)} {spotlight.ratingSource}
                          </span>
                        </>
                      )}
                      {spotlight.genres.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-zinc-400">{spotlight.genres.slice(0, 3).join(', ')}</span>
                        </>
                      )}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-300 line-clamp-3 max-w-2xl">
                      {spotlight.overview}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectMedia(spotlight.key)}
                      className="mt-5 inline-flex items-center gap-2 rounded-md bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      Explore Series
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectMedia(spotlight.key)}
                    aria-label={`View ${spotlight.title}`}
                    className="hidden md:block aspect-[2/3] w-[170px] overflow-hidden rounded-lg border border-white/20 bg-[#14171E] shadow-2xl"
                  >
                    <PosterImage
                      src={spotlight.posterUrl}
                      alt={spotlight.title}
                      titleFallback={spotlight.title}
                      className="h-full w-full object-cover"
                    />
                  </button>
                </div>
              </section>
            );
          })()}

          <MediaCarousel
            title="Currently Airing"
            subtitle="Ongoing anime series broadcasting this week"
            items={hub.airing}
            variant="landscape"
            onSelectMedia={onSelectMedia}
          />
          <MediaCarousel
            title="Seasonal Anime"
            subtitle="Current season standouts"
            items={hub.seasonal}
            onSelectMedia={onSelectMedia}
          />
          <MediaCarousel
            title="Popular Anime"
            subtitle="Most followed series across global fans"
            items={hub.popular}
            onSelectMedia={onSelectMedia}
          />
          <MediaCarousel
            title="Top-Rated Anime"
            subtitle="Highest community scores on AniList"
            items={hub.topRated}
            ranked
            onSelectMedia={onSelectMedia}
          />
          <MediaCarousel
            title="Anime Movies"
            subtitle="Theatrical animated features"
            items={hub.movies}
            onSelectMedia={onSelectMedia}
          />
          <MediaCarousel
            title="Upcoming Anime"
            subtitle="Announced adaptations and upcoming seasons"
            items={hub.upcoming}
            onSelectMedia={onSelectMedia}
          />
        </div>
      ) : (
        <p className="mt-8 text-sm text-zinc-400">Anime catalog temporarily unavailable.</p>
      )}
    </div>
  );
}
