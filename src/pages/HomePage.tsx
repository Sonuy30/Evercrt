import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Info,
  Sparkles,
  Star,
  Tv,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MediaCarousel } from '../components/media/MediaCarousel';
import { PosterImage } from '../components/media/PosterImage';
import { HeroSkeleton, MediaCardSkeleton } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';
import { getLanguageDisplayName } from '../lib/classification';
import type { MediaItem } from '../types/media';
import type { DiscoverPreset } from './DiscoverPage';

interface HomeDashboardPayload {
  featured: MediaItem;
  heroSpotlight: MediaItem[];
  isPersonalized: boolean;
  trendingMovies: MediaItem[];
  trendingTv: MediaItem[];
  popularHollywood: MediaItem[];
  popularBollywood: MediaItem[];
  southIndianHighlights: MediaItem[];
  indianRegional: MediaItem[];
  popularAnime: MediaItem[];
  koreanDramas: MediaItem[];
  chineseDramas: MediaItem[];
  topRatedMovies: MediaItem[];
  topRatedSeries: MediaItem[];
  recentlyReleased: MediaItem[];
  upcomingReleases: MediaItem[];
  hiddenGems: MediaItem[];
  popularAndAcclaimed: MediaItem[];
  recommendedForYou: MediaItem[];
  continueDiscovering: MediaItem[];
}

interface HomePageProps {
  onSelectMedia: (key: string) => void;
  onNavigateDiscover: (preset?: DiscoverPreset) => void;
  onNavigateRecommend: () => void;
  onFindSimilar: (key: string) => void;
  onNavigateAnime: () => void;
}

const SLIDE_DURATION_MS = 7500;

