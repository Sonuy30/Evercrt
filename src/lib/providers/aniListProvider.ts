import type {
  AnimeCharacterEntry,
  MediaItem,
  RelatedMediaRef,
  TrailerInfo,
  VoiceActorEntry,
} from '../../types/media.ts';
import {
  classifyTitle,
  getLanguageDisplayName,
  mapAniListFormat,
  normalizeCountryCodes,
} from '../classification.ts';
import { fetchWithRetry, getCached, setCached } from './cache.ts';
import { buildSafeTrailer } from './trailerProvider.ts';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

const ANIME_CARD_FIELDS = `
  id
  idMal
  title {
    romaji
    english
    native
  }
  format
  status
  countryOfOrigin
  description(asHtml: false)
  season
  seasonYear
  startDate { year month day }
  episodes
  duration
  genres
  averageScore
  popularity
  favourites
  coverImage {
    extraLarge
    large
  }
  bannerImage
  studios(isMain: true) {
    nodes { name }
  }
  trailer {
    id
    site
  }
  tags {
    name
    rank
  }
`;

async function queryAniList<T>(
  query: string,
  variables: Record<string, unknown>,
  cacheKey: string
): Promise<T | null> {
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetchWithRetry(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as { data?: T };
    if (!json.data) return null;
    setCached(cacheKey, json.data, 1000 * 60 * 20);
    return json.data;
  } catch (error) {
    console.error('AniList request failed:', error);
    return null;
  }
}

