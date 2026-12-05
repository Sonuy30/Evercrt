import type {
  DiscoverFilters,
  MediaItem,
  RecommendationWizardInput,
  RecommendedMediaItem,
  SimilarityGroupResult,
} from '../../types/media.ts';
import {
  computeBayesianRating,
  computeSimilarTitles,
  deduplicateMedia,
  filterMediaCatalog,
  generatePersonalizedRecommendations,
} from '../recommendations/engine.ts';
import { fetchAniListDetails, fetchAniListHub, searchAniList } from './aniListProvider.ts';
import { getCached, setCached } from './cache.ts';
import { CURATED_CATALOG } from './curatedCatalog.ts';
import {
  discoverTmdb,
  fetchTmdbDetails,
  fetchTmdbTrending,
  isTmdbConfigured,
  searchTmdb,
} from './tmdbProvider.ts';
import { fetchTvMazeDetails, fetchTvMazePopular, searchTvMaze } from './tvMazeProvider.ts';
import { fetchWatchmodeSources, isWatchmodeConfigured } from './watchmodeProvider.ts';

export async function getUnifiedPool(): Promise<MediaItem[]> {
  const cacheKey = 'aggregator:unified-pool';
  const cached = getCached<MediaItem[]>(cacheKey);
  if (cached) return cached;

  const [
    tmdbMovies,
    tmdbTv,
    aniHub,
    tvMazePop,
    tmdbHindi,
    tmdbHindiTv,
    tmdbKorean,
    tmdbSouth,
    tmdbChinese,
  ] = await Promise.all([
    isTmdbConfigured() ? fetchTmdbTrending('movie') : Promise.resolve([]),
    isTmdbConfigured() ? fetchTmdbTrending('tv') : Promise.resolve([]),
    fetchAniListHub().catch(() => ({
      popular: [],
      topRated: [],
      airing: [],
      upcoming: [],
      movies: [],
      seasonal: [],
    })),
    fetchTvMazePopular().catch(() => []),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Bollywood'], mediaType: 'movie', sortBy: 'popularity' }).then((r) => r.items)
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Bollywood'], mediaType: 'tv', sortBy: 'popularity' }).then((r) => r.items)
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Korean'], mediaType: 'tv', sortBy: 'popularity' }).then((r) => r.items)
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['South Indian'], mediaType: 'movie', sortBy: 'popularity' }).then((r) => r.items)
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Chinese'], mediaType: 'tv', sortBy: 'popularity' }).then((r) => r.items)
      : Promise.resolve([]),
  ]);

  const combined = deduplicateMedia([
    ...tmdbMovies,
    ...tmdbTv,
    ...tmdbHindi,
    ...tmdbHindiTv,
    ...tmdbKorean,
    ...tmdbSouth,
    ...tmdbChinese,
    ...aniHub.popular,
    ...aniHub.topRated,
    ...aniHub.airing,
    ...aniHub.movies,
    ...aniHub.upcoming,
    ...tvMazePop,
    ...CURATED_CATALOG,
  ]);

  setCached(cacheKey, combined, 1000 * 60 * 10);
  return combined;
}

