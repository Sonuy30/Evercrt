import type {
  DiscoverFilters,
  MediaItem,
  RecommendationResponse,
  RecommendationWizardInput,
  SimilarityGroupResult,
} from '../../types/media.ts';
import {
  computeBayesianRating,
  computeSimilarTitles,
  deduplicateMedia,
  filterMediaCatalog,
  generateRecommendationResponse,
} from '../recommendations/engine.ts';
import {
  fetchAniListDetails,
  fetchAniListHub,
  fetchAniListRecommendations,
  searchAniList,
} from './aniListProvider.ts';
import { getCached, setCached } from './cache.ts';
import { CURATED_CATALOG } from './curatedCatalog.ts';
import {
  discoverTmdb,
  fetchTmdbDetails,
  fetchTmdbSimilarAndRecommendations,
  fetchTmdbTrending,
  isTmdbConfigured,
  searchTmdb,
} from './tmdbProvider.ts';
import { fetchTvMazeDetails, fetchTvMazePopular, searchTvMaze } from './tvMazeProvider.ts';
import { fetchWatchmodeSources, isWatchmodeConfigured } from './watchmodeProvider.ts';

const EMPTY_ANILIST_HUB = {
  trending: [] as MediaItem[],
  popular: [] as MediaItem[],
  topRated: [] as MediaItem[],
  airing: [] as MediaItem[],
  upcoming: [] as MediaItem[],
  movies: [] as MediaItem[],
  seasonal: [] as MediaItem[],
  tvShort: [] as MediaItem[],
  ova: [] as MediaItem[],
  ona: [] as MediaItem[],
  special: [] as MediaItem[],
};

export async function getUnifiedPool(): Promise<MediaItem[]> {
  const cacheKey = 'aggregator:unified-pool:v2';
  const cached = getCached<MediaItem[]>(cacheKey);
  if (cached) return cached;

  const [
    tmdbMovies,
    tmdbTv,
    aniHub,
    tvMazePop,
    tmdbHindi,
    tmdbHindiTv,
    tmdbKoreanTv,
    tmdbSouth,
    tmdbChineseTv,
    tmdbIndianRegional,
  ] = await Promise.all([
    isTmdbConfigured() ? fetchTmdbTrending('movie') : Promise.resolve([]),
    isTmdbConfigured() ? fetchTmdbTrending('tv') : Promise.resolve([]),
    fetchAniListHub().catch(() => EMPTY_ANILIST_HUB),
    fetchTvMazePopular().catch(() => []),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Bollywood'], mediaType: 'movie', sortBy: 'popularity' }).then(
          (r) => r.items
        )
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Bollywood'], mediaType: 'tv', sortBy: 'popularity' }).then(
          (r) => r.items
        )
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Korean'], mediaType: 'tv', sortBy: 'popularity' }).then(
          (r) => r.items
        )
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['South Indian'], mediaType: 'movie', sortBy: 'popularity' }).then(
          (r) => r.items
        )
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Chinese'], mediaType: 'tv', sortBy: 'popularity' }).then(
          (r) => r.items
        )
      : Promise.resolve([]),
    isTmdbConfigured()
      ? discoverTmdb({ industries: ['Indian Regional'], mediaType: 'movie', sortBy: 'popularity' }).then(
          (r) => r.items
        )
      : Promise.resolve([]),
  ]);

  const combined = deduplicateMedia([
    ...aniHub.trending,
    ...aniHub.popular,
    ...aniHub.topRated,
    ...aniHub.airing,
    ...aniHub.movies,
    ...aniHub.upcoming,
    ...aniHub.seasonal,
    ...tmdbMovies,
    ...tmdbTv,
    ...tmdbHindi,
    ...tmdbHindiTv,
    ...tmdbKoreanTv,
    ...tmdbSouth,
    ...tmdbChineseTv,
    ...tmdbIndianRegional,
    ...tvMazePop,
    ...CURATED_CATALOG,
  ]);

  setCached(cacheKey, combined, 1000 * 60 * 10);
  return combined;
}