function stripHtmlTags(text: string | null | undefined): string {
  if (!text) return 'Synopsis unavailable.';
  return text.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function deriveAnimeMoods(genres: string[]): string[] {
  const gLower = genres.map((g) => g.toLowerCase());
  const moods = new Set<string>();
  if (gLower.includes('psychological') || gLower.includes('mystery') || gLower.includes('sci-fi')) {
    moods.add('Mind-bending');
    moods.add('Suspenseful');
  }
  if (gLower.includes('drama')) moods.add('Emotional');
  if (gLower.includes('action') || gLower.includes('adventure')) moods.add('Exciting');
  if (gLower.includes('comedy') || gLower.includes('slice of life')) {
    moods.add('Relaxing');
    moods.add('Funny');
  }
  if (gLower.includes('thriller') || gLower.includes('horror')) moods.add('Dark');
  if (gLower.includes('romance')) moods.add('Romantic');
  if (gLower.includes('sports')) moods.add('Inspirational');
  return Array.from(moods);
}

function languageFromOriginCountry(country: string | null): string | null {
  if (!country) return null;
  const upper = country.toUpperCase();
  if (upper === 'JP') return 'ja';
  if (upper === 'CN' || upper === 'TW' || upper === 'HK') return 'zh';
  if (upper === 'KR') return 'ko';
  return null;
}

export function normalizeAniListMedia(raw: any): MediaItem {
  const countries = normalizeCountryCodes(raw.countryOfOrigin ? [raw.countryOfOrigin] : []);
  const originalLanguage = languageFromOriginCountry(countries[0] || null);
  const genres: string[] = Array.isArray(raw.genres) ? raw.genres.filter(Boolean) : [];

  const classification = classifyTitle({
    source: 'anilist',
    rawFormat: raw.format,
    originalLanguage,
    countries,
    genres,
  });

  const isFilm = classification.format === 'film';
  const title = raw.title?.english || raw.title?.romaji || raw.title?.native || 'Untitled Anime';
  const originalTitle = raw.title?.native || raw.title?.romaji || title;
  const startYear = raw.seasonYear || raw.startDate?.year || null;
  const releaseDate =
    raw.startDate?.year && raw.startDate?.month && raw.startDate?.day
      ? `${raw.startDate.year}-${String(raw.startDate.month).padStart(2, '0')}-${String(raw.startDate.day).padStart(2, '0')}`
      : startYear
        ? `${startYear}-01-01`
        : null;

  const trailer = raw.trailer
    ? buildSafeTrailer({
        id: `al-${raw.id}`,
        name: `${title} Trailer`,
        site: raw.trailer.site,
        key: raw.trailer.id,
        official: true,
      })
    : null;

  const trailers: TrailerInfo[] = trailer ? [trailer] : [];

  const studios: string[] = (raw.studios?.nodes || []).map((s: any) => s.name).filter(Boolean);
  const tags: string[] = (raw.tags || [])
    .filter((t: any) => (t.rank || 0) >= 60)
    .slice(0, 8)
    .map((t: any) => t.name)
    .filter(Boolean);

  // Separate, faithful Anime Characters & Voice Actors model (never swap VA name into character name)
  const characters: AnimeCharacterEntry[] = (raw.characters?.edges || [])
    .filter((edge: any) => Boolean(edge?.node))
    .map((edge: any, idx: number) => {
      const charName =
        edge.node?.name?.full || edge.node?.name?.native || 'Unknown Character';
      const seenVa = new Set<string>();
      const voiceActors: VoiceActorEntry[] = [];
      for (let vIdx = 0; vIdx < (edge.voiceActors || []).length; vIdx++) {
        const va = edge.voiceActors[vIdx];
        if (!va?.name?.full) continue;
        const lang = va.languageV2 || va.language || 'Unknown';
        const dedupeKey = `${va.id ?? va.name.full}-${lang}`;
        if (seenVa.has(dedupeKey)) continue;
        seenVa.add(dedupeKey);
        voiceActors.push({
          id: String(va.id ?? `al-va-${raw.id}-${idx}-${vIdx}`),
          name: va.name.full,
          language: lang,
          imageUrl: va.image?.medium || undefined,
        });
      }

      return {
        id: String(edge.node?.id ?? edge.id ?? `al-char-${raw.id}-${idx}`),
        name: charName,
        nativeName: edge.node?.name?.native || undefined,
        role: edge.role || 'SUPPORTING',
        imageUrl: edge.node?.image?.large || edge.node?.image?.medium || undefined,
        voiceActors,
      };
    });

  const creators: string[] = (raw.staff?.edges || [])
    .filter((e: any) => /director|creator|original/i.test(e.role || ''))
    .map((e: any) => e.node?.name?.full)
    .filter(Boolean);

  const writers: string[] = (raw.staff?.edges || [])
    .filter((e: any) => /script|series composition|screenplay|story/i.test(e.role || ''))
    .map((e: any) => e.node?.name?.full)
    .filter(Boolean);

  const relations: RelatedMediaRef[] = [];
  const seenRelKeys = new Set<string>();

  for (const edge of raw.relations?.edges || []) {
    if (edge.node?.type === 'ANIME' && edge.node?.id) {
      const key = `anilist:anime:${edge.node.id}`;
      if (seenRelKeys.has(key)) continue;
      seenRelKeys.add(key);
      const relFormat = mapAniListFormat(edge.node.format);
      relations.push({
        relationType: edge.relationType || 'Related',
        key,
        title: edge.node.title?.english || edge.node.title?.romaji || 'Related Anime',
        mediaType: relFormat === 'film' ? 'anime_movie' : 'anime',
        format: relFormat,
        medium: 'anime',
        posterUrl: edge.node.coverImage?.large || '',
        releaseYear: edge.node.seasonYear || null,
        rating:
          typeof edge.node.averageScore === 'number'
            ? Number((edge.node.averageScore / 10).toFixed(1))
            : null,
        ratingSource: 'AniList',
      });
    }
  }
  for (const rec of raw.recommendations?.nodes || []) {
    const m = rec.mediaRecommendation;
    if (m?.id) {
      const key = `anilist:anime:${m.id}`;
      if (seenRelKeys.has(key)) continue;
      seenRelKeys.add(key);
      const relFormat = mapAniListFormat(m.format);
      relations.push({
        relationType: 'Recommended Anime',
        key,
        title: m.title?.english || m.title?.romaji || 'Recommended',
        mediaType: relFormat === 'film' ? 'anime_movie' : 'anime',
        format: relFormat,
        medium: 'anime',
        posterUrl: m.coverImage?.large || '',
        releaseYear: m.seasonYear || null,
        rating:
          typeof m.averageScore === 'number'
            ? Number((m.averageScore / 10).toFixed(1))
            : null,
        ratingSource: 'AniList',
      });
    }
  }

  const spokenLangName = getLanguageDisplayName(originalLanguage);
  const seasonLabel =
    raw.season && raw.seasonYear
      ? `${raw.season.charAt(0)}${raw.season.slice(1).toLowerCase()} ${raw.seasonYear}`
      : null;

  const duration = typeof raw.duration === 'number' && raw.duration > 0 ? raw.duration : null;

  return {
    key: `anilist:anime:${raw.id}`,
    provider: 'anilist',
    externalIds: {
      anilistId: raw.id,
      malId: raw.idMal || undefined,
    },
    title,
    originalTitle,
    overview: stripHtmlTags(raw.description),
    format: classification.format,
    medium: classification.medium,
    region: classification.region,
    classificationSource: classification.classificationSource,
    mediaType: classification.mediaType,
    subCategory: classification.subCategory,
    industry: classification.industry,
    industries: classification.industries,
    releaseDate,
    releaseYear: startYear,
    runtimeMinutes: isFilm ? duration : null,
    episodeDuration: !isFilm ? duration : null,
    seasons: null,
    episodes: typeof raw.episodes === 'number' ? raw.episodes : null,
    isEpisodeCountVerified: typeof raw.episodes === 'number',
    animeSeason: seasonLabel,
    genres,
    moods: deriveAnimeMoods(genres),
    originalLanguage,
    spokenLanguages: spokenLangName ? [spokenLangName] : [],
    countries,
    posterUrl: raw.coverImage?.extraLarge || raw.coverImage?.large || '',
    backdropUrl: raw.bannerImage || raw.coverImage?.extraLarge || '',
    rating:
      typeof raw.averageScore === 'number' && raw.averageScore > 0
        ? Number((raw.averageScore / 10).toFixed(1))
        : null,
    // AniList favourites/popularity are NOT rating vote counts; keep ratingCount honestly null
    ratingCount: null,
    ratingSource: 'AniList',
    popularity: typeof raw.popularity === 'number' ? raw.popularity : null,
    status: raw.status || null,
    isUpcoming: raw.status === 'NOT_YET_RELEASED',
    dubbingAvailable: [],
    keywords: tags,
    director: creators[0] || null,
    creators: Array.from(new Set(creators)),
    writers: Array.from(new Set(writers)),
    producers: [],
    productionCompanies: studios,
    // Live-action cast remains empty for anime; anime characters live in `characters`
    cast: [],
    characters,
    trailers,
    watchProviders: {},
    relations,
  };
}

export async function fetchAniListHub(): Promise<{
  trending: MediaItem[];
  popular: MediaItem[];
  topRated: MediaItem[];
  airing: MediaItem[];
  upcoming: MediaItem[];
  movies: MediaItem[];
  seasonal: MediaItem[];
  tvShort: MediaItem[];
  ova: MediaItem[];
  ona: MediaItem[];
  special: MediaItem[];
}> {
  const now = new Date();
  const month = now.getMonth() + 1;
  const currentSeason =
    month <= 3 ? 'WINTER' : month <= 6 ? 'SPRING' : month <= 9 ? 'SUMMER' : 'FALL';
  const currentYear = now.getFullYear();

  const coreQuery = `
    query ($season: MediaSeason, $seasonYear: Int) {
      trending: Page(page: 1, perPage: 12) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      popular: Page(page: 1, perPage: 12) {
        media(type: ANIME, format: TV, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      topRated: Page(page: 1, perPage: 12) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      airing: Page(page: 1, perPage: 12) {
        media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      upcoming: Page(page: 1, perPage: 12) {
        media(type: ANIME, status: NOT_YET_RELEASED, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      movies: Page(page: 1, perPage: 12) {
        media(type: ANIME, format: MOVIE, sort: SCORE_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      seasonal: Page(page: 1, perPage: 12) {
        media(type: ANIME, season: $season, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
    }
  `;

  const formatsQuery = `
    query {
      tvShort: Page(page: 1, perPage: 10) {
        media(type: ANIME, format: TV_SHORT, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      ova: Page(page: 1, perPage: 10) {
        media(type: ANIME, format: OVA, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      ona: Page(page: 1, perPage: 10) {
        media(type: ANIME, format: ONA, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
      special: Page(page: 1, perPage: 10) {
        media(type: ANIME, format: SPECIAL, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
      }
    }
  `;

  const [coreData, formatsData] = await Promise.all([
    queryAniList<any>(
      coreQuery,
      { season: currentSeason, seasonYear: currentYear },
      `anilist:hub:core:${currentSeason}:${currentYear}`
    ),
    queryAniList<any>(formatsQuery, {}, `anilist:hub:formats:v1`),
  ]);

  return {
    trending: (coreData?.trending?.media || []).map(normalizeAniListMedia),
    popular: (coreData?.popular?.media || []).map(normalizeAniListMedia),
    topRated: (coreData?.topRated?.media || []).map(normalizeAniListMedia),
    airing: (coreData?.airing?.media || []).map(normalizeAniListMedia),
    upcoming: (coreData?.upcoming?.media || []).map(normalizeAniListMedia),
    movies: (coreData?.movies?.media || []).map(normalizeAniListMedia),
    seasonal: (coreData?.seasonal?.media || []).map(normalizeAniListMedia),
    tvShort: (formatsData?.tvShort?.media || []).map(normalizeAniListMedia),
    ova: (formatsData?.ova?.media || []).map(normalizeAniListMedia),
    ona: (formatsData?.ona?.media || []).map(normalizeAniListMedia),
    special: (formatsData?.special?.media || []).map(normalizeAniListMedia),
  };
}

export async function searchAniList(
  search: string,
  genre?: string,
  format?: string
): Promise<MediaItem[]> {
  const query = `
    query ($search: String, $genre: String, $format: MediaFormat) {
      Page(page: 1, perPage: 18) {
        media(type: ANIME, search: $search, genre: $genre, format: $format, sort: POPULARITY_DESC, isAdult: false) {
          ${ANIME_CARD_FIELDS}
        }
      }
    }
  `;

  const data = await queryAniList<any>(
    query,
    {
      search: search || undefined,
      genre: genre || undefined,
      format: format || undefined,
    },
    `anilist:search:${search}:${genre || ''}:${format || ''}`
  );
  return (data?.Page?.media || []).map(normalizeAniListMedia);
}

export async function fetchAniListDetails(id: number): Promise<MediaItem | null> {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${ANIME_CARD_FIELDS}
        characters(sort: [ROLE, RELEVANCE], perPage: 18) {
          edges {
            id
            role
            node {
              id
              name { full native }
              image { large medium }
            }
            voiceActors(sort: [LANGUAGE, RELEVANCE]) {
              id
              name { full }
              languageV2
              image { medium }
            }
          }
        }
        staff(perPage: 12, sort: RELEVANCE) {
          edges {
            role
            node { name { full } }
          }
        }
        relations {
          edges {
            relationType
            node {
              id
              type
              format
              countryOfOrigin
              seasonYear
              averageScore
              title { romaji english }
              coverImage { large }
            }
          }
        }
        recommendations(perPage: 12, sort: RATING_DESC) {
          nodes {
            mediaRecommendation {
              id
              format
              countryOfOrigin
              seasonYear
              averageScore
              genres
              title { romaji english }
              coverImage { extraLarge large }
              bannerImage
              description(asHtml: false)
              episodes
              duration
              popularity
              status
            }
          }
        }
      }
    }
  `;

  const data = await queryAniList<any>(query, { id }, `anilist:detail:v2:${id}`);
  if (!data?.Media) return null;
  return normalizeAniListMedia(data.Media);
}

export async function fetchAniListRecommendations(id: number): Promise<MediaItem[]> {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        relations {
          edges {
            relationType
            node {
              type
              ${ANIME_CARD_FIELDS}
            }
          }
        }
        recommendations(perPage: 16, sort: RATING_DESC) {
          nodes {
            mediaRecommendation {
              ${ANIME_CARD_FIELDS}
            }
          }
        }
      }
    }
  `;

  const data = await queryAniList<any>(query, { id }, `anilist:recs:${id}`);
  if (!data?.Media) return [];

  const items: MediaItem[] = [];
  const seen = new Set<number>();

  for (const edge of data.Media.relations?.edges || []) {
    if (edge.node?.type === 'ANIME' && edge.node?.id && !seen.has(edge.node.id)) {
      seen.add(edge.node.id);
      items.push(normalizeAniListMedia(edge.node));
    }
  }
  for (const node of data.Media.recommendations?.nodes || []) {
    const rec = node.mediaRecommendation;
    if (rec?.id && !seen.has(rec.id)) {
      seen.add(rec.id);
      items.push(normalizeAniListMedia(rec));
    }
  }
  return items;
}