export async function getHomeDashboard() {
  const cacheKey = 'aggregator:home';
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const [pool, aniHub] = await Promise.all([
    getUnifiedPool(),
    fetchAniListHub().catch(() => ({
      popular: [],
      topRated: [],
      airing: [],
      upcoming: [],
      movies: [],
      seasonal: [],
    })),
  ]);

  const movies = pool.filter((i) => i.mediaType === 'movie');
  const tvShows = pool.filter((i) => i.mediaType === 'tv');
  const animeAll = pool.filter((i) => i.mediaType === 'anime' || i.mediaType === 'anime_movie');

  const sortPop = (arr: MediaItem[]) => [...arr].sort((a, b) => b.popularity - a.popularity);
  const sortTop = (arr: MediaItem[]) =>
    [...arr].sort(
      (a, b) => computeBayesianRating(b.rating, b.ratingCount) - computeBayesianRating(a.rating, a.ratingCount)
    );
  const sortRecent = (arr: MediaItem[]) =>
    [...arr]
      .filter((i) => !i.isUpcoming && i.releaseYear)
      .sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));

  const featuredCandidates = sortPop([
    ...movies.filter((m) => m.backdropUrl),
    ...tvShows.filter((t) => t.backdropUrl),
  ]);

  const featured =
    featuredCandidates.find((m) => m.title === 'Blade Runner 2049') ||
    featuredCandidates[0] ||
    CURATED_CATALOG[0];

  const payload = {
    tmdbConfigured: isTmdbConfigured(),
    watchmodeConfigured: isWatchmodeConfigured(),
    featured,
    heroSpotlight: featuredCandidates.slice(0, 5),
    trendingMovies: sortPop(movies).slice(0, 12),
    trendingTv: sortPop(tvShows).slice(0, 12),
    popularHollywood: sortPop(pool.filter((i) => i.industries.includes('Hollywood'))).slice(0, 12),
    popularBollywood: sortPop(pool.filter((i) => i.industries.includes('Bollywood'))).slice(0, 12),
    southIndianHighlights: sortPop(
      pool.filter((i) =>
        i.industries.some((ind) =>
          ['South Indian', 'Tamil', 'Telugu', 'Malayalam', 'Kannada'].includes(ind)
        )
      )
    ).slice(0, 12),
    popularAnime: (aniHub.popular.length > 0 ? aniHub.popular : sortPop(animeAll)).slice(0, 12),
    koreanDramas: sortPop(pool.filter((i) => i.industries.includes('Korean'))).slice(0, 12),
    chineseDramas: sortPop(pool.filter((i) => i.industries.includes('Chinese'))).slice(0, 12),
    topRatedMovies: sortTop(movies).slice(0, 12),
    topRatedSeries: sortTop(tvShows).slice(0, 12),
    recentlyReleased: sortRecent(pool).slice(0, 12),
    upcomingReleases: pool.filter((i) => i.isUpcoming).slice(0, 12),
    hiddenGems: sortTop(
      pool.filter((i) => (i.rating || 0) >= 7.6 && (i.ratingCount < 3500 || i.keywords.includes('hidden gem')))
    ).slice(0, 12),
    recommendedForYou: sortTop(pool).slice(0, 12),
    continueDiscovering: pool.filter((i) => i.mediaType === 'documentary' || i.industries.includes('European') || i.industries.includes('Thai') || i.industries.includes('Japanese')).slice(0, 12),
  };

  setCached(cacheKey, payload, 1000 * 60 * 10);
  return payload;
}

export async function searchUnified(query: string): Promise<MediaItem[]> {
  const q = query.trim();
  if (!q) return [];
  const cacheKey = `aggregator:search:${q.toLowerCase()}`;
  const cached = getCached<MediaItem[]>(cacheKey);
  if (cached) return cached;

  const [tmdbRes, aniRes, tvMazeRes] = await Promise.all([
    isTmdbConfigured() ? searchTmdb(q).catch(() => []) : Promise.resolve([]),
    searchAniList(q).catch(() => []),
    searchTvMaze(q).catch(() => []),
  ]);

  const curatedMatches = filterMediaCatalog(CURATED_CATALOG, { query: q, sortBy: 'popularity' });
  const merged = deduplicateMedia([...tmdbRes, ...aniRes, ...tvMazeRes, ...curatedMatches]);

  // Boost exact/prefix title matches and rank ties by vote confidence + rating
  const qLower = q.toLowerCase();
  const rankScore = (item: MediaItem) => {
    const titleLower = item.title.toLowerCase();
    const matchTier = titleLower === qLower ? 3 : titleLower.startsWith(qLower) ? 2 : titleLower.includes(qLower) ? 1 : 0;
    const confidence = Math.log10(Math.max(10, item.ratingCount || 10)) * 12 + (item.rating || 6) * 2;
    return matchTier * 100 + confidence;
  };
  merged.sort((a, b) => rankScore(b) - rankScore(a));

  const finalResults = merged.slice(0, 32);
  setCached(cacheKey, finalResults, 1000 * 60 * 10);
  return finalResults;
}