export async function getHomeDashboard(personalInput?: Partial<RecommendationWizardInput>) {
  const hasPersonalProfile = Boolean(
    personalInput &&
      ((personalInput.userRatedItems?.length || 0) > 0 ||
        (personalInput.favouriteSnapshots?.length || 0) > 0 ||
        (personalInput.watchedSnapshots?.length || 0) > 0 ||
        (personalInput.feedback?.length || 0) > 0 ||
        (personalInput.genres?.length || 0) > 0 ||
        (personalInput.industries?.length || 0) > 0)
  );

  const cacheKey = 'aggregator:home:base:v2';
  let basePayload = getCached<any>(cacheKey);

  const [pool, aniHub] = await Promise.all([
    getUnifiedPool(),
    fetchAniListHub().catch(() => EMPTY_ANILIST_HUB),
  ]);

  if (!basePayload) {
    const films = pool.filter((i) => i.format === 'film' && i.medium !== 'anime');
    const series = pool.filter(
      (i) => (i.format === 'series' || i.format === 'tv_short') && i.medium !== 'anime'
    );
    const animeAll = pool.filter((i) => i.medium === 'anime');

    const sortPop = (arr: MediaItem[]) =>
      [...arr].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
    const sortTop = (arr: MediaItem[]) =>
      [...arr].sort(
        (a, b) =>
          computeBayesianRating(b.rating, b.ratingCount) -
          computeBayesianRating(a.rating, a.ratingCount)
      );
    const sortRecent = (arr: MediaItem[]) =>
      [...arr]
        .filter((i) => !i.isUpcoming && i.releaseYear)
        .sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));

    // Dynamically derive hero spotlight from live trending cinema & series with wide backdrops (no hardcoded title)
    const liveTrendingWithBackdrop = sortPop([
      ...films.filter((m) => m.provider === 'tmdb' && m.backdropUrl && m.backdropUrl !== m.posterUrl),
      ...series.filter((t) => t.provider === 'tmdb' && t.backdropUrl && t.backdropUrl !== t.posterUrl),
    ]);
    const fallbackWithBackdrop = sortPop(pool.filter((m) => Boolean(m.backdropUrl)));
    const heroCandidates =
      liveTrendingWithBackdrop.length >= 3 ? liveTrendingWithBackdrop : fallbackWithBackdrop;

    // Pick diverse hero spotlight (mix of film/series/regional/anime when available)
    const heroSpotlight: MediaItem[] = [];
    const seenHeroKeys = new Set<string>();
    for (const candidate of heroCandidates) {
      if (seenHeroKeys.has(candidate.key)) continue;
      seenHeroKeys.add(candidate.key);
      heroSpotlight.push(candidate);
      if (heroSpotlight.length >= 5) break;
    }

    const featured = heroSpotlight[0] || CURATED_CATALOG[0];

    basePayload = {
      tmdbConfigured: isTmdbConfigured(),
      watchmodeConfigured: isWatchmodeConfigured(),
      featured,
      heroSpotlight,
      trendingMovies: sortPop(films).slice(0, 12),
      trendingTv: sortPop(series).slice(0, 12),
      popularHollywood: sortPop(
        pool.filter((i) => i.region === 'US_HOLLYWOOD' && i.medium !== 'anime')
      ).slice(0, 12),
      popularBollywood: sortPop(
        pool.filter((i) => i.region === 'IN_BOLLYWOOD' && i.medium !== 'anime')
      ).slice(0, 12),
      southIndianHighlights: sortPop(
        pool.filter((i) => i.region === 'IN_SOUTH' && i.medium !== 'anime')
      ).slice(0, 12),
      indianRegional: sortPop(
        pool.filter((i) => i.region === 'IN_REGIONAL' && i.medium !== 'anime')
      ).slice(0, 12),
      popularAnime: (aniHub.trending.length > 0 ? aniHub.trending : sortPop(animeAll)).slice(0, 12),
      // Strictly series only for Korean & Chinese Dramas (never mix Korean/Chinese feature films here!)
      koreanDramas: sortPop(
        pool.filter((i) => i.region === 'KR' && i.format === 'series' && i.medium !== 'anime')
      ).slice(0, 12),
      chineseDramas: sortPop(
        pool.filter((i) => i.region === 'CN' && i.format === 'series' && i.medium !== 'anime')
      ).slice(0, 12),
      topRatedMovies: sortTop(films).slice(0, 12),
      topRatedSeries: sortTop(series).slice(0, 12),
      recentlyReleased: sortRecent(pool).slice(0, 12),
      upcomingReleases: pool.filter((i) => i.isUpcoming).slice(0, 12),
      hiddenGems: sortTop(
        pool.filter(
          (i) =>
            (i.rating || 0) >= 7.6 &&
            ((i.ratingCount !== null && i.ratingCount < 3500) || i.keywords.includes('hidden gem'))
        )
      ).slice(0, 12),
      popularAndAcclaimed: sortTop(pool).slice(0, 12),
      continueDiscovering: pool
        .filter(
          (i) =>
            i.medium === 'documentary' ||
            i.region === 'EUROPE' ||
            i.region === 'TH' ||
            (i.region === 'JP' && i.medium !== 'anime')
        )
        .slice(0, 12),
    };

    setCached(cacheKey, basePayload, 1000 * 60 * 10);
  }

  // Honest personalization: only label as personalized if user actually has taste signals
  if (hasPersonalProfile && personalInput) {
    const recRes = generateRecommendationResponse(pool, {
      contentType: 'any',
      industries: personalInput.industries || [],
      genres: personalInput.genres || [],
      moods: [],
      excludeWatched: true,
      watchedKeys: personalInput.watchedKeys || [],
      userRatedItems: personalInput.userRatedItems || [],
      favouriteSnapshots: personalInput.favouriteSnapshots || [],
      watchedSnapshots: personalInput.watchedSnapshots || [],
      watchlistSnapshots: personalInput.watchlistSnapshots || [],
      feedback: personalInput.feedback || [],
    });
    return {
      ...basePayload,
      isPersonalized: recRes.isPersonalized,
      recommendedForYou: recRes.results.slice(0, 12).map((r) => r.item),
    };
  }

  return {
    ...basePayload,
    isPersonalized: false,
    recommendedForYou: basePayload.popularAndAcclaimed,
  };
}

