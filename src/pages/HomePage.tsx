import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCarousel } from '../components/media/MediaCarousel';
import { MediaCard } from '../components/cards/MediaCard';
import { PosterImage } from '../components/media/PosterImage';
import { SectionHeader } from '../components/ui/SectionHeader';
import { HomeSkeleton } from '../components/ui/Skeleton';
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

const HERO_DURATION_MS = 6500;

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

function RankedColumn({
  id,
  title,
  subtitle,
  items,
  onSelectMedia,
  onExploreMore,
}: {
  id: string;
  title: string;
  subtitle: string;
  items: MediaItem[];
  onSelectMedia: (key: string) => void;
  onExploreMore: () => void;
}) {
  if (!items.length) return null;
  return (
    <section id={id} className="min-w-0">
      <SectionHeader
        title={title}
        subtitle={subtitle}
        actionLabel="View chart"
        onAction={onExploreMore}
      />
      <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
        {items.slice(0, 6).map((item, idx) => (
          <div
            key={item.key}
            className="group flex items-center gap-4 py-3 hover:bg-white/[0.02] transition-colors"
          >
            <span className="w-6 shrink-0 font-mono text-sm font-semibold text-zinc-500 tabular-nums group-hover:text-orange-400 transition-colors">
              {String(idx + 1).padStart(2, '0')}
            </span>

            <button
              type="button"
              onClick={() => onSelectMedia(item.key)}
              className="flex flex-1 items-center gap-3.5 text-left min-w-0"
            >
              <div className="h-16 w-11 shrink-0 overflow-hidden rounded border border-white/10 bg-[#14171E]">
                <PosterImage
                  src={item.posterUrl}
                  alt={item.title}
                  titleFallback={item.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-semibold text-zinc-100 group-hover:text-orange-400 transition-colors truncate">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-zinc-400 truncate tabular-nums">
                  {item.releaseYear || 'TBA'} · {item.industry}
                  {item.genres.length > 0 ? ` · ${item.genres.slice(0, 2).join(', ')}` : ''}
                </p>
              </div>
            </button>

            {item.rating !== null && (
              <div className="shrink-0 text-right tabular-nums">
                <p className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-zinc-100">
                  <Star className="h-3.5 w-3.5 fill-orange-400 text-orange-400" aria-hidden="true" />
                  {item.rating.toFixed(1)}
                </p>
                <p className="text-[11px] text-zinc-500">{item.ratingSource}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function HomePage({
  onSelectMedia,
  onNavigateDiscover,
  onNavigateRecommend,
  onFindSimilar,
  onNavigateAnime,
}: HomePageProps) {
  const { workspace, addToWatchlist, removeFromWatchlist } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const [data, setData] = useState<HomePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [heroIdx, setHeroIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const elapsedRef = useRef(0);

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

  useEffect(() => {
    const onVisibility = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const spotlight = data?.heroSpotlight?.length
    ? data.heroSpotlight
    : data?.featured
      ? [data.featured]
      : [];

  const isPaused =
    isHovered ||
    isFocused ||
    isTabHidden ||
    Boolean(prefersReducedMotion) ||
    spotlight.length <= 1;

  useEffect(() => {
    if (isPaused || spotlight.length <= 1) return;
    const interval = setInterval(() => {
      elapsedRef.current += 100;
      if (elapsedRef.current >= HERO_DURATION_MS) {
        elapsedRef.current = 0;
        setHeroIdx((prev) => (prev + 1) % spotlight.length);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [isPaused, spotlight.length]);

  const selectSlide = (idx: number) => {
    if (!spotlight.length) return;
    elapsedRef.current = 0;
    setHeroIdx(((idx % spotlight.length) + spotlight.length) % spotlight.length);
  };

  if (loading) {
    return <HomeSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-28 pb-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-white">Discovery Feed Unavailable</h1>
        <p className="mt-2 text-sm text-zinc-400">{error || 'Please refresh to try again.'}</p>
      </div>
    );
  }

  const activeIdx = heroIdx % spotlight.length;
  const activeHero = spotlight[activeIdx] || data.featured;
  const nextHero = spotlight[(activeIdx + 1) % spotlight.length] || activeHero;
  const inWatchlist = workspace.watchlist.some((w) => w.mediaKey === activeHero.key);

  const leadTrendingMovie = data.trendingMovies?.[0] || null;
  const restTrendingMovies = data.trendingMovies?.slice(1, 7) || [];
  const leadWatchlist = leadTrendingMovie
    ? workspace.watchlist.some((w) => w.mediaKey === leadTrendingMovie.key)
    : false;

  const spotlightAnime = data.popularAnime?.[0] || null;
  const animeRail = data.popularAnime?.slice(1) || [];

  return (
    <div className="pb-16">
      {/* A. Full-Bleed Cinematic Featured Spotlight with Layered Key Art & Centered Slide Indicators */}
      <section
        aria-label="Featured spotlight"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsFocused(false);
          }
        }}
        className="relative overflow-hidden border-b border-white/[0.08] bg-[#090A0D]"
      >
        {/* Crossfading Atmospheric Backdrop */}
        <div className="absolute inset-0">
          <AnimatePresence initial={false} mode="sync">
            <motion.div
              key={activeHero.key}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <PosterImage
                src={activeHero.backdropUrl || activeHero.posterUrl}
                alt={`${activeHero.title} backdrop`}
                titleFallback={activeHero.title}
                className="h-full w-full object-cover opacity-55"
              />
            </motion.div>
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-r from-[#090A0D] via-[#090A0D]/80 to-[#090A0D]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D] via-[#090A0D]/20 to-[#090A0D]/65" />
        </div>

        {/* Hero Foreground Split + Bottom Centered Indicators */}
        <div className="relative mx-auto flex min-h-[540px] lg:min-h-[620px] lg:h-[70vh] lg:max-h-[750px] max-w-[1400px] flex-col justify-between px-4 pt-20 pb-7 sm:px-6 lg:px-8">
          <div className="my-auto grid grid-cols-1 md:grid-cols-[1fr_220px] lg:grid-cols-[1fr_280px] xl:grid-cols-[1fr_300px] items-center gap-8 lg:gap-12 py-4">
            {/* Left Editorial Spotlight Copy */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`copy-${activeHero.key}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="min-w-0 max-w-2xl"
              >
                <p className="text-xs font-medium tracking-wide text-orange-400">
                  Featured Spotlight · {activeHero.industry} {activeHero.subCategory}
                </p>

                <h1 className="mt-2 font-display text-[clamp(2rem,3.9vw,3.4rem)] font-bold leading-[1.06] tracking-[-0.025em] text-white [text-wrap:balance]">
                  {activeHero.title}
                </h1>

                <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-zinc-200 tabular-nums">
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
                      <span>
                        {activeHero.seasons} {activeHero.seasons === 1 ? 'Season' : 'Seasons'}
                      </span>
                    </>
                  )}
                  {activeHero.rating !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5 text-white font-semibold">
                        <Star className="h-3.5 w-3.5 fill-orange-400 text-orange-400" aria-hidden="true" />
                        <span>{activeHero.rating.toFixed(1)}</span>
                        <span className="font-normal text-zinc-400">{activeHero.ratingSource}</span>
                      </span>
                    </>
                  )}
                  {activeHero.genres.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-zinc-300">{activeHero.genres.slice(0, 3).join(', ')}</span>
                    </>
                  )}
                </div>

                <p className="mt-4 text-sm sm:text-base leading-relaxed text-zinc-300 line-clamp-3 max-w-xl">
                  {activeHero.overview}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectMedia(activeHero.key)}
                    className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors whitespace-nowrap"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Explore Title
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      inWatchlist ? removeFromWatchlist(activeHero.key) : addToWatchlist(activeHero)
                    }
                    className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#111318]/85 px-4 py-2.5 text-sm font-medium text-zinc-100 hover:border-orange-500/50 transition-colors whitespace-nowrap"
                  >
                    {inWatchlist ? <Check className="h-4 w-4 text-orange-400" /> : <Bookmark className="h-4 w-4" />}
                    {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onFindSimilar(activeHero.key)}
                    className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#111318]/85 px-4 py-2.5 text-sm font-medium text-zinc-100 hover:border-orange-500/50 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4 text-orange-400" aria-hidden="true" />
                    Find Similar
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Right Column: Prominent Layered Poster Artwork */}
            <div className="hidden md:flex items-center justify-end">
              <div className="relative">
                {/* Secondary subtle layered poster peeking behind */}
                {spotlight.length > 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-5 top-4 h-full w-full -rotate-3 overflow-hidden rounded-xl border border-white/10 bg-[#14171E] opacity-35"
                  >
                    <PosterImage
                      src={nextHero.posterUrl}
                      alt=""
                      titleFallback={nextHero.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <AnimatePresence mode="wait">
                  <motion.button
                    key={`poster-${activeHero.key}`}
                    type="button"
                    onClick={() => onSelectMedia(activeHero.key)}
                    aria-label={`Open ${activeHero.title} details`}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="group relative block w-[210px] lg:w-[252px] xl:w-[276px] aspect-[2/3] overflow-hidden rounded-xl border border-white/20 bg-[#14171E] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] text-left"
                  >
                    <PosterImage
                      src={activeHero.posterUrl}
                      alt={`${activeHero.title} poster`}
                      titleFallback={activeHero.title}
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-3.5 pt-10">
                      <p className="text-[11px] font-medium text-orange-300">
                        {activeHero.industry}
                      </p>
                      <p className="mt-0.5 font-display text-sm font-semibold text-white line-clamp-1">
                        {activeHero.title}
                      </p>
                    </div>
                  </motion.button>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Centered Clickable Slide Progress Indicators + Wizard Link */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <span className="hidden lg:inline-flex font-mono text-xs text-zinc-400 tabular-nums">
              {String(activeIdx + 1).padStart(2, '0')} / {String(spotlight.length).padStart(2, '0')} · {activeHero.title}
            </span>

            <div className="flex items-center gap-2 sm:mx-auto lg:mx-0">
              {spotlight.length > 1 && (
                <button
                  type="button"
                  onClick={() => selectSlide(activeIdx - 1)}
                  aria-label="Previous spotlight"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}

              <div className="flex items-center gap-2" role="tablist" aria-label="Spotlight slides">
                {spotlight.map((s, idx) => {
                  const active = idx === activeIdx;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Spotlight ${idx + 1}: ${s.title}`}
                      onClick={() => selectSlide(idx)}
                      className="group flex min-h-[32px] items-center px-0.5 focus-visible:outline-none"
                    >
                      <span
                        className={`relative block h-1.5 overflow-hidden rounded-full transition-colors ${
                          active
                            ? 'w-14 sm:w-20 bg-white/25'
                            : 'w-7 sm:w-10 bg-white/15 group-hover:bg-white/35'
                        }`}
                      >
                        {active && (
                          <span
                            key={`fill-${activeHero.key}-${activeIdx}`}
                            style={{
                              animationDuration: `${HERO_DURATION_MS}ms`,
                              animationPlayState: isPaused ? 'paused' : 'running',
                            }}
                            className="animate-hero-progress absolute inset-0 rounded-full bg-orange-500"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {spotlight.length > 1 && (
                <button
                  type="button"
                  onClick={() => selectSlide(activeIdx + 1)}
                  aria-label="Next spotlight"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onNavigateRecommend}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-400 hover:text-orange-300 transition-colors whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Recommendation Wizard
            </button>
          </div>
        </div>
      </section>

      {/* B. Clean Industry & Format Index Strip */}
      <div className="border-b border-white/[0.06] bg-[#0B0C10]">
        <div className="mx-auto flex max-w-[1400px] items-center gap-5 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8 no-scrollbar">
          <span className="text-xs font-medium text-zinc-500 whitespace-nowrap shrink-0">
            Explore by industry
          </span>
          <span className="h-3.5 w-px bg-white/10 shrink-0" aria-hidden="true" />
          {INDUSTRY_SHORTCUTS.map((industry) => (
            <button
              key={industry}
              type="button"
              onClick={() => onNavigateDiscover({ industry })}
              className="py-1 text-xs font-medium text-zinc-300 hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
            >
              {industry}
            </button>
          ))}
          <span className="h-3.5 w-px bg-white/10 shrink-0" aria-hidden="true" />
          <button
            type="button"
            onClick={onNavigateAnime}
            className="py-1 text-xs font-medium text-orange-400 hover:text-orange-300 transition-colors whitespace-nowrap shrink-0"
          >
            Anime Hub
          </button>
          <button
            type="button"
            onClick={() => onNavigateDiscover({ mediaType: 'documentary' })}
            className="py-1 text-xs font-medium text-zinc-300 hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            Documentaries
          </button>
        </div>
      </div>

      {/* C. Editorial Discovery Canvas */}
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* 1. Asymmetric Lead Feature + Grid: Trending Movies */}
        {leadTrendingMovie && (
          <section id="trending-movies" className="py-8">
            <SectionHeader
              eyebrow="Cinema Dispatch"
              title="Trending Movies"
              subtitle="Acclaimed and high-momentum films capturing audiences right now"
              actionLabel="Browse all films"
              onAction={() => onNavigateDiscover({ mediaType: 'movie' })}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Lead Widescreen Film Card */}
              <article className="lg:col-span-5 flex flex-col justify-between overflow-hidden rounded-lg border border-white/[0.08] bg-[#111318]">
                <button
                  type="button"
                  onClick={() => onSelectMedia(leadTrendingMovie.key)}
                  className="group relative aspect-[16/10] w-full overflow-hidden bg-[#171A21] text-left"
                >
                  <PosterImage
                    src={leadTrendingMovie.backdropUrl || leadTrendingMovie.posterUrl}
                    alt={leadTrendingMovie.title}
                    titleFallback={leadTrendingMovie.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111318] via-black/25 to-transparent" />
                  <span className="absolute top-3 left-3 rounded bg-black/75 px-2 py-0.5 font-mono text-[11px] font-medium text-orange-400">
                    #1 Trending Film
                  </span>
                </button>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectMedia(leadTrendingMovie.key)}
                      className="text-left font-display text-2xl font-bold tracking-tight text-white hover:text-orange-400 transition-colors [text-wrap:balance]"
                    >
                      {leadTrendingMovie.title}
                    </button>
                    <p className="mt-1.5 text-xs text-zinc-400 tabular-nums">
                      {leadTrendingMovie.releaseYear || 'TBA'} · {leadTrendingMovie.industry}
                      {leadTrendingMovie.runtimeMinutes ? ` · ${leadTrendingMovie.runtimeMinutes} min` : ''}
                      {leadTrendingMovie.rating !== null
                        ? ` · ★ ${leadTrendingMovie.rating.toFixed(1)} ${leadTrendingMovie.ratingSource}`
                        : ''}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-300 line-clamp-3">
                      {leadTrendingMovie.overview}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-3 pt-4 border-t border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => onSelectMedia(leadTrendingMovie.key)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
                    >
                      Explore Film
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        leadWatchlist
                          ? removeFromWatchlist(leadTrendingMovie.key)
                          : addToWatchlist(leadTrendingMovie)
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#171A21] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-orange-500/50 transition-colors"
                    >
                      {leadWatchlist ? (
                        <Check className="h-3.5 w-3.5 text-orange-400" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" />
                      )}
                      {leadWatchlist ? 'Saved' : 'Watchlist'}
                    </button>
                  </div>
                </div>
              </article>

              {/* Companion 6-Poster Grid */}
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
                {restTrendingMovies.map((movie) => (
                  <MediaCard key={movie.key} item={movie} onSelect={onSelectMedia} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 2. Widescreen 16:9 Carousel: Trending TV Shows */}
        <MediaCarousel
          id="trending-tv"
          eyebrow="Episodic Television"
          title="Trending TV Shows"
          subtitle="Binge-worthy television series and prestige web originals"
          items={data.trendingTv}
          variant="landscape"
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ mediaType: 'tv' })}
        />

        {/* 3. Popular Hollywood */}
        <MediaCarousel
          id="popular-hollywood"
          title="Popular Hollywood"
          subtitle="Major studio releases and acclaimed English cinema"
          items={data.popularHollywood}
          onSelectMedia={onSelectMedia}
          onExploreMore={() => onNavigateDiscover({ industry: 'Hollywood' })}
        />

        {/* 4. Regional 5-Column Editorial Showcase: South Indian Highlights */}
        {data.southIndianHighlights?.length > 0 && (
          <section id="south-indian" className="py-7 border-t border-white/[0.07]">
            <SectionHeader
              eyebrow="Regional Spotlight"
              title="South Indian Highlights"
              subtitle="Standout Tamil, Telugu, Malayalam, and Kannada cinema"
              actionLabel="Explore South Indian"
              onAction={() => onNavigateDiscover({ industry: 'South Indian' })}
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
              {data.southIndianHighlights.slice(0, 5).map((item) => (
                <MediaCard key={item.key} item={item} onSelect={onSelectMedia} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* 5. Full-Width Tonal Band: Popular Bollywood & Indian Streaming */}
      {data.popularBollywood?.length > 0 && (
        <div className="border-y border-white/[0.07] bg-[#0D0F14]">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
            <MediaCarousel
              id="popular-bollywood"
              eyebrow="Indian Cinema & Series"
              title="Popular Bollywood"
              subtitle="Hindi cinema, thrillers, and acclaimed Indian web originals"
              items={data.popularBollywood}
              onSelectMedia={onSelectMedia}
              onExploreMore={() => onNavigateDiscover({ industry: 'Bollywood' })}
            />
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* 6. Featured Anime Spotlight Card + Popular Anime Rail */}
        {spotlightAnime && (
          <section id="popular-anime" className="py-8">
            <SectionHeader
              eyebrow="AniList Live Catalog"
              title="Anime Spotlight"
              subtitle="Season favorites, acclaimed studio series, and animated features"
              actionLabel="Open Anime Hub"
              onAction={onNavigateAnime}
            />

            <div className="mb-7 overflow-hidden rounded-xl border border-white/[0.08] bg-[#111318] grid grid-cols-1 md:grid-cols-[1.2fr_1fr] items-stretch">
              <button
                type="button"
                onClick={() => onSelectMedia(spotlightAnime.key)}
                className="group relative aspect-[16/9] md:aspect-auto md:min-h-[240px] w-full overflow-hidden bg-[#171A21] text-left"
              >
                <PosterImage
                  src={spotlightAnime.backdropUrl || spotlightAnime.posterUrl}
                  alt={spotlightAnime.title}
                  titleFallback={spotlightAnime.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-[#111318]" />
              </button>
              <div className="flex flex-col justify-between p-6">
                <div>
                  <p className="text-xs font-medium text-orange-400">
                    {spotlightAnime.subCategory} · {spotlightAnime.releaseYear || 'Ongoing'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectMedia(spotlightAnime.key)}
                    className="mt-1.5 text-left font-display text-2xl font-bold text-white hover:text-orange-400 transition-colors [text-wrap:balance]"
                  >
                    {spotlightAnime.title}
                  </button>
                  <p className="mt-1.5 text-xs text-zinc-400 tabular-nums">
                    {spotlightAnime.genres.slice(0, 3).join(', ')}
                    {spotlightAnime.rating !== null
                      ? ` · ★ ${spotlightAnime.rating.toFixed(1)} ${spotlightAnime.ratingSource}`
                      : ''}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-300 line-clamp-3">
                    {spotlightAnime.overview}
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectMedia(spotlightAnime.key)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
                  >
                    Explore Anime
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateAnime}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#171A21] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-orange-500/50 transition-colors"
                  >
                    Browse Full Anime Hub
                  </button>
                </div>
              </div>
            </div>

            {animeRail.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                {animeRail.slice(0, 6).map((anime) => (
                  <MediaCard key={anime.key} item={anime} onSelect={onSelectMedia} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* 7. East Asian Cinema: Korean Landscape + Chinese Poster Carousel */}
        <MediaCarousel
          id="korean-dramas"
          title="Korean Dramas & Cinema"
          subtitle="Critically acclaimed K-dramas and Seoul cinema"
          items={data.koreanDramas}
          variant="landscape"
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

        {/* 8. Dual Ranked Editorial Leaderboards: Top Rated Movies & Top Rated Series */}
        <div className="py-8 border-t border-white/[0.07] grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12">
          <RankedColumn
            id="top-rated-movies"
            title="Top Rated Movies"
            subtitle="Ranked with vote-confidence weighting across regions"
            items={data.topRatedMovies}
            onSelectMedia={onSelectMedia}
            onExploreMore={() => onNavigateDiscover({ mediaType: 'movie', sortBy: 'rating' })}
          />
          <RankedColumn
            id="top-rated-series"
            title="Top Rated Series"
            subtitle="Highest-rated dramas, thrillers, and limited series"
            items={data.topRatedSeries}
            onSelectMedia={onSelectMedia}
            onExploreMore={() => onNavigateDiscover({ mediaType: 'tv', sortBy: 'rating' })}
          />
        </div>

        {/* 9. Release Timeline Carousels */}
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

        {/* 10. Curated Editorial 3-Column Feature: Hidden Gems */}
        {data.hiddenGems?.length > 0 && (
          <section id="hidden-gems" className="py-8 border-t border-white/[0.07]">
            <SectionHeader
              eyebrow="Curatorial Picks"
              title="Hidden Gems"
              subtitle="Distinctive high-rated titles beyond the mainstream spotlight"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.hiddenGems.slice(0, 3).map((gem) => (
                <article
                  key={gem.key}
                  className="group flex flex-col justify-between rounded-lg border border-white/[0.08] bg-[#111318] overflow-hidden hover:border-white/25 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectMedia(gem.key)}
                    className="relative aspect-[16/9] w-full overflow-hidden bg-[#171A21] text-left"
                  >
                    <PosterImage
                      src={gem.backdropUrl || gem.posterUrl}
                      alt={gem.title}
                      titleFallback={gem.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111318] via-black/20 to-transparent" />
                  </button>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-medium text-orange-400">
                        {gem.industry} · {gem.subCategory}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectMedia(gem.key)}
                        className="mt-1 text-left font-display text-lg font-semibold text-white hover:text-orange-400 transition-colors"
                      >
                        {gem.title}
                      </button>
                      <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                        {gem.releaseYear || 'TBA'}
                        {gem.rating !== null ? ` · ★ ${gem.rating.toFixed(1)} ${gem.ratingSource}` : ''}
                        {gem.genres.length > 0 ? ` · ${gem.genres.slice(0, 2).join(', ')}` : ''}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-zinc-400 line-clamp-3">
                        {gem.overview}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 11. Personalized & Broad Discovery Footer Carousels */}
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
          <div className="mt-8 rounded-lg border border-white/10 bg-[#111318] p-4 text-xs text-zinc-400">
            Live AniList GraphQL and TVmaze feeds are active. To enable live TMDB movie/TV discovery, trailers, and regional streaming providers, configure <span className="font-mono text-zinc-200">TMDB_READ_ACCESS_TOKEN</span> in server secrets.
          </div>
        )}
      </div>
    </div>
  );
}