export async function discoverUnified(filters: DiscoverFilters) {
  const pool = await getUnifiedPool();
  let extraTmdb: MediaItem[] = [];
  let extraAnime: MediaItem[] = [];

  if (isTmdbConfigured() && filters.mediaType !== 'anime') {
    const res = await discoverTmdb(filters).catch(() => ({ items: [], totalPages: 1 }));
    extraTmdb = res.items;
  }
  if (filters.mediaType === 'anime' || filters.industries?.includes('Japanese Anime')) {
    extraAnime = await searchAniList(filters.query || '', filters.genres?.[0]).catch(() => []);
  }

  const combined = deduplicateMedia([...extraTmdb, ...extraAnime, ...pool]);
  const filtered = filterMediaCatalog(combined, filters);

  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(48, Math.max(12, filters.limit || 24));
  const start = (page - 1) * limit;

  return {
    items: filtered.slice(start, start + limit),
    total: filtered.length,
    page,
    totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
  };
}

export async function getMediaDetailsByKey(key: string, region = 'IN'): Promise<MediaItem | null> {
  const parts = key.split(':');
  if (parts.length < 3) return null;
  const [provider, kind, rawId] = parts;

  let item: MediaItem | null = null;

  if (provider === 'tmdb') {
    const idNum = Number(rawId);
    if (!Number.isNaN(idNum) && (kind === 'movie' || kind === 'tv')) {
      item = await fetchTmdbDetails(kind, idNum);
    }
  } else if (provider === 'anilist') {
    const idNum = Number(rawId);
    if (!Number.isNaN(idNum)) {
      item = await fetchAniListDetails(idNum);
    }
  } else if (provider === 'tvmaze') {
    const idNum = Number(rawId);
    if (!Number.isNaN(idNum)) {
      item = await fetchTvMazeDetails(idNum);
    }
  } else if (provider === 'catalog') {
    const curated = CURATED_CATALOG.find((c) => c.key === key) || null;
    if (curated) {
      // If TMDB is configured and we have a tmdbId, enrich live cast, trailers, and watch providers!
      if (isTmdbConfigured() && curated.externalIds.tmdbId) {
        const liveKind = curated.mediaType === 'tv' ? 'tv' : 'movie';
        const enriched = await fetchTmdbDetails(liveKind, curated.externalIds.tmdbId).catch(() => null);
        if (enriched) {
          item = {
            ...curated,
            posterUrl: enriched.posterUrl || curated.posterUrl,
            backdropUrl: enriched.backdropUrl || curated.backdropUrl,
            cast: enriched.cast.length ? enriched.cast : curated.cast,
            trailers: enriched.trailers.length ? enriched.trailers : curated.trailers,
            watchProviders:
              Object.keys(enriched.watchProviders).length > 0
                ? enriched.watchProviders
                : curated.watchProviders,
            relations: enriched.relations.length ? enriched.relations : curated.relations,
          };
        }
      }
      if (!item) item = curated;
    }
  }

  if (!item) return null;

  // Optional Watchmode enrichment if configured and region has no TMDB provider data
  if (!item.watchProviders[region] && isWatchmodeConfigured() && item.externalIds.imdbId) {
    const wm = await fetchWatchmodeSources(item.externalIds.imdbId, region);
    if (wm) {
      item = {
        ...item,
        watchProviders: {
          ...item.watchProviders,
          [region]: wm,
        },
      };
    }
  }

  return item;
}

export async function getSimilarForKey(key: string): Promise<SimilarityGroupResult | null> {
  const anchor = await getMediaDetailsByKey(key);
  if (!anchor) return null;

  const pool = await getUnifiedPool();
  // Also ensure any related items referenced by anchor are hydrated into pool if possible
  const extraSearch = anchor.genres[0]
    ? await searchAniList('', anchor.genres[0]).catch(() => [])
    : [];

  const combined = deduplicateMedia([...pool, ...extraSearch]);
  return computeSimilarTitles(anchor, combined);
}

export async function runRecommendationWizard(
  input: RecommendationWizardInput
): Promise<RecommendedMediaItem[]> {
  const pool = await getUnifiedPool();
  let extraAnime: MediaItem[] = [];
  if (input.contentType === 'anime' || input.industries.includes('Japanese Anime')) {
    extraAnime = await searchAniList('', input.genres[0]).catch(() => []);
  }
  const combined = deduplicateMedia([...pool, ...extraAnime]);
  return generatePersonalizedRecommendations(combined, input);
}