export async function searchUnified(query: string): Promise<MediaItem[]> {
  const q = query.trim();
  if (!q) return [];
  const cacheKey = `aggregator:search:v2:${q.toLowerCase()}`;
  const cached = getCached<MediaItem[]>(cacheKey);
  if (cached) return cached;

  const [tmdbRes, aniRes, tvMazeRes] = await Promise.all([
    isTmdbConfigured() ? searchTmdb(q).catch(() => []) : Promise.resolve([]),
    searchAniList(q).catch(() => []),
    searchTvMaze(q).catch(() => []),
  ]);

  const curatedMatches = filterMediaCatalog(CURATED_CATALOG, { query: q, sortBy: 'popularity' });
  const merged = deduplicateMedia([...aniRes, ...tmdbRes, ...tvMazeRes, ...curatedMatches]);

  const qLower = q.toLowerCase();
  const rankScore = (item: MediaItem) => {
    const titleLower = item.title.toLowerCase();
    const matchTier =
      titleLower === qLower
        ? 3
        : titleLower.startsWith(qLower)
          ? 2
          : titleLower.includes(qLower)
            ? 1
            : 0;
    const confidence =
      Math.log10(Math.max(10, item.ratingCount ?? item.popularity ?? 10)) * 12 +
      (item.rating ?? 6) * 2;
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

  const wantsAnime =
    filters.mediaType === 'anime' ||
    filters.medium === 'anime' ||
    filters.format === 'ova' ||
    filters.format === 'ona' ||
    filters.format === 'tv_short' ||
    filters.format === 'special' ||
    filters.format === 'music_video' ||
    filters.industries?.some((i) => /anime/i.test(i));

  const onlyAnime =
    filters.mediaType === 'anime' ||
    filters.medium === 'anime' ||
    filters.format === 'ova' ||
    filters.format === 'ona' ||
    filters.format === 'music_video';

  const aniFormatParam =
    filters.format === 'film'
      ? 'MOVIE'
      : filters.format === 'series'
        ? 'TV'
        : filters.format === 'tv_short'
          ? 'TV_SHORT'
          : filters.format === 'ova'
            ? 'OVA'
            : filters.format === 'ona'
              ? 'ONA'
              : filters.format === 'special'
                ? 'SPECIAL'
                : filters.format === 'music_video'
                  ? 'MUSIC'
                  : undefined;

  await Promise.all([
    isTmdbConfigured() && !onlyAnime
      ? discoverTmdb(filters)
          .then((res) => {
            extraTmdb = res.items;
          })
          .catch(() => {})
      : Promise.resolve(),
    wantsAnime
      ? searchAniList(filters.query || '', filters.genres?.[0], aniFormatParam)
          .then((res) => {
            extraAnime = res;
          })
          .catch(() => {})
      : Promise.resolve(),
  ]);

  const combined = deduplicateMedia([...extraAnime, ...extraTmdb, ...pool]);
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
  if (parts.length < 2) return null;
  const provider = parts[0];
  const kind = parts.length >= 3 ? parts[1] : provider === 'anilist' ? 'anime' : '';
  const rawId = parts.length >= 3 ? parts[2] : parts[1];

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
      if (isTmdbConfigured() && curated.externalIds.tmdbId) {
        const liveKind = curated.format === 'series' ? 'tv' : 'movie';
        const enriched = await fetchTmdbDetails(liveKind, curated.externalIds.tmdbId).catch(() => null);
        if (enriched) {
          item = {
            ...curated,
            posterUrl: enriched.posterUrl || curated.posterUrl,
            backdropUrl: enriched.backdropUrl || curated.backdropUrl,
            cast: enriched.cast.length ? enriched.cast : curated.cast,
            trailers: enriched.trailers.length ? enriched.trailers : curated.trailers,
            producers: enriched.producers?.length ? enriched.producers : curated.producers,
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
  let providerCandidates: MediaItem[] = [];

  if (anchor.medium === 'anime') {
    // Only query AniList similar/recommendations when anchor is anime!
    const [alRecs, alGenre] = await Promise.all([
      anchor.externalIds.anilistId
        ? fetchAniListRecommendations(anchor.externalIds.anilistId).catch(() => [])
        : Promise.resolve([]),
      anchor.genres[0] ? searchAniList('', anchor.genres[0]).catch(() => []) : Promise.resolve([]),
    ]);
    providerCandidates = [...alRecs, ...alGenre];
  } else if (isTmdbConfigured() && anchor.externalIds.tmdbId) {
    // Hydrate real TMDB similar + recommendations for live-action/documentary titles (no unrelated anime!)
    const kind = anchor.format === 'series' ? 'tv' : 'movie';
    providerCandidates = await fetchTmdbSimilarAndRecommendations(
      kind,
      anchor.externalIds.tmdbId
    ).catch(() => []);
  }

  const combined = deduplicateMedia([...providerCandidates, ...pool]);
  return computeSimilarTitles(anchor, combined);
}

export async function runRecommendationWizard(
  input: RecommendationWizardInput
): Promise<RecommendationResponse> {
  const pool = await getUnifiedPool();
  const extras: MediaItem[] = [];

  const wantsAnime =
    input.contentType === 'anime' ||
    input.medium === 'anime' ||
    input.industries.some((i) => /anime/i.test(i));

  const jobs: Array<Promise<MediaItem[]>> = [];

  if (wantsAnime) {
    jobs.push(searchAniList('', input.genres[0]).catch(() => []));
  }

  if (isTmdbConfigured() && input.contentType !== 'anime') {
    const discoverFilters: DiscoverFilters = {
      mediaType:
        input.contentType === 'any'
          ? 'all'
          : (input.contentType as DiscoverFilters['mediaType']),
      industries: input.industries,
      regions: input.regions,
      genres: input.genres,
      language: input.language !== 'any' ? input.language : undefined,
      minRating: typeof input.minRating === 'number' && input.minRating > 0 ? input.minRating : undefined,
      maxRuntime:
        typeof input.maxDuration === 'number' && input.maxDuration > 0
          ? input.maxDuration
          : undefined,
      sortBy: 'popularity',
    };
    jobs.push(
      discoverTmdb(discoverFilters)
        .then((r) => r.items)
        .catch(() => [])
    );
  }

  const extraBatches = await Promise.all(jobs);
  for (const batch of extraBatches) extras.push(...batch);

  const combined = deduplicateMedia([...extras, ...pool]);
  return generateRecommendationResponse(combined, input);
}
