import { useEffect, useState } from 'react';
import { Bookmark, Check, Compass, Play, Sparkles, Star } from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCarousel } from '../components/media/MediaCarousel';
import { PosterImage } from '../components/media/PosterImage';
import { useApp } from '../context/AppContext';

interface HomePageProps {
  onSelectMedia: (key: string) => void;
  onNavigateDiscover: (preset?: { industry?: string; mediaType?: string; sortBy?: string }) => void;
  onNavigateRecommend: () => void;
  onFindSimilar: (key: string) => void;
  onNavigateAnime: () => void;
}

interface HomePayload {
  tmdbConfigured: boolean;
  featured: MediaItem;
  heroSpotlight: MediaItem[];
  trendingMovies: MediaItem[];
  trendingTv: MediaItem[];
  popularHollywood: MediaItem[];
  popularBollywood: MediaItem[];
  southIndianHighlights: MediaItem[];
  popularAnime: MediaItem[];
  koreanDramas: MediaItem[];
  chineseDramas: MediaItem[];
  topRatedMovies: MediaItem[];
  topRatedSeries: MediaItem[];
  recentlyReleased: MediaItem[];
  upcomingReleases: MediaItem[];
  hiddenGems: MediaItem[];
  recommendedForYou: MediaItem[];
  continueDiscovering: MediaItem[];
}

const INDUSTRY_SHORTCUTS = [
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
];

