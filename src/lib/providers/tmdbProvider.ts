import type {
  CastMember,
  DiscoverFilters,
  MediaItem,
  MediaRegion,
  RegionWatchAvailability,
  RelatedMediaRef,
  TrailerInfo,
  WatchProviderEntry,
} from '../../types/media.ts';
import {
  classifyTitle,
  getLanguageDisplayName,
  getSouthIndianLanguageFromLegacyIndustry,
  mapIndustryFilterToRegion,
  normalizeCountryCodes,
  normalizeLanguageCode,
} from '../classification.ts';
import { fetchWithRetry, getCached, setCached } from './cache.ts';
import { buildSafeTrailer } from './trailerProvider.ts';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

const MOVIE_GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

const TV_GENRES: Record<number, string> = {
  10759: 'Action & Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  10762: 'Kids',
  9648: 'Mystery',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
  37: 'Western',
};

const MOVIE_GENRE_NAME_TO_ID: Record<string, number> = {
  action: 28,
  adventure: 12,
  animation: 16,
  comedy: 35,
  crime: 80,
  documentary: 99,
  drama: 18,
  family: 10751,
  fantasy: 14,
  history: 36,
  horror: 27,
  music: 10402,
  mystery: 9648,
  romance: 10749,
  'science fiction': 878,
  'sci-fi': 878,
  thriller: 53,
  war: 10752,
  western: 37,
};

const TV_GENRE_NAME_TO_ID: Record<string, number> = {
  action: 10759,
  adventure: 10759,
  'action & adventure': 10759,
  animation: 16,
  comedy: 35,
  crime: 80,
  documentary: 99,
  drama: 18,
  family: 10751,
  fantasy: 10765,
  'sci-fi': 10765,
  'science fiction': 10765,
  'sci-fi & fantasy': 10765,
  mystery: 9648,
  reality: 10764,
  war: 10768,
  western: 37,
};

export function isTmdbConfigured(): boolean {
  return Boolean(process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY);
}