export function HomePage({
  onSelectMedia,
  onNavigateDiscover,
  onNavigateRecommend,
  onFindSimilar,
  onNavigateAnime,
}: HomePageProps) {
  const { workspace, addToWatchlist, removeFromWatchlist, getToken } = useApp();
  const [data, setData] = useState<HomeDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const res = await fetch('/api/home', {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (!res.ok) throw new Error('Failed to load discovery feed');
        const json = await res.json();
        if (active) setData(json);
      } catch (err: any) {
        if (active) setError(err?.message || 'Unable to load catalog.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [getToken]);

  const slides = data?.heroSpotlight?.length
    ? data.heroSpotlight
    : data?.featured
      ? [data.featured]
      : [];

  useEffect(() => {
    if (slides.length <= 1 || heroPaused) return;
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [slides.length, heroPaused]);

  if (loading) {
    return (
      <div className="pb-16">
        <HeroSkeleton />
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 pt-10 space-y-10">
          {[0, 1].map((row) => (
            <div key={row}>
              <div className="h-6 w-52 rounded bg-[#222A24] mb-4" />
              <div className="flex gap-4 overflow-hidden">
                {Array.from({ length: 7 }).map((_, i) => (
                  <MediaCardSkeleton key={i} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 py-20 text-center">
        <p className="text-lg font-medium text-[#F0F1E9]">Unable to load discovery feed</p>
        <p className="mt-2 text-sm text-[#8B968D]">{error || 'Please refresh the page.'}</p>
      </div>
    );
  }

  const activeHero = slides[heroIdx % slides.length] || data.featured;
  const heroSaved = workspace.watchlist.some((w) => w.mediaKey === activeHero.key);

  const heroMetaParts = [
    activeHero.releaseYear ? String(activeHero.releaseYear) : null,
    activeHero.subCategory,
    activeHero.region !== 'UNKNOWN' ? activeHero.industry : null,
    activeHero.originalLanguage ? getLanguageDisplayName(activeHero.originalLanguage) : null,
  ].filter(Boolean);

  return (
    <div className="pb-16">
      {/* Cinematic Layered Hero Spotlight */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative w-full min-h-[460px] h-[66vh] max-h-[640px] overflow-hidden border-b border-[rgba(232,238,228,0.10)] bg-[#171D19]"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeHero.key}
            initial={{ opacity: 0.2, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.15 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <img
              src={activeHero.backdropUrl || activeHero.posterUrl}
              alt={activeHero.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#171D19] via-[#171D19]/78 to-[#171D19]/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171D19] via-[#171D19]/30 to-[#171D19]/25" />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 mx-auto flex h-full max-w-[1380px] flex-col justify-end px-4 sm:px-6 lg:px-10 pb-14">
          <div className="max-w-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#B8C1B6]">
              <span className="uppercase tracking-[0.14em] text-[#A3B9A4] font-semibold">
                Featured Spotlight
              </span>
              <span className="text-[#8B968D]">·</span>
              <span>{heroMetaParts.join(' · ')}</span>
              {activeHero.rating !== null && (
                <>
                  <span className="text-[#8B968D]">·</span>
                  <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#C6AD7C]">
                    <Star className="h-3.5 w-3.5 fill-[#C6AD7C] text-[#C6AD7C]" />
                    {activeHero.rating.toFixed(1)}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#F0F1E9] leading-[1.08]">
              {activeHero.title}
            </h1>

            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#B8C1B6] line-clamp-3 max-w-xl">
              {activeHero.overview}
            </p>

            {activeHero.genres.length > 0 && (
              <p className="mt-3 text-xs text-[#8B968D]">
                {activeHero.genres.slice(0, 4).join('  /  ')}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectMedia(activeHero.key)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#A3B9A4] px-5 py-2.5 text-sm font-semibold text-[#171D19] hover:bg-[#B6CDB6] transition-colors"
              >
                <Info className="h-4 w-4" />
                Explore Details
              </button>

              <button
                type="button"
                onClick={() =>
                  heroSaved
                    ? removeFromWatchlist(activeHero.key)
                    : addToWatchlist(activeHero, 'plan_to_watch')
                }
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                  heroSaved
                    ? 'border-[#A3B9A4]/60 bg-[#2B352D] text-[#F0F1E9]'
                    : 'border-[rgba(232,238,228,0.18)] bg-[#222A24]/85 text-[#F0F1E9] hover:bg-[#333E35]'
                }`}
              >
                {heroSaved ? <BookmarkCheck className="h-4 w-4 text-[#A3B9A4]" /> : <Bookmark className="h-4 w-4" />}
                {heroSaved ? 'In Library' : 'Plan to Watch'}
              </button>

              <button
                type="button"
                onClick={() => onFindSimilar(activeHero.key)}
                className="inline-flex items-center gap-2 rounded-lg border border-[rgba(232,238,228,0.16)] bg-[#171D19]/75 px-4 py-2.5 text-sm font-medium text-[#B8C1B6] hover:bg-[#2B352D] hover:text-[#F0F1E9] transition-colors"
              >
                <Sparkles className="h-4 w-4 text-[#A3B9A4]" />
                Find Similar
              </button>
            </div>
          </div>

          {/* Centered Slide Indicators */}
          {slides.length > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2" role="tablist" aria-label="Featured spotlight slides">
              {slides.map((slide, idx) => {
                const isActive = idx === heroIdx % slides.length;
                return (
                  <button
                    key={slide.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Spotlight ${idx + 1}: ${slide.title}`}
                    onClick={() => setHeroIdx(idx)}
                    className={`relative h-1.5 overflow-hidden rounded-full transition-all ${
                      isActive ? 'w-10 bg-[#F0F1E9]/25' : 'w-2.5 bg-[#F0F1E9]/20 hover:bg-[#F0F1E9]/45'
                    }`}
                  >
                    {isActive && !heroPaused && (
                      <span
                        key={`${slide.key}-${heroIdx}`}
                        style={{ animationDuration: `${SLIDE_DURATION_MS}ms` }}
                        className="animate-hero-progress absolute inset-0 rounded-full bg-[#A3B9A4]"
                      />
                    )}
                    {isActive && heroPaused && (
                      <span className="absolute inset-0 rounded-full bg-[#A3B9A4]" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Main Content Container */}
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 pt-8 space-y-12">
        {/* Editorial Category Strip */}
        <section aria-label="Browse by category">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { label: 'All Cinema', action: () => onNavigateDiscover({ format: 'film' }) },
              { label: 'TV & Web Series', action: () => onNavigateDiscover({ format: 'series' }) },
              { label: 'Bollywood', action: () => onNavigateDiscover({ region: 'IN_BOLLYWOOD' }) },
              { label: 'South Indian', action: () => onNavigateDiscover({ region: 'IN_SOUTH' }) },
              { label: 'Indian Regional', action: () => onNavigateDiscover({ region: 'IN_REGIONAL' }) },
              { label: 'Korean Dramas', action: () => onNavigateDiscover({ region: 'KR', format: 'series' }) },
              { label: 'Chinese Dramas', action: () => onNavigateDiscover({ region: 'CN', format: 'series' }) },
              { label: 'Anime Hub', action: onNavigateAnime },
              { label: 'Documentaries', action: () => onNavigateDiscover({ medium: 'documentary' }) },
            ].map((cat) => (
              <button
                key={cat.label}
                type="button"
                onClick={cat.action}
                className="shrink-0 rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] px-3.5 py-2 text-xs font-medium text-[#B8C1B6] hover:border-[#A3B9A4]/40 hover:bg-[#2B352D] hover:text-[#F0F1E9] transition-colors"
              >
                {cat.label}
              </button>
            ))}
          </div>
        </section>

        {/* Honest Personalization vs Cold-Start Popular Section */}
        <MediaCarousel
          kicker={data.isPersonalized ? 'Tailored To Your Taste' : 'Curated Selection'}
          title={data.isPersonalized ? 'Recommended For You' : 'Popular & Acclaimed'}
          subtitle={
            data.isPersonalized
              ? 'Ranked from your ratings, favourites, and viewing signals.'
              : 'Widely acclaimed stories across regions. Rate titles or open For You to personalize Flickscape.'
          }
          items={data.recommendedForYou}
          onSelect={onSelectMedia}
          actionLabel="Open For You"
          onAction={onNavigateRecommend}
        />

        {/* Trending Cinema (Ranked) */}
        <MediaCarousel
          kicker="Cinema Now"
          title="Trending Feature Films"
          subtitle="Live-action and animated feature films drawing strong global interest this week."
          items={data.trendingMovies}
          onSelect={onSelectMedia}
          actionLabel="Browse Films"
          onAction={() => onNavigateDiscover({ format: 'film' })}
          ranked
        />

        {/* Editorial Split Band: Indian Cinema & For You Callout */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-6 flex flex-col justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
                Explainable Discovery
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-[#F0F1E9]">
                Describe your mood, constraints, and preferred regions
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B8C1B6] max-w-xl">
                Filter strictly by format, runtime, release era, language, and minimum rating—then let Flickscape rank what fits your taste history with clear explanations.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onNavigateRecommend}
                className="inline-flex items-center gap-2 rounded-lg bg-[#A3B9A4] px-4 py-2.5 text-sm font-semibold text-[#171D19] hover:bg-[#B6CDB6] transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                Open Recommendation Studio
              </button>
              <button
                type="button"
                onClick={() => onNavigateDiscover()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#2B352D] px-4 py-2.5 text-sm font-medium text-[#F0F1E9] hover:bg-[#333E35] transition-colors"
              >
                Full Filter Catalog
                <ArrowRight className="h-4 w-4 text-[#A3B9A4]" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6AD7C]">
                <Tv className="h-3.5 w-3.5" />
                Dedicated Space
              </div>
              <h2 className="mt-2 font-display text-2xl font-semibold text-[#F0F1E9]">
                Anime Hub by AniList
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B8C1B6]">
                Kept cleanly separate from general live-action cinema—browse TV series, films, short TV, OVAs, ONAs, specials, and full character &amp; voice actor credits.
              </p>
            </div>
            {data.popularAnime.length > 0 && (
              <div className="mt-4 flex items-center gap-2.5">
                {data.popularAnime.slice(0, 4).map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => onSelectMedia(a.key)}
                    className="h-16 w-11 shrink-0 overflow-hidden rounded-lg border border-[rgba(232,238,228,0.12)] hover:border-[#A3B9A4] transition-colors"
                  >
                    <PosterImage
                      src={a.posterUrl}
                      alt={a.title}
                      titleFallback={a.title}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onNavigateAnime}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#2B352D] px-3.5 py-2 text-xs font-semibold text-[#F0F1E9] hover:bg-[#333E35] transition-colors"
                >
                  Enter Anime
                  <ArrowRight className="h-3.5 w-3.5 text-[#A3B9A4]" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Episodic Television */}
        <MediaCarousel
          kicker="Episodic Stories"
          title="Trending TV & Web Series"
          subtitle="Acclaimed dramas, thrillers, and limited series across global networks."
          items={data.trendingTv}
          onSelect={onSelectMedia}
          actionLabel="Browse Series"
          onAction={() => onNavigateDiscover({ format: 'series' })}
        />

        {/* Indian Cinema Rows */}
        <MediaCarousel
          kicker="India · Hindi Cinema"
          title="Bollywood Highlights"
          subtitle="Indian Hindi films and series verified by origin metadata."
          items={data.popularBollywood}
          onSelect={onSelectMedia}
          actionLabel="Explore Bollywood"
          onAction={() => onNavigateDiscover({ region: 'IN_BOLLYWOOD' })}
        />

        <MediaCarousel
          kicker="India · Tamil · Telugu · Malayalam · Kannada"
          title="South Indian Cinema"
          subtitle="Standout stories across Tamil, Telugu, Malayalam, and Kannada cinema."
          items={data.southIndianHighlights}
          onSelect={onSelectMedia}
          actionLabel="Explore South Indian"
          onAction={() => onNavigateDiscover({ region: 'IN_SOUTH' })}
        />

        {data.indianRegional.length > 0 && (
          <MediaCarousel
            kicker="India · Marathi · Bengali · Punjabi & More"
            title="Indian Regional Cinema"
            subtitle="Distinct regional storytelling from across India."
            items={data.indianRegional}
            onSelect={onSelectMedia}
            actionLabel="Explore Regional"
            onAction={() => onNavigateDiscover({ region: 'IN_REGIONAL' })}
          />
        )}

        {/* Strictly Series-Only Asian Dramas */}
        <MediaCarousel
          kicker="South Korea · Series Only"
          title="Korean Dramas"
          subtitle="Episodic Korean television series and limited dramas."
          items={data.koreanDramas}
          onSelect={onSelectMedia}
          actionLabel="All K-Dramas"
          onAction={() => onNavigateDiscover({ region: 'KR', format: 'series' })}
        />

        <MediaCarousel
          kicker="China · Series Only"
          title="Chinese Dramas"
          subtitle="Episodic Chinese television, historical fantasy, and sci-fi series."
          items={data.chineseDramas}
          onSelect={onSelectMedia}
          actionLabel="All C-Dramas"
          onAction={() => onNavigateDiscover({ region: 'CN', format: 'series' })}
        />

        {/* Dedicated Anime Preview Row */}
        <MediaCarousel
          kicker="AniList Verified"
          title="Trending in Anime"
          subtitle="Separate from live-action cinema — explore full seasonal and format collections in the Anime Hub."
          items={data.popularAnime}
          onSelect={onSelectMedia}
          actionLabel="Open Anime Hub"
          onAction={onNavigateAnime}
        />

        {/* Hidden Gems & Acclaimed */}
        <MediaCarousel
          kicker="Off The Mainstream"
          title="Hidden Gems"
          subtitle="High-rated films and series with smaller audience footprints worth discovering."
          items={data.hiddenGems}
          onSelect={onSelectMedia}
          actionLabel="Top Rated"
          onAction={() => onNavigateDiscover({ sortBy: 'rating' })}
        />

        <MediaCarousel
          kicker="World Cinema & Non-Fiction"
          title="Documentaries & World Cinema"
          subtitle="European, Japanese live-action, Thai, and documentary storytelling."
          items={data.continueDiscovering}
          onSelect={onSelectMedia}
          actionLabel="Explore World"
          onAction={() => onNavigateDiscover({ medium: 'documentary' })}
        />
      </div>
    </div>
  );
}