export function HomePage({
  onSelectMedia,
  onNavigateDiscover,
  onNavigateRecommend,
  onFindSimilar,
  onNavigateAnime,
}: HomePageProps) {
  const { workspace, addToWatchlist, removeFromWatchlist } = useApp();
  const [data, setData] = useState<HomePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/home')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load discovery feed');
        return res.json();
      })
      .then((json) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to connect to EverCtrl server.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        <div className="h-[420px] w-full animate-pulse rounded-2xl bg-[#14161C]" />
        {[1, 2, 3].map((row) => (
          <div key={row} className="space-y-3">
            <div className="h-6 w-48 animate-pulse rounded bg-white/10" />
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
              {[1, 2, 3, 4, 5, 6].map((c) => (
                <div key={c} className="aspect-[3/4] animate-pulse rounded-xl bg-[#14161C]" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-white">Discovery Feed Unavailable</h1>
        <p className="mt-2 text-sm text-zinc-400">{error || 'Please refresh to try again.'}</p>
      </div>
    );
  }

  const spotlight = data.heroSpotlight?.length ? data.heroSpotlight : [data.featured];
  const activeHero = spotlight[heroIdx % spotlight.length] || data.featured;
  const inWatchlist = workspace.watchlist.some((w) => w.mediaKey === activeHero.key);

  return (
    <div className="pb-16">
      {/* 1. Cinematic Featured Title Section */}
      <section aria-label="Featured spotlight" className="relative overflow-hidden border-b border-white/[0.08]">
        <div className="absolute inset-0">
          <PosterImage
            src={activeHero.backdropUrl || activeHero.posterUrl}
            alt={`${activeHero.title} backdrop`}
            titleFallback={activeHero.title}
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0C0F] via-[#0B0C0F]/85 to-[#0B0C0F]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0F] via-transparent to-[#0B0C0F]/40" />
        </div>

        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-orange-400">
              Featured Spotlight · {activeHero.industry} {activeHero.subCategory}
            </p>

            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
              {activeHero.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-300 tabular-nums">
              <span>{activeHero.releaseYear || 'Upcoming'}</span>
              {activeHero.runtimeMinutes && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{activeHero.runtimeMinutes} min</span>
                </>
              )}
              {activeHero.seasons && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{activeHero.seasons} Seasons</span>
                </>
              )}
              {activeHero.rating !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-white font-semibold">
                    <Star className="h-3.5 w-3.5 fill-orange-400 text-orange-400" aria-hidden="true" />
                    {activeHero.rating.toFixed(1)} {activeHero.ratingSource}
                  </span>
                </>
              )}
              {activeHero.genres.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-zinc-400">{activeHero.genres.slice(0, 3).join(', ')}</span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm sm:text-base leading-relaxed text-zinc-300 line-clamp-3 max-w-xl">
              {activeHero.overview}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectMedia(activeHero.key)}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Explore Title
              </button>

              <button
                type="button"
                onClick={() =>
                  inWatchlist ? removeFromWatchlist(activeHero.key) : addToWatchlist(activeHero)
                }
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#14161C]/90 px-4 py-2.5 text-sm font-medium text-zinc-100 hover:border-orange-500/50 transition-colors whitespace-nowrap"
              >
                {inWatchlist ? <Check className="h-4 w-4 text-orange-400" /> : <Bookmark className="h-4 w-4" />}
                {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
              </button>

              <button
                type="button"
                onClick={() => onFindSimilar(activeHero.key)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#14161C]/90 px-4 py-2.5 text-sm font-medium text-zinc-100 hover:border-orange-500/50 transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-orange-400" aria-hidden="true" />
                Find Similar
              </button>
            </div>
          </div>

          {/* Spotlight Switcher & Discovery Prompt */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center gap-2">
              {spotlight.map((s, idx) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setHeroIdx(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    idx === heroIdx
                      ? 'bg-white/15 text-white border border-white/25'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {s.title}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onNavigateRecommend}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-400 hover:text-orange-300 transition-colors whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Not sure what to watch? Launch Recommendation Wizard
            </button>
          </div>
        </div>
      </section>

      {/* Regional & Industry Quick-Jump Bar */}
      <div className="border-b border-white/[0.06] bg-[#0E1015]">
        <div className="mx-auto flex max-w-[1400px] items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8 no-scrollbar">
          <span className="text-xs font-medium text-zinc-500 mr-1 whitespace-nowrap shrink-0">
            Industries:
          </span>
          {INDUSTRY_SHORTCUTS.map((industry) => (
            <button
              key={industry}
              type="button"
              onClick={() => onNavigateDiscover({ industry })}
              className="rounded-lg border border-white/10 bg-[#14161C] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {industry}
            </button>
          ))}
          <button
            type="button"
            onClick={onNavigateAnime}
            className="rounded-lg border border-white/10 bg-[#14161C] px-3 py-1.5 text-xs font-medium text-orange-300 hover:border-orange-500/50 transition-colors whitespace-nowrap shrink-0"
          >
            Anime Hub
          </button>
          <button
            type="button"
            onClick={() => onNavigateDiscover({ mediaType: 'documentary' })}
            className="rounded-lg border border-white/10 bg-[#14161C] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Documentaries
          </button>
        </div>
      </div>

      {/* Main 16 Discovery Carousels */}
      <div className="mx-auto max-w-[1400px] px-4 pt-4 sm:px-6 lg:px-8">
        <MediaCarousel
          id="trending-movies"
          title="Trending Movies"
          subtitle="Popular films capturing global audiences right now"
          items={data.trendingMovies}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ mediaType: 'movie' })}
        />

        <MediaCarousel
          id="trending-tv"
          title="Trending TV Shows"
          subtitle="Binge-worthy television series and web originals"
          items={data.trendingTv}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ mediaType: 'tv' })}
        />

        <MediaCarousel
          id="popular-hollywood"
          title="Popular Hollywood"
          subtitle="Major studio releases and acclaimed English cinema"
          items={data.popularHollywood}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ industry: 'Hollywood' })}
        />

        <MediaCarousel
          id="popular-bollywood"
          title="Popular Bollywood"
          subtitle="Hindi cinema, thrillers, and acclaimed Indian web series"
          items={data.popularBollywood}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ industry: 'Bollywood' })}
        />

        <MediaCarousel
          id="south-indian"
          title="South Indian Highlights"
          subtitle="Standout Tamil, Telugu, Malayalam, and Kannada cinema"
          items={data.southIndianHighlights}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ industry: 'South Indian' })}
        />

        <MediaCarousel
          id="popular-anime"
          title="Popular Anime"
          subtitle="Live catalog powered by AniList"
          items={data.popularAnime}
          onSelectMedia={onSelectMedia}
          onExploreMore={onNavigateAnime}
        />

        <MediaCarousel
          id="korean-dramas"
          title="Korean Dramas & Cinema"
          subtitle="Critically acclaimed K-dramas and Seoul cinema"
          items={data.koreanDramas}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ industry: 'Korean' })}
        />

        <MediaCarousel
          id="chinese-dramas"
          title="Chinese Dramas"
          subtitle="C-dramas, wuxia epics, and speculative fiction"
          items={data.chineseDramas}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ industry: 'Chinese' })}
        />

        <MediaCarousel
          id="top-rated-movies"
          title="Top Rated Movies"
          subtitle="Ranked with vote-confidence weighting across regions"
          items={data.topRatedMovies}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ mediaType: 'movie', sortBy: 'rating' })}
        />

        <MediaCarousel
          id="top-rated-series"
          title="Top Rated Series"
          subtitle="Highest-rated dramas, thrillers, and limited series"
          items={data.topRatedSeries}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ mediaType: 'tv', sortBy: 'rating' })}
        />

        <MediaCarousel
          id="recently-released"
          title="Recently Released"
          subtitle="Fresh releases across theaters and streaming"
          items={data.recentlyReleased}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ sortBy: 'recent' })}
        />

        <MediaCarousel
          id="upcoming-releases"
          title="Upcoming Releases"
          subtitle="Anticipated films and returning anime seasons"
          items={data.upcomingReleases}
          onSelectMedia={onSelectMedia}
        />

        <MediaCarousel
          id="hidden-gems"
          title="Hidden Gems"
          subtitle="Distinctive high-rated titles beyond the mainstream spotlight"
          items={data.hiddenGems}
          onSelectMedia={onSelectMedia}
        />

        <MediaCarousel
          id="recommended-for-you"
          title="Recommended For You"
          subtitle="Curated picks tailored for broad discovery — refine in Recommend"
          items={data.recommendedForYou}
          onSelectMedia={onSelectMedia}
          onExploreMore={onNavigateRecommend}
        />

        <MediaCarousel
          id="continue-discovering"
          title="Continue Discovering"
          subtitle="Documentaries, Thai thrillers, European series, and Japanese cinema"
          items={data.continueDiscovering}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover()}
        />

        {!data.tmdbConfigured && (
          <div className="mt-8 rounded-xl border border-white/10 bg-[#14161C] p-4 text-xs text-zinc-400">
            Live AniList GraphQL and TVmaze feeds are active. To enable live TMDB movie/TV discovery, trailers, and regional streaming providers, configure <span className="font-mono text-zinc-200">TMDB_READ_ACCESS_TOKEN</span> in server secrets.
          </div>
        )}
      </div>
    </div>
  );
}