async function tmdbFetch<T>(
  path: string,
  params: Record<string, string | number | undefined> = {}
): Promise<T | null> {
  if (!isTmdbConfigured()) return null;

  const url = new URL(`${TMDB_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (apiKey) {
    url.searchParams.set('api_key', apiKey);
  }

  const cacheKey = `tmdb:${url.toString()}`;
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  const res = await fetchWithRetry(url.toString(), { headers });
  if (!res.ok) return null;
  const data = (await res.json()) as T;
  setCached(cacheKey, data, 1000 * 60 * 15);
  return data;
}

function deriveMoods(genres: string[], overview: string): string[] {
  const gLower = genres.map((g) => g.toLowerCase());
  const text = (overview || '').toLowerCase();
  const moods = new Set<string>();

  if (gLower.some((g) => g.includes('thriller') || g.includes('mystery') || g.includes('crime'))) {
    moods.add('Suspenseful');
    moods.add('Dark');
  }
  if (gLower.some((g) => g.includes('sci-fi') || g.includes('science fiction') || g.includes('mystery'))) {
    moods.add('Mind-bending');
  }
  if (gLower.some((g) => g.includes('drama'))) {
    moods.add('Emotional');
  }
  if (gLower.some((g) => g.includes('action') || g.includes('adventure'))) {
    moods.add('Exciting');
  }
  if (gLower.some((g) => g.includes('comedy'))) {
    moods.add('Funny');
    moods.add('Relaxing');
  }
  if (gLower.some((g) => g.includes('romance'))) {
    moods.add('Romantic');
    moods.add('Emotional');
  }
  if (gLower.some((g) => g.includes('horror'))) {
    moods.add('Dark');
    moods.add('Suspenseful');
  }
  if (gLower.some((g) => g.includes('family') || g.includes('animation'))) {
    moods.add('Relaxing');
    moods.add('Inspirational');
  }
  if (text.includes('inspire') || text.includes('dream') || text.includes('triumph') || gLower.includes('history')) {
    moods.add('Inspirational');
  }
  return Array.from(moods);
}

export function normalizeTmdbSummary(
  raw: any,
  forcedKind?: 'movie' | 'tv',
  originHintCountries?: string[]
): MediaItem {
  const kind: 'movie' | 'tv' =
    forcedKind || (raw.media_type === 'tv' || (!raw.release_date && raw.first_air_date) ? 'tv' : 'movie');
  const title = raw.title || raw.name || 'Untitled';
  const originalTitle = raw.original_title || raw.original_name || title;
  const releaseDate = raw.release_date || raw.first_air_date || null;
  const releaseYear = releaseDate ? Number(releaseDate.slice(0, 4)) || null : null;

  const genreMap = kind === 'movie' ? MOVIE_GENRES : TV_GENRES;
  const genreIds: number[] = Array.isArray(raw.genre_ids)
    ? raw.genre_ids
    : Array.isArray(raw.genres)
      ? raw.genres.map((g: any) => g.id).filter((id: unknown) => typeof id === 'number')
      : [];

  const genres: string[] = Array.isArray(raw.genres)
    ? raw.genres.map((g: any) => g.name).filter(Boolean)
    : genreIds.map((id: number) => genreMap[id]).filter(Boolean);

  const rawCountries: string[] = Array.isArray(raw.production_countries) && raw.production_countries.length > 0
    ? raw.production_countries.map((c: any) => c.iso_3166_1)
    : Array.isArray(raw.origin_country) && raw.origin_country.length > 0
      ? raw.origin_country
      : [];

  const countries = normalizeCountryCodes(rawCountries);
  const originalLanguage = normalizeLanguageCode(raw.original_language);

  const classification = classifyTitle({
    source: 'tmdb',
    rawFormat: kind,
    originalLanguage,
    countries,
    genres,
    genreIds,
    originHintCountries,
  });

  const spokenLanguages: string[] = Array.isArray(raw.spoken_languages) && raw.spoken_languages.length > 0
    ? raw.spoken_languages
        .map((s: any) => s.english_name || getLanguageDisplayName(s.iso_639_1))
        .filter((v: string | null): v is string => Boolean(v))
    : originalLanguage
      ? [getLanguageDisplayName(originalLanguage) || originalLanguage]
      : [];

  const posterUrl = raw.poster_path ? `${TMDB_IMAGE_BASE}/w500${raw.poster_path}` : '';
  const backdropUrl = raw.backdrop_path ? `${TMDB_IMAGE_BASE}/w1280${raw.backdrop_path}` : posterUrl;
  const isUpcoming = releaseDate ? new Date(releaseDate) > new Date() : false;

  const effectiveCountries =
    countries.length > 0 ? countries : normalizeCountryCodes(originHintCountries);

  return {
    key: `tmdb:${kind}:${raw.id}`,
    provider: 'tmdb',
    externalIds: {
      tmdbId: raw.id,
      imdbId: raw.external_ids?.imdb_id || raw.imdb_id || undefined,
    },
    title,
    originalTitle,
    overview: raw.overview || 'Synopsis unavailable.',
    tagline: raw.tagline || undefined,
    format: classification.format,
    medium: classification.medium,
    region: classification.region,
    classificationSource: classification.classificationSource,
    mediaType: classification.mediaType,
    subCategory: classification.subCategory,
    industry: classification.industry,
    industries: classification.industries,
    releaseDate,
    releaseYear,
    runtimeMinutes: typeof raw.runtime === 'number' && raw.runtime > 0 ? raw.runtime : null,
    episodeDuration:
      Array.isArray(raw.episode_run_time) && raw.episode_run_time.length > 0 && raw.episode_run_time[0] > 0
        ? raw.episode_run_time[0]
        : null,
    seasons: typeof raw.number_of_seasons === 'number' ? raw.number_of_seasons : null,
    episodes: typeof raw.number_of_episodes === 'number' ? raw.number_of_episodes : null,
    isEpisodeCountVerified: typeof raw.number_of_episodes === 'number',
    genres,
    moods: deriveMoods(genres, raw.overview || ''),
    originalLanguage,
    spokenLanguages,
    countries: effectiveCountries,
    posterUrl,
    backdropUrl,
    rating:
      typeof raw.vote_average === 'number' && raw.vote_average > 0
        ? Number(raw.vote_average.toFixed(1))
        : null,
    ratingCount: typeof raw.vote_count === 'number' ? raw.vote_count : null,
    ratingSource: 'TMDB',
    popularity: typeof raw.popularity === 'number' ? raw.popularity : null,
    status: raw.status || null,
    isUpcoming,
    dubbingAvailable: [],
    keywords: [],
    director: null,
    creators: Array.isArray(raw.created_by) ? raw.created_by.map((c: any) => c.name).filter(Boolean) : [],
    writers: [],
    producers: [],
    productionCompanies: Array.isArray(raw.production_companies)
      ? raw.production_companies.map((p: any) => p.name).filter(Boolean)
      : [],
    cast: [],
    trailers: [],
    watchProviders: {},
    relations: [],
  };
}

export async function fetchTmdbTrending(kind: 'movie' | 'tv' | 'all' = 'all'): Promise<MediaItem[]> {
  const data = await tmdbFetch<{ results: any[] }>(`/trending/${kind}/week`, { language: 'en-US' });
  if (!data?.results) return [];
  return data.results
    .filter((r) => r.media_type !== 'person' && Boolean(r.poster_path))
    .map((r) => normalizeTmdbSummary(r, kind === 'all' ? undefined : kind));
}

function buildRegionParams(
  regionOrIndustry: string,
  kind: 'movie' | 'tv',
  explicitLanguage?: string
): { params: Record<string, string | number | undefined>; originHint?: string[] } {
  const params: Record<string, string | number | undefined> = {};
  const region = mapIndustryFilterToRegion(regionOrIndustry);
  const southLang = getSouthIndianLanguageFromLegacyIndustry(regionOrIndustry);
  const lower = regionOrIndustry.trim().toLowerCase();

  if (region === 'IN_BOLLYWOOD') {
    params.with_origin_country = 'IN';
    params.with_original_language = explicitLanguage || 'hi';
    if (kind === 'tv') params.without_genres = '10764,10766,10767';
    return { params, originHint: ['IN'] };
  }
  if (region === 'IN_SOUTH') {
    params.with_origin_country = 'IN';
    params.with_original_language = explicitLanguage || southLang || 'ta|te|ml|kn';
    if (kind === 'tv') params.without_genres = '10764,10766,10767';
    return { params, originHint: ['IN'] };
  }
  if (region === 'IN_REGIONAL') {
    params.with_origin_country = 'IN';
    params.with_original_language = explicitLanguage || 'mr|bn|pa|gu';
    return { params, originHint: ['IN'] };
  }
  if (region === 'US_HOLLYWOOD') {
    params.with_origin_country = 'US';
    if (explicitLanguage) params.with_original_language = explicitLanguage;
    else params.with_original_language = 'en';
    return { params, originHint: ['US'] };
  }
  if (region === 'KR') {
    params.with_origin_country = 'KR';
    params.with_original_language = explicitLanguage || 'ko';
    if (kind === 'tv') params.without_genres = '10764,10767';
    return { params, originHint: ['KR'] };
  }
  if (region === 'JP') {
    params.with_origin_country = 'JP';
    params.with_original_language = explicitLanguage || 'ja';
    if (lower === 'japanese anime' || lower === 'anime') {
      params.with_genres = '16';
    } else if (lower === 'japanese') {
      params.without_genres = '16';
    }
    return { params, originHint: ['JP'] };
  }
  if (region === 'CN') {
    params.with_origin_country = 'CN|HK|TW';
    params.with_original_language = explicitLanguage || 'zh';
    if (kind === 'tv') params.without_genres = '10764,10767';
    return { params, originHint: ['CN'] };
  }
  if (region === 'TH') {
    params.with_origin_country = 'TH';
    params.with_original_language = explicitLanguage || 'th';
    return { params, originHint: ['TH'] };
  }
  if (region === 'EUROPE') {
    params.with_origin_country = 'GB|FR|DE|ES|IT|SE|DK|NO';
    if (explicitLanguage) params.with_original_language = explicitLanguage;
    return { params, originHint: ['GB'] };
  }
  return { params };
}

async function discoverSingleTmdbQuery(
  kind: 'movie' | 'tv',
  filters: DiscoverFilters,
  regionTarget?: string
): Promise<{ items: MediaItem[]; totalPages: number }> {
  const params: Record<string, string | number | undefined> = {
    page: filters.page || 1,
    include_adult: 'false',
    language: 'en-US',
    sort_by:
      filters.sortBy === 'rating'
        ? 'vote_average.desc'
        : filters.sortBy === 'recent'
          ? kind === 'movie'
            ? 'primary_release_date.desc'
            : 'first_air_date.desc'
          : 'popularity.desc',
  };

  if (filters.sortBy === 'rating') {
    params['vote_count.gte'] = 120;
  } else if (
    (!filters.sortBy || filters.sortBy === 'popularity') &&
    !filters.minRating &&
    (!filters.yearFrom || filters.yearFrom < new Date().getFullYear())
  ) {
    params['vote_count.gte'] = 25;
  }

  if (filters.minRating) {
    params['vote_average.gte'] = filters.minRating;
    params['vote_count.gte'] = 40;
  }
  if (filters.yearFrom) {
    params[kind === 'movie' ? 'primary_release_date.gte' : 'first_air_date.gte'] = `${filters.yearFrom}-01-01`;
  }
  if (filters.yearTo) {
    params[kind === 'movie' ? 'primary_release_date.lte' : 'first_air_date.lte'] = `${filters.yearTo}-12-31`;
  }
  if (filters.maxRuntime) {
    params['with_runtime.lte'] = filters.maxRuntime;
  }
  if (filters.language) {
    params.with_original_language = filters.language;
  }
  if (filters.country) {
    params.with_origin_country = filters.country;
  }

  let originHint: string[] | undefined = filters.country ? [filters.country] : undefined;

  if (regionTarget) {
    const rp = buildRegionParams(regionTarget, kind, filters.language);
    Object.assign(params, rp.params);
    if (rp.originHint) originHint = rp.originHint;
  }

  // Genre IDs for TMDB query
  const genreIdsToInclude = new Set<number>();
  if (params.with_genres) {
    String(params.with_genres)
      .split(',')
      .forEach((id) => {
        const n = Number(id);
        if (n) genreIdsToInclude.add(n);
      });
  }
  if (filters.mediaType === 'documentary' || filters.medium === 'documentary') {
    genreIdsToInclude.add(99);
  }
  if (filters.medium === 'other_animation') {
    genreIdsToInclude.add(16);
  }
  if (filters.genres && filters.genres.length > 0) {
    const map = kind === 'movie' ? MOVIE_GENRE_NAME_TO_ID : TV_GENRE_NAME_TO_ID;
    for (const g of filters.genres) {
      const id = map[g.toLowerCase()];
      if (id) genreIdsToInclude.add(id);
    }
  }
  if (genreIdsToInclude.size > 0) {
    params.with_genres = Array.from(genreIdsToInclude).join('|');
  }

  const data = await tmdbFetch<{ results: any[]; total_pages: number }>(`/discover/${kind}`, params);
  if (!data?.results) return { items: [], totalPages: 1 };

  return {
    items: data.results
      .filter((r) => Boolean(r.poster_path))
      .map((r) => normalizeTmdbSummary(r, kind, originHint)),
    totalPages: Math.min(data.total_pages || 1, 20),
  };
}

export async function discoverTmdb(
  filters: DiscoverFilters
): Promise<{ items: MediaItem[]; totalPages: number }> {
  const kinds: Array<'movie' | 'tv'> = [];
  if (filters.format === 'film' || filters.mediaType === 'movie') {
    kinds.push('movie');
  } else if (filters.format === 'series' || filters.mediaType === 'tv') {
    kinds.push('tv');
  } else {
    // 'all' or 'documentary' -> fetch both films and series so neither format is silently dropped
    kinds.push('movie', 'tv');
  }

  const regionTargets: string[] = [];
  if (filters.regions && filters.regions.length > 0) {
    regionTargets.push(...filters.regions.slice(0, 4));
  } else if (filters.industries && filters.industries.length > 0) {
    regionTargets.push(...filters.industries.slice(0, 4));
  }

  const jobs: Array<Promise<{ items: MediaItem[]; totalPages: number }>> = [];
  if (regionTargets.length === 0) {
    for (const k of kinds) {
      jobs.push(discoverSingleTmdbQuery(k, filters));
    }
  } else {
    for (const target of regionTargets) {
      for (const k of kinds) {
        jobs.push(discoverSingleTmdbQuery(k, filters, target));
      }
    }
  }

  const results = await Promise.all(jobs);
  const maxPages = results.reduce((acc, r) => Math.max(acc, r.totalPages), 1);

  // Interleave results across queries so all selected regions and both movie/TV formats are balanced
  const interleaved: MediaItem[] = [];
  const maxLen = results.reduce((acc, r) => Math.max(acc, r.items.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const batch of results) {
      if (batch.items[i]) interleaved.push(batch.items[i]);
    }
  }

  return { items: interleaved, totalPages: maxPages };
}

export async function searchTmdb(query: string): Promise<MediaItem[]> {
  const data = await tmdbFetch<{ results: any[] }>('/search/multi', {
    query,
    include_adult: 'false',
    language: 'en-US',
    page: 1,
  });
  if (!data?.results) return [];
  return data.results
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .slice(0, 20)
    .map((r) => normalizeTmdbSummary(r, r.media_type));
}

export async function fetchTmdbSimilarAndRecommendations(
  kind: 'movie' | 'tv',
  id: number
): Promise<MediaItem[]> {
  const [recs, sim] = await Promise.all([
    tmdbFetch<{ results: any[] }>(`/${kind}/${id}/recommendations`, { language: 'en-US', page: 1 }),
    tmdbFetch<{ results: any[] }>(`/${kind}/${id}/similar`, { language: 'en-US', page: 1 }),
  ]);

  const seen = new Set<number>();
  const merged: MediaItem[] = [];
  for (const r of [...(recs?.results || []), ...(sim?.results || [])]) {
    if (!r?.id || seen.has(r.id) || !r.poster_path) continue;
    seen.add(r.id);
    merged.push(normalizeTmdbSummary(r, kind));
  }
  return merged.slice(0, 24);
}

export async function fetchTmdbDetails(kind: 'movie' | 'tv', id: number): Promise<MediaItem | null> {
  const raw = await tmdbFetch<any>(`/${kind}/${id}`, {
    append_to_response: 'credits,videos,watch/providers,recommendations,similar,keywords,external_ids',
    language: 'en-US',
  });
  if (!raw) return null;

  const base = normalizeTmdbSummary(raw, kind);

  const crew = raw.credits?.crew || [];
  const directors = crew.filter((c: any) => c.job === 'Director').map((c: any) => c.name);
  const writers = crew
    .filter((c: any) => ['Writer', 'Screenplay', 'Story', 'Teleplay'].includes(c.job))
    .map((c: any) => c.name)
    .slice(0, 4);
  const producers = crew
    .filter((c: any) => ['Producer', 'Executive Producer'].includes(c.job))
    .map((c: any) => c.name)
    .slice(0, 4);

  const cast: CastMember[] = (raw.credits?.cast || []).slice(0, 14).map((c: any, idx: number) => ({
    id: String(c.id ?? `tmdb-cast-${idx}`),
    name: c.name || 'Actor',
    character: c.character || 'Cast',
    role: c.known_for_department || 'Acting',
    imageUrl: c.profile_path ? `${TMDB_IMAGE_BASE}/w185${c.profile_path}` : undefined,
  }));

  const trailers: TrailerInfo[] = (raw.videos?.results || [])
    .filter((v: any) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'))
    .map((v: any) =>
      buildSafeTrailer({
        id: v.id,
        name: v.name,
        site: v.site,
        key: v.key,
        official: v.official,
      })
    )
    .filter((t: TrailerInfo | null): t is TrailerInfo => Boolean(t))
    .slice(0, 4);

  const watchProviders: Record<string, RegionWatchAvailability> = {};
  const wpResults = raw['watch/providers']?.results || {};
  for (const [regionCode, regionData] of Object.entries<any>(wpResults)) {
    const providers: WatchProviderEntry[] = [];
    const seen = new Set<string>();
    const mapBucket = (arr: any[] | undefined, availabilityType: WatchProviderEntry['availabilityType']) => {
      for (const p of arr || []) {
        const key = `${p.provider_id}-${availabilityType}`;
        if (seen.has(key)) continue;
        seen.add(key);
        providers.push({
          id: String(p.provider_id),
          name: p.provider_name,
          logoUrl: p.logo_path ? `${TMDB_IMAGE_BASE}/w92${p.logo_path}` : '',
          availabilityType,
          link: regionData.link,
        });
      }
    };
    mapBucket(regionData.flatrate, 'stream');
    mapBucket(regionData.free, 'free');
    mapBucket(regionData.ads, 'ads');
    mapBucket(regionData.rent, 'rent');
    mapBucket(regionData.buy, 'buy');
    if (providers.length > 0) {
      watchProviders[regionCode] = {
        region: regionCode,
        link: regionData.link,
        providers,
      };
    }
  }

  const kwList = raw.keywords?.keywords || raw.keywords?.results || [];
  const keywords = kwList.map((k: any) => k.name).filter(Boolean).slice(0, 15);

  const recItems: RelatedMediaRef[] = [];
  const seenRel = new Set<number>();
  for (const r of [...(raw.recommendations?.results || []), ...(raw.similar?.results || [])]) {
    if (!r?.id || seenRel.has(r.id)) continue;
    seenRel.add(r.id);
    const relNorm = normalizeTmdbSummary(r, kind);
    recItems.push({
      relationType: 'Recommended',
      key: relNorm.key,
      title: relNorm.title,
      mediaType: relNorm.mediaType,
      format: relNorm.format,
      medium: relNorm.medium,
      posterUrl: r.poster_path ? `${TMDB_IMAGE_BASE}/w342${r.poster_path}` : '',
      releaseYear: relNorm.releaseYear,
      rating: relNorm.rating,
      ratingSource: 'TMDB',
    });
    if (recItems.length >= 12) break;
  }

  return {
    ...base,
    director: directors[0] || null,
    writers: Array.from(new Set(writers)),
    producers: Array.from(new Set(producers)),
    keywords,
    cast,
    trailers,
    watchProviders,
    relations: recItems,
  };
}
