import type { CastMember, MediaItem } from '../../types/media.ts';
import {
  classifyTitle,
  normalizeCountryCodes,
  normalizeLanguageCode,
} from '../classification.ts';
import { fetchWithRetry, getCached, setCached } from './cache.ts';

const TVMAZE_BASE = 'https://api.tvmaze.com';

function stripHtml(html: string | null | undefined): string {
  if (!html) return 'Synopsis unavailable.';
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function deriveTvMazeMoods(genres: string[]): string[] {
  const gLower = genres.map((g) => g.toLowerCase());
  const moods = new Set<string>();
  if (gLower.some((g) => g.includes('crime') || g.includes('thriller') || g.includes('mystery'))) {
    moods.add('Suspenseful');
    moods.add('Dark');
  }
  if (gLower.some((g) => g.includes('drama'))) moods.add('Emotional');
  if (gLower.some((g) => g.includes('comedy'))) {
    moods.add('Funny');
    moods.add('Relaxing');
  }
  if (gLower.some((g) => g.includes('action') || g.includes('adventure'))) moods.add('Exciting');
  if (gLower.some((g) => g.includes('science-fiction') || g.includes('sci-fi') || g.includes('supernatural'))) {
    moods.add('Mind-bending');
  }
  if (gLower.some((g) => g.includes('horror'))) moods.add('Dark');
  if (gLower.some((g) => g.includes('romance'))) moods.add('Romantic');
  return Array.from(moods);
}

export function normalizeTvMazeShow(raw: any): MediaItem {
  const originalLanguage = normalizeLanguageCode(raw.language);
  const rawCountry = raw.network?.country?.code || raw.webChannel?.country?.code || null;
  const countries = normalizeCountryCodes(rawCountry ? [rawCountry] : []);
  const genres: string[] = Array.isArray(raw.genres) ? raw.genres.filter(Boolean) : [];

  // Preserve format: 'series' even when medium is 'documentary' or 'reality'
  const rawTypeHint =
    typeof raw.type === 'string' && /documentary/i.test(raw.type)
      ? [...genres, 'Documentary']
      : typeof raw.type === 'string' && /reality/i.test(raw.type)
        ? [...genres, 'Reality']
        : genres;

  const classification = classifyTitle({
    source: 'tvmaze',
    rawFormat: 'series',
    originalLanguage,
    countries,
    genres: rawTypeHint,
  });

  const releaseYear = raw.premiered ? Number(raw.premiered.slice(0, 4)) || null : null;
  const rating =
    typeof raw.rating?.average === 'number' && raw.rating.average > 0
      ? Number(raw.rating.average.toFixed(1))
      : null;

  const cast: CastMember[] = (raw._embedded?.cast || []).slice(0, 12).map((c: any, idx: number) => ({
    id: String(c.person?.id ?? `tvmaze-cast-${raw.id}-${idx}`),
    name: c.person?.name || 'Unknown Actor',
    character: c.character?.name || 'Role',
    imageUrl: c.person?.image?.medium || undefined,
  }));

  const creators: string[] = (raw._embedded?.crew || [])
    .filter((c: any) => /creator|showrunner/i.test(c.type || ''))
    .map((c: any) => c.person?.name)
    .filter(Boolean)
    .slice(0, 4);

  const producers: string[] = (raw._embedded?.crew || [])
    .filter((c: any) => /executive producer|producer/i.test(c.type || ''))
    .map((c: any) => c.person?.name)
    .filter(Boolean)
    .slice(0, 4);

  const hasEmbeddedEpisodes = Array.isArray(raw._embedded?.episodes) && raw._embedded.episodes.length > 0;
  const episodesList = hasEmbeddedEpisodes ? raw._embedded.episodes : [];
  const seasonSet = new Set(episodesList.map((e: any) => e.season).filter(Boolean));
  const networkName = raw.network?.name || raw.webChannel?.name || null;

  const subCategory =
    classification.medium === 'documentary'
      ? 'Documentary Series'
      : classification.medium === 'reality'
        ? 'Reality Series'
        : raw.webChannel
          ? 'Web Series'
          : 'TV Series';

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
    format: classification.format,
    medium: classification.medium,
    region: classification.region,
    classificationSource: classification.classificationSource,
    mediaType: classification.mediaType,
    subCategory,
    industry: classification.industry,
    industries: classification.industries,
    releaseDate: raw.premiered || null,
    releaseYear,
    runtimeMinutes: null,
    episodeDuration:
      typeof raw.averageRuntime === 'number' && raw.averageRuntime > 0
        ? raw.averageRuntime
        : typeof raw.runtime === 'number' && raw.runtime > 0
          ? raw.runtime
          : null,
    seasons: hasEmbeddedEpisodes && seasonSet.size > 0 ? seasonSet.size : null,
    episodes: hasEmbeddedEpisodes ? episodesList.length : null,
    isEpisodeCountVerified: hasEmbeddedEpisodes,
    genres,
    moods: deriveTvMazeMoods(genres),
    originalLanguage,
    spokenLanguages: raw.language ? [raw.language] : [],
    countries,
    posterUrl: raw.image?.original || raw.image?.medium || '',
    backdropUrl: raw.image?.original || raw.image?.medium || '',
    rating,
    // TVmaze does not expose rating vote counts — keep honestly null rather than fabricating 1200
    ratingCount: null,
    ratingSource: 'TVmaze',
    popularity: typeof raw.weight === 'number' ? raw.weight : null,
    status: raw.status || null,
    isUpcoming:
      raw.status === 'In Development' ||
      (raw.premiered ? new Date(raw.premiered) > new Date() : false),
    dubbingAvailable: [],
    keywords: networkName ? [networkName] : [],
    director: null,
    creators: Array.from(new Set(creators)),
    writers: [],
    producers: Array.from(new Set(producers)),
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
