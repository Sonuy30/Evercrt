import type { CastMember, MediaItem, RelatedMediaRef, TrailerInfo } from '../../types/media.ts';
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

async function queryAniList<T>(query: string, variables: Record<string, unknown>, cacheKey: string): Promise<T | null> {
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

function normalizeAniListMedia(raw: any): MediaItem {
  const isMovie = raw.format === 'MOVIE';
  const title = raw.title?.english || raw.title?.romaji || raw.title?.native || 'Untitled Anime';
  const originalTitle = raw.title?.native || raw.title?.romaji || title;
  const genres: string[] = raw.genres || [];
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

  const studios: string[] = (raw.studios?.nodes || []).map((s: any) => s.name);
  const tags: string[] = (raw.tags || [])
    .filter((t: any) => (t.rank || 0) >= 60)
    .slice(0, 8)
    .map((t: any) => t.name);

  const cast: CastMember[] = (raw.characters?.edges || []).map((edge: any) => {
    const va = edge.voiceActors?.[0];
    return {
      id: String(edge.node?.id || Math.random()),
      name: va?.name?.full || edge.node?.name?.full || 'Character',
      character: edge.node?.name?.full || 'Character',
      role: edge.role,
      imageUrl: edge.node?.image?.medium || undefined,
      voiceActor: va
        ? {
            name: va.name?.full || 'Voice Actor',
            language: 'Japanese',
            imageUrl: va.image?.medium || undefined,
          }
        : undefined,
    };
  });

  const creators: string[] = (raw.staff?.edges || [])
    .filter((e: any) => /director|creator|original/i.test(e.role || ''))
    .map((e: any) => e.node?.name?.full)
    .filter(Boolean);

  const relations: RelatedMediaRef[] = [];
  for (const edge of raw.relations?.edges || []) {
    if (edge.node?.type === 'ANIME') {
      relations.push({
        relationType: edge.relationType || 'Related',
        key: `anilist:anime:${edge.node.id}`,
        title: edge.node.title?.english || edge.node.title?.romaji || 'Related Anime',
        mediaType: edge.node.format === 'MOVIE' ? 'anime_movie' : 'anime',
        posterUrl: edge.node.coverImage?.large || '',
        releaseYear: edge.node.seasonYear || null,
        rating: edge.node.averageScore ? Number((edge.node.averageScore / 10).toFixed(1)) : null,
        ratingSource: 'AniList',
      });
    }
  }
  for (const rec of raw.recommendations?.nodes || []) {
    const m = rec.mediaRecommendation;
    if (m) {
      relations.push({
        relationType: 'Recommended Anime',
        key: `anilist:anime:${m.id}`,
        title: m.title?.english || m.title?.romaji || 'Recommended',
        mediaType: m.format === 'MOVIE' ? 'anime_movie' : 'anime',
        posterUrl: m.coverImage?.large || '',
        releaseYear: m.seasonYear || null,
        rating: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : null,
        ratingSource: 'AniList',
      });
    }
  }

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
    mediaType: isMovie ? 'anime_movie' : 'anime',
    subCategory: isMovie ? 'Anime Film' : 'Anime Series',
    industry: 'Japanese Anime',
    industries: ['Japanese Anime', 'Japanese', 'Animation'],
    releaseDate,
    releaseYear: startYear,
    runtimeMinutes: isMovie ? raw.duration || null : null,
    episodeDuration: !isMovie ? raw.duration || 24 : null,
    seasons: null,
    episodes: raw.episodes || null,
    genres,
    moods: deriveAnimeMoods(genres),
    originalLanguage: 'ja',
    spokenLanguages: ['Japanese'],
    countries: ['JP'],
    posterUrl: raw.coverImage?.extraLarge || raw.coverImage?.large || '',
    backdropUrl: raw.bannerImage || raw.coverImage?.extraLarge || '',
    rating: typeof raw.averageScore === 'number' ? Number((raw.averageScore / 10).toFixed(1)) : null,
    ratingCount: raw.favourites || raw.popularity || 0,
    ratingSource: 'AniList',
    popularity: raw.popularity || 0,
    status: raw.status || null,
    isUpcoming: raw.status === 'NOT_YET_RELEASED',
    dubbingAvailable: [],
    keywords: tags,
    director: creators[0] || null,
    creators: Array.from(new Set(creators)),
    writers: [],
    productionCompanies: studios,
    cast,
    trailers,
    watchProviders: {},
    relations,
  };
}

export async function fetchAniListHub(): Promise<{
  popular: MediaItem[];
  topRated: MediaItem[];
  airing: MediaItem[];
  upcoming: MediaItem[];
  movies: MediaItem[];
  seasonal: MediaItem[];
}> {
  const now = new Date();
  const month = now.getMonth() + 1;
  const currentSeason =
    month <= 3 ? 'WINTER' : month <= 6 ? 'SPRING' : month <= 9 ? 'SUMMER' : 'FALL';
  const currentYear = now.getFullYear();

  const query = `
    query ($season: MediaSeason, $seasonYear: Int) {
      popular: Page(page: 1, perPage: 12) {
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ${ANIME_CARD_FIELDS} }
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

  const data = await queryAniList<any>(
    query,
    { season: currentSeason, seasonYear: currentYear },
    `anilist:hub:${currentSeason}:${currentYear}`
  );

  if (!data) {
    return { popular: [], topRated: [], airing: [], upcoming: [], movies: [], seasonal: [] };
  }

  return {
    popular: (data.popular?.media || []).map(normalizeAniListMedia),
    topRated: (data.topRated?.media || []).map(normalizeAniListMedia),
    airing: (data.airing?.media || []).map(normalizeAniListMedia),
    upcoming: (data.upcoming?.media || []).map(normalizeAniListMedia),
    movies: (data.movies?.media || []).map(normalizeAniListMedia),
    seasonal: (data.seasonal?.media || []).map(normalizeAniListMedia),
  };
}

export async function searchAniList(search: string, genre?: string): Promise<MediaItem[]> {
  const query = `
    query ($search: String, $genre: String) {
      Page(page: 1, perPage: 18) {
        media(type: ANIME, search: $search, genre: $genre, sort: POPULARITY_DESC, isAdult: false) {
          ${ANIME_CARD_FIELDS}
        }
      }
    }
  `;

  const data = await queryAniList<any>(
    query,
    { search: search || undefined, genre: genre || undefined },
    `anilist:search:${search}:${genre || ''}`
  );
  return (data?.Page?.media || []).map(normalizeAniListMedia);
}

export async function fetchAniListDetails(id: number): Promise<MediaItem | null> {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${ANIME_CARD_FIELDS}
        characters(sort: [ROLE, RELEVANCE], perPage: 16) {
          edges {
            role
            node {
              id
              name { full }
              image { medium }
            }
            voiceActors(language: JAPANESE, sort: RELEVANCE) {
              id
              name { full }
              image { medium }
            }
          }
        }
        staff(perPage: 10, sort: RELEVANCE) {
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
              seasonYear
              averageScore
              title { romaji english }
              coverImage { large }
            }
          }
        }
        recommendations(perPage: 10, sort: RATING_DESC) {
          nodes {
            mediaRecommendation {
              id
              format
              seasonYear
              averageScore
              title { romaji english }
              coverImage { large }
            }
          }
        }
      }
    }
  `;

  const data = await queryAniList<any>(query, { id }, `anilist:detail:${id}`);
  if (!data?.Media) return null;
  return normalizeAniListMedia(data.Media);
}
