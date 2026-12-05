import type { CastMember, MediaItem } from '../../types/media.ts';
import { fetchWithRetry, getCached, setCached } from './cache.ts';
import { classifyIndustries } from './tmdbProvider.ts';

const TVMAZE_BASE = 'https://api.tvmaze.com';

function stripHtml(html: string | null | undefined): string {
  if (!html) return 'Synopsis unavailable.';
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function normalizeLanguageCode(language: string | null | undefined): string {
  const l = (language || '').toLowerCase();
  if (l === 'korean') return 'ko';
  if (l === 'japanese') return 'ja';
  if (l === 'hindi') return 'hi';
  if (l === 'chinese' || l === 'mandarin') return 'zh';
  if (l === 'spanish') return 'es';
  if (l === 'french') return 'fr';
  if (l === 'german') return 'de';
  if (l === 'tamil') return 'ta';
  if (l === 'telugu') return 'te';
  if (l === 'thai') return 'th';
  return 'en';
}

function normalizeTvMazeShow(raw: any): MediaItem {
  const langCode = normalizeLanguageCode(raw.language);
  const countryCode = raw.network?.country?.code || raw.webChannel?.country?.code || 'US';
  const genres: string[] = Array.isArray(raw.genres) ? raw.genres : [];
  const { primary, all } = classifyIndustries(langCode, [countryCode], genres);

  const releaseYear = raw.premiered ? Number(raw.premiered.slice(0, 4)) || null : null;
  const rating = typeof raw.rating?.average === 'number' ? raw.rating.average : null;

  const cast: CastMember[] = (raw._embedded?.cast || []).slice(0, 12).map((c: any) => ({
    id: String(c.person?.id || Math.random()),
    name: c.person?.name || 'Actor',
    character: c.character?.name || 'Role',
    imageUrl: c.person?.image?.medium || undefined,
  }));

  const creators: string[] = (raw._embedded?.crew || [])
    .filter((c: any) => /creator|showrunner|executive producer/i.test(c.type || ''))
    .map((c: any) => c.person?.name)
    .filter(Boolean)
    .slice(0, 4);

  const episodesList = raw._embedded?.episodes || [];
  const seasonSet = new Set(episodesList.map((e: any) => e.season).filter(Boolean));
  const networkName = raw.network?.name || raw.webChannel?.name;

  return {
    key: `tvmaze:show:${raw.id}`,
    provider: 'tvmaze',
    externalIds: {
      tvMazeId: raw.id,
      imdbId: raw.externals?.imdb || undefined,
    },
    title: raw.name || 'Untitled Series',
    originalTitle: raw.name || 'Untitled Series',
    overview: stripHtml(raw.summary),
    mediaType: genres.includes('Documentary') ? 'documentary' : 'tv',
    subCategory: raw.webChannel ? 'Web Series' : 'TV Series',
    industry: primary,
    industries: all,
    releaseDate: raw.premiered || null,
    releaseYear,
    runtimeMinutes: null,
    episodeDuration: raw.averageRuntime || raw.runtime || null,
    seasons: seasonSet.size > 0 ? seasonSet.size : null,
    episodes: episodesList.length > 0 ? episodesList.length : null,
    genres: genres.length > 0 ? genres : ['Drama'],
    moods: genres.includes('Crime') || genres.includes('Thriller') ? ['Suspenseful', 'Dark'] : ['Emotional'],
    originalLanguage: langCode,
    spokenLanguages: raw.language ? [raw.language] : ['English'],
    countries: [countryCode],
    posterUrl: raw.image?.original || raw.image?.medium || '',
    backdropUrl: raw.image?.original || raw.image?.medium || '',
    rating,
    ratingCount: rating ? 1200 : 0,
    ratingSource: 'TVmaze',
    popularity: raw.weight || 50,
    status: raw.status || null,
    isUpcoming: raw.status === 'In Development' || (raw.premiered ? new Date(raw.premiered) > new Date() : false),
    dubbingAvailable: [],
    keywords: networkName ? [networkName] : [],
    director: null,
    creators: Array.from(new Set(creators)),
    writers: [],
    productionCompanies: networkName ? [networkName] : [],
    cast,
    trailers: [],
    watchProviders: {},
    relations: [],
  };
}

export async function searchTvMaze(query: string): Promise<MediaItem[]> {
  const cacheKey = `tvmaze:search:${query.toLowerCase()}`;
  const cached = getCached<MediaItem[]>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetchWithRetry(`${TVMAZE_BASE}/search/shows?q=${encodeURIComponent(query)}`);
    if (!res.ok) return [];
    const data = (await res.json()) as any[];
    const items = data.slice(0, 14).map((entry) => normalizeTvMazeShow(entry.show));
    setCached(cacheKey, items, 1000 * 60 * 20);
    return items;
  } catch (error) {
    console.error('TVmaze search failed:', error);
    return [];
  }
}

export async function fetchTvMazeDetails(id: number): Promise<MediaItem | null> {
  const cacheKey = `tvmaze:detail:${id}`;
  const cached = getCached<MediaItem>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetchWithRetry(
      `${TVMAZE_BASE}/shows/${id}?embed[]=cast&embed[]=episodes&embed[]=crew`
    );
    if (!res.ok) return null;
    const raw = await res.json();
    const item = normalizeTvMazeShow(raw);
    setCached(cacheKey, item, 1000 * 60 * 30);
    return item;
  } catch (error) {
    console.error('TVmaze detail failed:', error);
    return null;
  }
}

export async function fetchTvMazePopular(): Promise<MediaItem[]> {
  const cacheKey = 'tvmaze:popular:page0';
  const cached = getCached<MediaItem[]>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetchWithRetry(`${TVMAZE_BASE}/shows?page=0`);
    if (!res.ok) return [];
    const rawList = (await res.json()) as any[];
    const top = rawList
      .filter((s) => s.rating?.average && s.image?.original)
      .sort((a, b) => (b.weight || 0) - (a.weight || 0))
      .slice(0, 18)
      .map(normalizeTvMazeShow);
    setCached(cacheKey, top, 1000 * 60 * 30);
    return top;
  } catch (error) {
    console.error('TVmaze popular failed:', error);
    return [];
  }
}
