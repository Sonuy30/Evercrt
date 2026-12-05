import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCarousel } from '../components/media/MediaCarousel';
import { MediaCard } from '../components/cards/MediaCard';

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
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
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
              className="h-10 w-full rounded-lg border border-white/10 bg-[#14161C] pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
            />
          </div>
          {(searchQuery || selectedGenre) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedGenre('');
              }}
              className="rounded-lg border border-white/10 bg-[#14161C] px-4 py-2 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white self-start"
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
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-orange-500 text-zinc-950 font-semibold'
                    : 'bg-[#14161C] border border-white/10 text-zinc-300 hover:border-white/25'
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="aspect-[3/4] animate-pulse rounded-xl bg-[#14161C]" />
              ))}
            </div>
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
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="aspect-[3/4] animate-pulse rounded-xl bg-[#14161C]" />
          ))}
        </div>
      ) : hub ? (
        <div className="mt-4">
          <MediaCarousel
            title="Currently Airing"
            subtitle="Ongoing anime series broadcasting this week"
            items={hub.airing}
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
