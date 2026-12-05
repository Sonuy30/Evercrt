import type {
  CastMember,
  DiscoverFilters,
  MediaItem,
  MediaType,
  RegionWatchAvailability,
  RelatedMediaRef,
  TrailerInfo,
  WatchProviderEntry,
} from '../../types/media.ts';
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

export function isTmdbConfigured(): boolean {
  return Boolean(process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY);
}

async function tmdbFetch<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T | null> {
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

export function classifyIndustries(
  originalLanguage: string,
  countries: string[],
  genres: string[]
): { primary: string; all: string[] } {
  const lang = (originalLanguage || '').toLowerCase();
  const cSet = new Set((countries || []).map((c) => c.toUpperCase()));
  const isAnim = genres.some((g) => g.toLowerCase() === 'animation');
  const all = new Set<string>();

  if (lang === 'ja' && isAnim) {
    all.add('Japanese Anime');
    all.add('Japanese');
  } else if (lang === 'ja' || cSet.has('JP')) {
    all.add('Japanese');
    if (isAnim) all.add('Japanese Anime');
  }

  if (lang === 'hi' || (cSet.has('IN') && lang === 'hi')) {
    all.add('Bollywood');
  }
  if (lang === 'ta') {
    all.add('South Indian');
    all.add('Tamil');
  }
  if (lang === 'te') {
    all.add('South Indian');
    all.add('Telugu');
  }
  if (lang === 'ml') {
    all.add('South Indian');
    all.add('Malayalam');
  }
  if (lang === 'kn') {
    all.add('South Indian');
    all.add('Kannada');
  }
  if (lang === 'ko' || cSet.has('KR')) {
    all.add('Korean');
  }
  if (lang === 'zh' || lang === 'cn' || cSet.has('CN') || cSet.has('TW') || cSet.has('HK')) {
    all.add('Chinese');
  }
  if (lang === 'th' || cSet.has('TH')) {
    all.add('Thai');
  }
  if (
    cSet.has('FR') ||
    cSet.has('DE') ||
    cSet.has('ES') ||
    cSet.has('IT') ||
    cSet.has('SE') ||
    cSet.has('DK') ||
    cSet.has('NO') ||
    cSet.has('PL') ||
    cSet.has('GB')
  ) {
    if (!cSet.has('US')) all.add('European');
  }
  if ((lang === 'en' && cSet.has('US')) || (lang === 'en' && all.size === 0)) {
    all.add('Hollywood');
  }

  if (all.size === 0) {
    all.add('International');
  }

  const list = Array.from(all);
  return { primary: list[0], all: list };
}

function deriveMoods(genres: string[], overview: string): string[] {
  const gLower = genres.map((g) => g.toLowerCase());
  const text = overview.toLowerCase();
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

function normalizeTmdbSummary(raw: any, forcedKind?: 'movie' | 'tv'): MediaItem {
  const kind: 'movie' | 'tv' = forcedKind || (raw.media_type === 'tv' || raw.first_air_date ? 'tv' : 'movie');
  const title = raw.title || raw.name || 'Untitled';
  const originalTitle = raw.original_title || raw.original_name || title;
  const releaseDate = raw.release_date || raw.first_air_date || null;
  const releaseYear = releaseDate ? Number(releaseDate.slice(0, 4)) || null : null;

  const genreMap = kind === 'movie' ? MOVIE_GENRES : TV_GENRES;
  const genres: string[] = Array.isArray(raw.genres)
    ? raw.genres.map((g: any) => g.name)
    : Array.isArray(raw.genre_ids)
    ? raw.genre_ids.map((id: number) => genreMap[id]).filter(Boolean)
    : [];

  const countries: string[] = Array.isArray(raw.origin_country)
    ? raw.origin_country
    : Array.isArray(raw.production_countries)
    ? raw.production_countries.map((c: any) => c.iso_3166_1)
    : [];

  const originalLanguage = raw.original_language || 'en';
  const { primary, all } = classifyIndustries(originalLanguage, countries, genres);

  let mediaType: MediaType = kind;
  let subCategory = kind === 'movie' ? 'Feature Film' : 'Series';

  if (genres.includes('Documentary')) {
    mediaType = 'documentary';
    subCategory = 'Documentary';
  } else if (genres.includes('Animation') && originalLanguage === 'ja') {
    mediaType = kind === 'movie' ? 'anime_movie' : 'anime';
    subCategory = kind === 'movie' ? 'Anime Film' : 'Anime Series';
  } else if (genres.includes('Reality')) {
    subCategory = 'Reality Show';
  }

  const posterUrl = raw.poster_path ? `${TMDB_IMAGE_BASE}/w500${raw.poster_path}` : '';
  const backdropUrl = raw.backdrop_path ? `${TMDB_IMAGE_BASE}/w1280${raw.backdrop_path}` : posterUrl;
  const isUpcoming = releaseDate ? new Date(releaseDate) > new Date() : false;

  return {
    key: `tmdb:${kind}:${raw.id}`,
    provider: 'tmdb',
    externalIds: {
      tmdbId: raw.id,
      imdbId: raw.external_ids?.imdb_id || raw.imdb_id,
    },
    title,
    originalTitle,
    overview: raw.overview || 'Synopsis unavailable.',
    tagline: raw.tagline || undefined,
    mediaType,
    subCategory,
    industry: primary,
    industries: all,
    releaseDate,
    releaseYear,
    runtimeMinutes: typeof raw.runtime === 'number' ? raw.runtime : null,
    episodeDuration:
      Array.isArray(raw.episode_run_time) && raw.episode_run_time.length > 0
        ? raw.episode_run_time[0]
        : null,
    seasons: typeof raw.number_of_seasons === 'number' ? raw.number_of_seasons : null,
    episodes: typeof raw.number_of_episodes === 'number' ? raw.number_of_episodes : null,
    genres,
    moods: deriveMoods(genres, raw.overview || ''),
    originalLanguage,
    spokenLanguages: Array.isArray(raw.spoken_languages)
      ? raw.spoken_languages.map((s: any) => s.english_name || s.iso_639_1)
      : [originalLanguage],
    countries,
    posterUrl,
    backdropUrl,
    rating: typeof raw.vote_average === 'number' && raw.vote_average > 0 ? Number(raw.vote_average.toFixed(1)) : null,
    ratingCount: raw.vote_count || 0,
    ratingSource: 'TMDB',
    popularity: raw.popularity || 0,
    status: raw.status || null,
    isUpcoming,
    dubbingAvailable: [],
    keywords: [],
    director: null,
    creators: Array.isArray(raw.created_by) ? raw.created_by.map((c: any) => c.name) : [],
    writers: [],
    productionCompanies: Array.isArray(raw.production_companies)
      ? raw.production_companies.map((p: any) => p.name)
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
    .filter((r) => r.media_type !== 'person')
    .map((r) => normalizeTmdbSummary(r, kind === 'all' ? undefined : kind));
}

export async function discoverTmdb(filters: DiscoverFilters): Promise<{ items: MediaItem[]; totalPages: number }> {
  const kind = filters.mediaType === 'tv' ? 'tv' : 'movie';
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
    params['vote_count.gte'] = 150;
  } else if (
    (!filters.sortBy || filters.sortBy === 'popularity') &&
    !filters.minRating &&
    (!filters.yearFrom || filters.yearFrom < new Date().getFullYear())
  ) {
    params['vote_count.gte'] = 30;
  }
  if (filters.minRating) {
    params['vote_average.gte'] = filters.minRating;
    params['vote_count.gte'] = 50;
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

  if (filters.industries && filters.industries.length > 0 && !filters.language) {
    const ind = filters.industries[0].toLowerCase();
    if (ind === 'bollywood') {
      params.with_original_language = 'hi';
      if (kind === 'tv') params.without_genres = '10764,10766,10767';
    } else if (ind === 'korean') {
      params.with_original_language = 'ko';
      if (kind === 'tv') params.without_genres = '10764,10767';
    } else if (ind === 'japanese' || ind === 'japanese anime') params.with_original_language = 'ja';
    else if (ind === 'chinese') params.with_original_language = 'zh';
    else if (ind === 'tamil') params.with_original_language = 'ta';
    else if (ind === 'telugu') params.with_original_language = 'te';
    else if (ind === 'malayalam') params.with_original_language = 'ml';
    else if (ind === 'kannada') params.with_original_language = 'kn';
    else if (ind === 'south indian') params.with_original_language = 'ta|te|ml|kn';
    else if (ind === 'thai') params.with_original_language = 'th';
    else if (ind === 'hollywood') {
      params.with_original_language = 'en';
      params.with_origin_country = 'US';
    }
  }

  const data = await tmdbFetch<{ results: any[]; total_pages: number }>(`/discover/${kind}`, params);
  if (!data?.results) return { items: [], totalPages: 1 };
  return {
    items: data.results
      .filter((r) => Boolean(r.poster_path))
      .map((r) => normalizeTmdbSummary(r, kind)),
    totalPages: Math.min(data.total_pages || 1, 20),
  };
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
    .filter((c: any) => ['Writer', 'Screenplay', 'Story'].includes(c.job))
    .map((c: any) => c.name)
    .slice(0, 4);

  const cast: CastMember[] = (raw.credits?.cast || []).slice(0, 14).map((c: any) => ({
    id: String(c.id),
    name: c.name,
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
  const keywords = kwList.map((k: any) => k.name).slice(0, 15);

  const recItems: RelatedMediaRef[] = [
    ...(raw.recommendations?.results || []),
    ...(raw.similar?.results || []),
  ]
    .slice(0, 12)
    .map((r: any) => {
      const rKind = kind;
      return {
        relationType: 'Recommended',
        key: `tmdb:${rKind}:${r.id}`,
        title: r.title || r.name || 'Untitled',
        mediaType: rKind,
        posterUrl: r.poster_path ? `${TMDB_IMAGE_BASE}/w342${r.poster_path}` : '',
        releaseYear: (r.release_date || r.first_air_date)
          ? Number((r.release_date || r.first_air_date).slice(0, 4)) || null
          : null,
        rating: typeof r.vote_average === 'number' && r.vote_average > 0 ? Number(r.vote_average.toFixed(1)) : null,
        ratingSource: 'TMDB' as const,
      };
    });

  return {
    ...base,
    director: directors[0] || null,
    writers: Array.from(new Set(writers)),
    keywords,
    cast,
    trailers,
    watchProviders,
    relations: recItems,
  };
}
