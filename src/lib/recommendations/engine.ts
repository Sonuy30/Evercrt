import type {
  DiscoverFilters,
  MediaItem,
  MediaRegion,
  RecommendationResponse,
  RecommendationWizardInput,
  RecommendedMediaItem,
  SimilarityGroupResult,
  TasteSnapshot,
} from '../../types/media.ts';
import {
  getSouthIndianLanguageFromLegacyIndustry,
  mapIndustryFilterToRegion,
  normalizeLanguageCode,
} from '../classification.ts';

/**
 * Bayesian weighted score to prevent low-vote titles from outranking established acclaimed titles.
 * Formula: WR = (v / (v + m)) * R + (m / (v + m)) * C
 * When voteCount is null (source does not expose vote counts, e.g. AniList/TVmaze),
 * apply a conservative neutral prior weight rather than treating it as zero votes.
 */
export function computeBayesianRating(
  rating: number | null,
  voteCount: number | null,
  m = 300,
  c = 6.8
): number {
  if (rating === null || rating <= 0) return c - 1.2;
  const v = voteCount === null ? 180 : Math.max(0, voteCount);
  return (v / (v + m)) * rating + (m / (v + m)) * c;
}

function normalizeTitleKey(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Extracts a normalized franchise/series root for diversity capping
 * (e.g. "Dune: Part Two" -> "dune", "Attack on Titan Season 3" -> "attack on titan").
 */
export function extractFranchiseRoot(title: string): string {
  return title
    .toLowerCase()
    .replace(/\b(season|part|vol\.?|volume|chapter|episode|cour|ova|movie|the final season)\b.*$/i, '')
    .replace(/[:\-–—].*$/, '')
    .replace(/\s+\d+\s*$/, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function mergeMediaRecords(primary: MediaItem, incoming: MediaItem): MediaItem {
  // Prefer AniList as authoritative source for anime classification & characters
  const preferIncomingClassification =
    incoming.classificationSource === 'anilist' && primary.classificationSource !== 'anilist';

  const base = preferIncomingClassification ? incoming : primary;
  const other = preferIncomingClassification ? primary : incoming;

  const mergedWatchProviders = {
    ...other.watchProviders,
    ...base.watchProviders,
  };

  const mergedRelations =
    base.relations.length >= other.relations.length ? base.relations : other.relations;

  return {
    ...base,
    externalIds: {
      ...other.externalIds,
      ...base.externalIds,
    },
    overview:
      base.overview && base.overview !== 'Synopsis unavailable.' ? base.overview : other.overview,
    posterUrl: base.posterUrl || other.posterUrl,
    backdropUrl: base.backdropUrl || other.backdropUrl,
    runtimeMinutes: base.runtimeMinutes ?? other.runtimeMinutes,
    episodeDuration: base.episodeDuration ?? other.episodeDuration,
    seasons: base.seasons ?? other.seasons,
    episodes: base.episodes ?? other.episodes,
    isEpisodeCountVerified: base.isEpisodeCountVerified || other.isEpisodeCountVerified,
    genres: base.genres.length >= other.genres.length ? base.genres : other.genres,
    moods: Array.from(new Set([...base.moods, ...other.moods])),
    keywords: Array.from(new Set([...base.keywords, ...other.keywords])),
    dubbingAvailable: Array.from(new Set([...base.dubbingAvailable, ...other.dubbingAvailable])),
    director: base.director || other.director,
    creators: Array.from(new Set([...base.creators, ...other.creators])),
    writers: Array.from(new Set([...base.writers, ...other.writers])),
    producers: Array.from(new Set([...(base.producers || []), ...(other.producers || [])])),
    productionCompanies: Array.from(
      new Set([...base.productionCompanies, ...other.productionCompanies])
    ),
    cast: base.cast.length > 0 ? base.cast : other.cast,
    characters:
      (base.characters && base.characters.length > 0 ? base.characters : other.characters) ||
      undefined,
    trailers: base.trailers.length > 0 ? base.trailers : other.trailers,
    watchProviders: mergedWatchProviders,
    relations: mergedRelations,
    rating: base.rating ?? other.rating,
    ratingCount: base.ratingCount ?? other.ratingCount,
    popularity: base.popularity ?? other.popularity,
  };
}

export function deduplicateMedia(items: MediaItem[]): MediaItem[] {
  const byKey = new Map<string, number>();
  const byExternal = new Map<string, number>();
  const byTitleYear = new Map<string, number>();
  const result: MediaItem[] = [];

  for (const item of items) {
    const extTokens: string[] = [];
    if (item.externalIds.anilistId) extTokens.push(`al:${item.externalIds.anilistId}`);
    if (item.externalIds.tmdbId) extTokens.push(`tmdb:${item.format}:${item.externalIds.tmdbId}`);
    if (item.externalIds.imdbId) extTokens.push(`imdb:${item.externalIds.imdbId}`);

    const mediumBucket = item.medium === 'anime' ? 'anime' : item.format;
    const titleToken = `${normalizeTitleKey(item.title)}:${item.releaseYear ?? 'na'}:${mediumBucket}`;

    let existingIdx = byKey.get(item.key);
    if (existingIdx === undefined) {
      for (const tok of extTokens) {
        if (byExternal.has(tok)) {
          existingIdx = byExternal.get(tok);
          break;
        }
      }
    }
    if (existingIdx === undefined && byTitleYear.has(titleToken)) {
      existingIdx = byTitleYear.get(titleToken);
    }

    if (existingIdx !== undefined) {
      result[existingIdx] = mergeMediaRecords(result[existingIdx], item);
      byKey.set(item.key, existingIdx);
      for (const tok of extTokens) byExternal.set(tok, existingIdx);
      byTitleYear.set(titleToken, existingIdx);
    } else {
      const idx = result.length;
      result.push(item);
      byKey.set(item.key, idx);
      for (const tok of extTokens) byExternal.set(tok, idx);
      byTitleYear.set(titleToken, idx);
    }
  }
  return result;
}

function matchesContentGate(
  item: MediaItem,
  contentType?: 'all' | 'any' | 'movie' | 'tv' | 'anime' | 'documentary',
  format?: DiscoverFilters['format'] | 'any',
  medium?: DiscoverFilters['medium'] | 'any'
): boolean {
  if (format && format !== 'all' && format !== 'any') {
    if (item.format !== format) return false;
  }
  if (medium && medium !== 'all' && medium !== 'any') {
    if (item.medium !== medium) return false;
  }
  if (contentType && contentType !== 'all' && contentType !== 'any') {
    if (contentType === 'movie') {
      if (item.format !== 'film' || item.medium === 'anime') return false;
    } else if (contentType === 'tv') {
      if ((item.format !== 'series' && item.format !== 'tv_short') || item.medium === 'anime') {
        return false;
      }
    } else if (contentType === 'anime') {
      if (item.medium !== 'anime') return false;
    } else if (contentType === 'documentary') {
      if (item.medium !== 'documentary') return false;
    }
  }
  return true;
}

function matchesRegionOrIndustryList(
  item: MediaItem,
  regions?: MediaRegion[],
  industries?: string[]
): boolean {
  const cleanRegions = (regions || []).filter(Boolean);
  const cleanIndustries = (industries || [])
    .map((i) => i.trim())
    .filter((i) => i && !['no preference', 'all', 'any'].includes(i.toLowerCase()));

  if (cleanRegions.length === 0 && cleanIndustries.length === 0) return true;

  if (cleanRegions.length > 0 && cleanRegions.includes(item.region)) {
    return true;
  }

  for (const raw of cleanIndustries) {
    const lower = raw.toLowerCase();
    if (lower === 'japanese anime' || lower === 'anime') {
      if (item.medium === 'anime') return true;
      continue;
    }
    if (lower === 'japanese') {
      if (item.region === 'JP' && item.medium !== 'anime') return true;
      continue;
    }
    const southLang = getSouthIndianLanguageFromLegacyIndustry(raw);
    if (southLang) {
      if (item.region === 'IN_SOUTH' && item.originalLanguage === southLang) return true;
      continue;
    }
    const mappedRegion = mapIndustryFilterToRegion(raw);
    if (mappedRegion && item.region === mappedRegion) return true;
    if (
      item.industry.toLowerCase() === lower ||
      item.industries.some((ind) => ind.toLowerCase() === lower)
    ) {
      return true;
    }
  }

  return false;
}

function matchesReleasePeriod(
  item: MediaItem,
  releasePeriod?: RecommendationWizardInput['releasePeriod']
): boolean {
  if (!releasePeriod || releasePeriod === 'any') return true;
  if (releasePeriod === 'upcoming') return Boolean(item.isUpcoming);
  // Missing release year MUST NOT silently pass a specific era constraint
  if (item.releaseYear === null) return false;
  if (releasePeriod === 'recent') return item.releaseYear >= 2021;
  if (releasePeriod === '2010s') return item.releaseYear >= 2010 && item.releaseYear <= 2019;
  if (releasePeriod === '2000s') return item.releaseYear >= 2000 && item.releaseYear <= 2009;
  if (releasePeriod === 'classic') return item.releaseYear < 2000;
  return true;
}

export function filterMediaCatalog(items: MediaItem[], filters: DiscoverFilters): MediaItem[] {
  const queryLower = (filters.query || '').trim().toLowerCase();
  const wantedLang =
    filters.language && filters.language !== 'all' && filters.language !== 'any'
      ? normalizeLanguageCode(filters.language)
      : null;

  const filtered = items.filter((item) => {
    if (queryLower) {
      const hay = [
        item.title,
        item.originalTitle,
        item.director || '',
        ...item.creators,
        ...item.genres,
        ...item.industries,
        item.region,
        item.subCategory,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(queryLower)) return false;
    }

    if (!matchesContentGate(item, filters.mediaType, filters.format, filters.medium)) {
      return false;
    }

    if (!matchesRegionOrIndustryList(item, filters.regions, filters.industries)) {
      return false;
    }

    if (filters.genres && filters.genres.length > 0) {
      const itemGenres = item.genres.map((g) => g.toLowerCase());
      const wantedGenres = filters.genres.map((g) => g.toLowerCase());
      const hasAny = wantedGenres.some((wg) =>
        itemGenres.some((ig) => ig.includes(wg) || wg.includes(ig))
      );
      if (!hasAny) return false;
    }

    if (wantedLang) {
      if (!item.originalLanguage || item.originalLanguage.toLowerCase() !== wantedLang) {
        return false;
      }
    }

    if (filters.country && filters.country !== 'all') {
      const cUpper = filters.country.toUpperCase();
      if (!item.countries.map((c) => c.toUpperCase()).includes(cUpper)) return false;
    }

    if (typeof filters.yearFrom === 'number' && filters.yearFrom > 0) {
      if (item.releaseYear === null || item.releaseYear < filters.yearFrom) return false;
    }
    if (typeof filters.yearTo === 'number' && filters.yearTo > 0) {
      if (item.releaseYear === null || item.releaseYear > filters.yearTo) return false;
    }

    if (typeof filters.minRating === 'number' && filters.minRating > 0) {
      if (item.rating === null || item.rating < filters.minRating) return false;
    }

    if (typeof filters.maxRuntime === 'number' && filters.maxRuntime > 0) {
      const duration = item.runtimeMinutes ?? item.episodeDuration;
      if (duration === null || duration > filters.maxRuntime) return false;
    }

    if (filters.dubbing && filters.dubbing !== 'all') {
      const hasDub = item.dubbingAvailable.some(
        (d) => d.toLowerCase() === filters.dubbing!.toLowerCase()
      );
      if (!hasDub) return false;
    }

    if (filters.provider && filters.provider !== 'all') {
      const wantedProv = filters.provider.toLowerCase();
      const allRegionProvs = Object.values(item.watchProviders).flatMap((r) =>
        r.providers.map((p) => p.name.toLowerCase())
      );
      if (!allRegionProvs.some((name) => name.includes(wantedProv))) return false;
    }

    return true;
  });

  const normalizePopularity = (item: MediaItem): number => {
    const raw = item.popularity ?? 0;
    let normPop = 0;
    if (item.provider === 'anilist') {
      normPop = raw > 0 ? Math.min(100, (Math.log10(Math.max(10, raw)) / Math.log10(600000)) * 96) : 0;
    } else if (item.provider === 'tmdb') {
      normPop = raw > 0 ? Math.min(100, (Math.log10(Math.max(1, raw) + 1) / Math.log10(450)) * 100) : 0;
    } else {
      normPop = Math.min(100, raw);
    }
    const ratingBoost = computeBayesianRating(item.rating, item.ratingCount) * 4;
    return normPop * 0.72 + ratingBoost;
  };

  const sorted = [...filtered].sort((a, b) => {
    if (filters.sortBy === 'rating') {
      return (
        computeBayesianRating(b.rating, b.ratingCount) -
        computeBayesianRating(a.rating, a.ratingCount)
      );
    }
    if (filters.sortBy === 'recent') {
      return (b.releaseYear || 0) - (a.releaseYear || 0);
    }
    return normalizePopularity(b) - normalizePopularity(a);
  });

  return sorted;
}

interface TasteProfile {
  genreWeights: Record<string, number>;
  regionWeights: Record<string, number>;
  mediumWeights: Record<string, number>;
  creatorWeights: Record<string, number>;
  languageWeights: Record<string, number>;
  moodWeights: Record<string, number>;
  dislikedKeys: Set<string>;
  signalCount: number;
}

function buildTasteProfile(input: RecommendationWizardInput): TasteProfile {
  const genreWeights: Record<string, number> = {};
  const regionWeights: Record<string, number> = {};
  const mediumWeights: Record<string, number> = {};
  const creatorWeights: Record<string, number> = {};
  const languageWeights: Record<string, number> = {};
  const moodWeights: Record<string, number> = {};
  const dislikedKeys = new Set<string>();
  let signalCount = 0;

  const addSnapshotWeight = (snap: TasteSnapshot, weight: number) => {
    if (weight === 0) return;
    for (const g of snap.genres || []) {
      const k = g.toLowerCase();
      genreWeights[k] = (genreWeights[k] || 0) + weight;
    }
    if (snap.region && snap.region !== 'UNKNOWN') {
      regionWeights[snap.region] = (regionWeights[snap.region] || 0) + weight;
    } else if (snap.industry) {
      const mapped = mapIndustryFilterToRegion(snap.industry);
      if (mapped) regionWeights[mapped] = (regionWeights[mapped] || 0) + weight;
    }
    if (snap.medium && snap.medium !== 'unknown') {
      mediumWeights[snap.medium] = (mediumWeights[snap.medium] || 0) + weight;
    }
    if (snap.originalLanguage) {
      const lc = normalizeLanguageCode(snap.originalLanguage);
      if (lc) languageWeights[lc] = (languageWeights[lc] || 0) + weight * 0.7;
    }
    for (const m of snap.moods || []) {
      const mk = m.toLowerCase();
      moodWeights[mk] = (moodWeights[mk] || 0) + weight * 0.7;
    }
    const creators = [snap.director, ...(snap.creators || [])].filter((v): v is string => Boolean(v));
    for (const c of creators) {
      const ck = c.toLowerCase();
      creatorWeights[ck] = (creatorWeights[ck] || 0) + weight * 1.4;
    }
  };

  for (const r of input.userRatedItems || []) {
    signalCount += 1;
    const delta = r.score >= 7 ? (r.score - 6) * 1.5 : r.score <= 4 ? -(5 - r.score) * 1.8 : 0;
    if (r.score <= 3) dislikedKeys.add(r.mediaKey);
    addSnapshotWeight(
      {
        mediaKey: r.mediaKey,
        genres: r.genres,
        industry: r.industry,
        region: r.region,
        medium: r.medium,
        format: r.format,
        originalLanguage: r.originalLanguage,
        creators: r.creators,
        director: r.director,
        moods: r.moods,
      },
      delta
    );
  }

  for (const fav of input.favouriteSnapshots || []) {
    signalCount += 1;
    addSnapshotWeight(fav, 3.2);
  }

  for (const w of input.watchedSnapshots || []) {
    signalCount += 1;
    addSnapshotWeight(w, 1.1);
  }

  for (const wl of input.watchlistSnapshots || []) {
    signalCount += 0.5;
    addSnapshotWeight(wl, 0.8);
  }

  for (const fb of input.feedback || []) {
    signalCount += 1;
    if (fb.sentiment === 'less') {
      dislikedKeys.add(fb.mediaKey);
      if (fb.snapshot) addSnapshotWeight(fb.snapshot, -4.5);
    } else if (fb.sentiment === 'more') {
      if (fb.snapshot) addSnapshotWeight(fb.snapshot, 4.2);
    }
  }

  return {
    genreWeights,
    regionWeights,
    mediumWeights,
    creatorWeights,
    languageWeights,
    moodWeights,
    dislikedKeys,
    signalCount: Math.round(signalCount),
  };
}

function applyDiversityRerank(
  ranked: Array<{ rec: RecommendedMediaItem; sortScore: number }>,
  multiRegionSelected: boolean,
  limit = 24
): RecommendedMediaItem[] {
  const franchiseCounts = new Map<string, number>();
  const filteredByFranchise: Array<{ rec: RecommendedMediaItem; sortScore: number }> = [];

  for (const entry of ranked) {
    const root = extractFranchiseRoot(entry.rec.item.title) || entry.rec.item.key;
    const count = franchiseCounts.get(root) || 0;
    if (count >= 2) continue;
    franchiseCounts.set(root, count + 1);
    filteredByFranchise.push(entry);
  }

  if (!multiRegionSelected) {
    return filteredByFranchise.slice(0, limit).map((e) => e.rec);
  }

  // Round-robin balance across matched regions while preserving intra-region score order
  const buckets = new Map<string, Array<{ rec: RecommendedMediaItem; sortScore: number }>>();
  for (const entry of filteredByFranchise) {
    const bucketKey =
      entry.rec.item.medium === 'anime' ? 'ANIME' : entry.rec.item.region || 'OTHER';
    const arr = buckets.get(bucketKey) || [];
    arr.push(entry);
    buckets.set(bucketKey, arr);
  }

  const bucketList = Array.from(buckets.values());
  const balanced: RecommendedMediaItem[] = [];
  let idx = 0;
  while (balanced.length < limit) {
    let addedAny = false;
    for (const bucket of bucketList) {
      if (bucket[idx]) {
        balanced.push(bucket[idx].rec);
        addedAny = true;
        if (balanced.length >= limit) break;
      }
    }
    if (!addedAny) break;
    idx++;
  }

  return balanced;
}

export function generateRecommendationResponse(
  pool: MediaItem[],
  input: RecommendationWizardInput
): RecommendationResponse {
  const watchedSet = new Set(input.excludeWatched ? input.watchedKeys || [] : []);
  const deduped = deduplicateMedia(pool);
  const taste = buildTasteProfile(input);

  const wantedIndustries = (input.industries || [])
    .map((i) => i.trim())
    .filter((i) => i && !['no preference', 'all', 'any'].includes(i.toLowerCase()));
  const wantedRegions = (input.regions || []).filter(Boolean);
  const wantedGenres = (input.genres || []).map((g) => g.trim()).filter(Boolean);
  const wantedMoods = (input.moods || []).map((m) => m.trim()).filter(Boolean);
  const wantedLang =
    input.language && input.language !== 'any' && input.language !== 'all'
      ? normalizeLanguageCode(input.language)
      : null;
  const wantedStreaming =
    input.preferredStreamingService &&
    input.preferredStreamingService !== 'any' &&
    input.preferredStreamingService !== 'all'
      ? input.preferredStreamingService.trim().toLowerCase()
      : null;
  const wantedDub =
    input.dubbingPreference && input.dubbingPreference !== 'any' && input.dubbingPreference !== 'all'
      ? input.dubbingPreference.trim().toLowerCase()
      : null;

  const appliedHardFilters: string[] = [];
  if (input.contentType && input.contentType !== 'any') appliedHardFilters.push(`Format: ${input.contentType}`);
  if (wantedIndustries.length > 0 || wantedRegions.length > 0) {
    appliedHardFilters.push(`Region: ${[...wantedIndustries, ...wantedRegions].join(', ')}`);
  }
  if (typeof input.minRating === 'number' && input.minRating > 0) {
    appliedHardFilters.push(`Min Rating: ${input.minRating}+`);
  }
  if (typeof input.maxDuration === 'number' && input.maxDuration > 0) {
    appliedHardFilters.push(`Max Runtime: ${input.maxDuration}m`);
  }
  if (input.releasePeriod && input.releasePeriod !== 'any') {
    appliedHardFilters.push(`Era: ${input.releasePeriod}`);
  }
  if (wantedLang) appliedHardFilters.push(`Language: ${wantedLang.toUpperCase()}`);
  if (wantedStreaming) appliedHardFilters.push(`Service: ${input.preferredStreamingService}`);
  if (input.excludeWatched && watchedSet.size > 0) appliedHardFilters.push('Exclude Watched');

  const appliedSoftPreferences: string[] = [];
  if (wantedGenres.length > 0) appliedSoftPreferences.push(`Genres: ${wantedGenres.join(', ')}`);
  if (wantedMoods.length > 0) appliedSoftPreferences.push(`Moods: ${wantedMoods.join(', ')}`);
  if (wantedDub) appliedSoftPreferences.push(`Dubbing: ${input.dubbingPreference}`);
  if (taste.signalCount > 0) {
    appliedSoftPreferences.push(`Taste History (${taste.signalCount} signals)`);
  }

  const hasSoftOrTasteSignals =
    wantedGenres.length > 0 ||
    wantedMoods.length > 0 ||
    Boolean(wantedDub) ||
    taste.signalCount > 0 ||
    wantedIndustries.length > 0 ||
    wantedRegions.length > 0;

  const isPersonalized = hasSoftOrTasteSignals;
  const coldStart = !isPersonalized;
  const tasteConfidence = Math.min(1, taste.signalCount / 5);

  const scored: Array<{ rec: RecommendedMediaItem; sortScore: number }> = [];

  for (const item of deduped) {
    // HARD CONSTRAINTS (strict — never silently allow missing metadata to bypass active limits)
    if (watchedSet.has(item.key)) continue;
    if (taste.dislikedKeys.has(item.key)) continue;

    if (!matchesContentGate(item, input.contentType, input.format, input.medium)) continue;
    if (!matchesRegionOrIndustryList(item, wantedRegions, wantedIndustries)) continue;

    if (typeof input.minRating === 'number' && input.minRating > 0) {
      if (item.rating === null || item.rating < input.minRating) continue;
    }

    if (typeof input.maxDuration === 'number' && input.maxDuration > 0) {
      const dur = item.runtimeMinutes ?? item.episodeDuration;
      if (dur === null || dur > input.maxDuration) continue;
    }

    if (!matchesReleasePeriod(item, input.releasePeriod)) continue;

    if (typeof input.yearFrom === 'number' && input.yearFrom > 0) {
      if (item.releaseYear === null || item.releaseYear < input.yearFrom) continue;
    }
    if (typeof input.yearTo === 'number' && input.yearTo > 0) {
      if (item.releaseYear === null || item.releaseYear > input.yearTo) continue;
    }

    if (wantedLang) {
      if (!item.originalLanguage || item.originalLanguage.toLowerCase() !== wantedLang) continue;
    }

    if (wantedStreaming) {
      const regionKey = input.region || 'IN';
      const regionProvs = item.watchProviders[regionKey]?.providers || [];
      const fallbackProvs =
        regionProvs.length > 0
          ? regionProvs
          : Object.values(item.watchProviders).flatMap((r) => r.providers);
      if (!fallbackProvs.some((p) => p.name.toLowerCase().includes(wantedStreaming))) {
        continue;
      }
    }

    // SOFT RANKING PREFERENCES (normalized true 0-100 matchScore)
    let earnedWeight = 0;
    let maxWeight = 0;
    const reasons: string[] = [];

    // 1. Region/Industry alignment
    if (wantedIndustries.length > 0 || wantedRegions.length > 0) {
      maxWeight += 22;
      earnedWeight += 22;
      reasons.push(`${item.industry} ${item.subCategory.toLowerCase()}`);
    }

    // 2. Genre overlap
    if (wantedGenres.length > 0) {
      maxWeight += 36;
      const wgLower = wantedGenres.map((g) => g.toLowerCase());
      const matchedGenres = item.genres.filter((g) =>
        wgLower.some((wg) => g.toLowerCase().includes(wg) || wg.includes(g.toLowerCase()))
      );
      if (matchedGenres.length > 0) {
        const denom = Math.min(wgLower.length, 2);
        const ratio = Math.min(1, matchedGenres.length / denom);
        earnedWeight += 36 * ratio;
        reasons.push(`matches ${matchedGenres.slice(0, 2).join(' & ')}`);
      }
    }

    // 3. Mood alignment
    if (wantedMoods.length > 0) {
      maxWeight += 20;
      const wmLower = wantedMoods.map((m) => m.toLowerCase());
      const matchedMoods = item.moods.filter((m) => wmLower.includes(m.toLowerCase()));
      if (matchedMoods.length > 0) {
        const denom = Math.min(wmLower.length, 2);
        const ratio = Math.min(1, matchedMoods.length / denom);
        earnedWeight += 20 * ratio;
        reasons.push(`${matchedMoods[0].toLowerCase()} tone`);
      }
    }

    // 4. Dubbing preference
    if (wantedDub) {
      maxWeight += 10;
      if (item.dubbingAvailable.some((d) => d.toLowerCase() === wantedDub)) {
        earnedWeight += 10;
        reasons.push(`dubbed in ${input.dubbingPreference}`);
      }
    }

    // 5. Confidence-weighted personal taste history & feedback
    let rawTasteAffinity = 0;
    if (taste.signalCount > 0) {
      for (const g of item.genres) {
        rawTasteAffinity += taste.genreWeights[g.toLowerCase()] || 0;
      }
      if (item.region !== 'UNKNOWN') {
        rawTasteAffinity += (taste.regionWeights[item.region] || 0) * 0.9;
      }
      if (item.medium !== 'unknown') {
        rawTasteAffinity += (taste.mediumWeights[item.medium] || 0) * 0.7;
      }
      if (item.originalLanguage) {
        rawTasteAffinity += taste.languageWeights[item.originalLanguage] || 0;
      }
      for (const m of item.moods) {
        rawTasteAffinity += (taste.moodWeights[m.toLowerCase()] || 0) * 0.5;
      }
      const itemCreators = [item.director, ...item.creators].filter((v): v is string => Boolean(v));
      for (const c of itemCreators) {
        rawTasteAffinity += taste.creatorWeights[c.toLowerCase()] || 0;
      }

      const tasteBudget = 32 * tasteConfidence;
      maxWeight += tasteBudget;
      // Map rawTasteAffinity smoothly into [0, 1] centered at 0.5 for neutral
      const normalizedAffinity = (Math.tanh(rawTasteAffinity / 8) + 1) / 2;
      earnedWeight += tasteBudget * normalizedAffinity;

      if (rawTasteAffinity >= 2.5) {
        reasons.push('aligned with your taste history');
      }
    }

    const bayesian = computeBayesianRating(item.rating, item.ratingCount);
    const matchScore: number | null =
      !coldStart && maxWeight > 0
        ? Math.round(Math.max(0, Math.min(100, (earnedWeight / maxWeight) * 100)))
        : null;

    if (item.rating !== null && item.rating >= 7.8) {
      reasons.push(`${item.rating.toFixed(1)} ${item.ratingSource} rating`);
    }

    const explanation =
      reasons.length > 0
        ? coldStart
          ? `Acclaimed ${item.industry} ${item.subCategory.toLowerCase()} with ${reasons.slice(0, 2).join(' and ')}.`
          : `Recommended because it brings ${reasons.slice(0, 3).join(', ')}.`
        : coldStart
          ? `Popular & acclaimed ${item.industry} ${item.subCategory.toLowerCase()}.`
          : `Matches your selected ${item.industry} ${item.subCategory.toLowerCase()} criteria.`;

    // Ranking sort score uses personal matchScore as primary driver + Bayesian quality tiebreaker
    // (Bayesian rating NEVER inflates the user-facing matchScore percentage!)
    const sortScore =
      matchScore !== null
        ? matchScore * 10 + bayesian * 3 + rawTasteAffinity * 2
        : bayesian * 12 + Math.log10(Math.max(10, item.popularity ?? 10)) * 5;

    scored.push({
      rec: {
        item,
        matchScore,
        reasons: [explanation],
      },
      sortScore,
    });
  }

  scored.sort((a, b) => b.sortScore - a.sortScore);

  const multiRegionSelected = wantedIndustries.length + wantedRegions.length >= 2;
  const results = applyDiversityRerank(scored, multiRegionSelected, 24);

  return {
    results,
    isPersonalized,
    coldStart,
    tasteSignalCount: taste.signalCount,
    appliedHardFilters,
    appliedSoftPreferences,
  };
}

export function generatePersonalizedRecommendations(
  pool: MediaItem[],
  input: RecommendationWizardInput
): RecommendedMediaItem[] {
  return generateRecommendationResponse(pool, input).results;
}

export function computeSimilarTitles(
  anchor: MediaItem,
  candidates: MediaItem[]
): SimilarityGroupResult {
  const pool = deduplicateMedia(candidates).filter((c) => c.key !== anchor.key);
  const relationMap = new Map(anchor.relations.map((r) => [r.key, r.relationType]));
  const anchorGenres = new Set(anchor.genres.map((g) => g.toLowerCase()));
  const anchorMoods = new Set(anchor.moods.map((m) => m.toLowerCase()));
  const anchorKeywords = new Set(anchor.keywords.map((k) => k.toLowerCase()));
  const anchorCreators = new Set(
    [anchor.director, ...anchor.creators]
      .filter((v): v is string => Boolean(v))
      .map((s) => s.toLowerCase())
  );

  const anchorIsAnime = anchor.medium === 'anime';

  const scoredAll: Array<{
    rec: RecommendedMediaItem;
    sortScore: number;
    sharedGenres: string[];
    sharedCreators: string[];
    sharedKeywords: string[];
    relationType?: string;
  }> = [];

  for (const cand of pool) {
    const relationType = relationMap.get(cand.key);
    const isFranchiseRelation = Boolean(
      relationType && !/^(recommended|similar)$/i.test(relationType.trim())
    );
    const isProviderRecommendation = Boolean(
      relationType && /^(recommended|similar)$/i.test(relationType.trim())
    );
    const candIsAnime = cand.medium === 'anime';

    const sharedGenres = cand.genres.filter((g) => anchorGenres.has(g.toLowerCase()));
    const sharedMoods = cand.moods.filter((m) => anchorMoods.has(m.toLowerCase()));
    const sharedKeywords = cand.keywords.filter((k) => anchorKeywords.has(k.toLowerCase()));
    const candCreators = [cand.director, ...cand.creators].filter((v): v is string => Boolean(v));
    const sharedCreators = candCreators.filter((c) => anchorCreators.has(c.toLowerCase()));

    // Strict cross-medium guard: do NOT inject unrelated anime into live-action similarity
    // unless there is an explicit franchise/adaptation relation or a shared creator/director.
    if (!anchorIsAnime && candIsAnime) {
      const hasStrongCrossMediumLink = isFranchiseRelation || sharedCreators.length > 0;
      if (!hasStrongCrossMediumLink) continue;
    }

    // Conversely, when anchor IS anime, suppress unrelated live-action unless explicit relation or shared creator
    if (anchorIsAnime && !candIsAnime) {
      const hasStrongCrossMediumLink = isFranchiseRelation || sharedCreators.length > 0;
      if (!hasStrongCrossMediumLink) continue;
    }

    // Normalized 0-100 similarity scoring
    let rawPoints = 0;
    const maxPoints = 100;

    if (isFranchiseRelation) rawPoints += 40;
    else if (isProviderRecommendation) rawPoints += 12;
    if (sharedCreators.length > 0) rawPoints += 26;

    const genreUnionSize = new Set([
      ...anchor.genres.map((g) => g.toLowerCase()),
      ...cand.genres.map((g) => g.toLowerCase()),
    ]).size;
    if (genreUnionSize > 0 && sharedGenres.length > 0) {
      const jaccard = sharedGenres.length / genreUnionSize;
      rawPoints += Math.min(34, jaccard * 44 + sharedGenres.length * 4);
    }

    if (sharedMoods.length > 0) {
      rawPoints += Math.min(16, sharedMoods.length * 8);
    }
    if (sharedKeywords.length > 0) {
      rawPoints += Math.min(18, sharedKeywords.length * 9);
    }
    if (cand.medium === anchor.medium) rawPoints += 10;
    if (cand.format === anchor.format) rawPoints += 6;
    if (cand.region !== 'UNKNOWN' && cand.region === anchor.region) rawPoints += 8;

    if (!relationType && sharedCreators.length === 0 && sharedGenres.length === 0) {
      continue;
    }

    const matchScore = Math.round(Math.max(0, Math.min(100, (rawPoints / maxPoints) * 100)));
    if (matchScore < 18 && !relationType) continue;

    const whyParts: string[] = [];
    if (isFranchiseRelation && relationType) {
      whyParts.push(`connected via ${relationType.toLowerCase()}`);
    }
    if (sharedCreators.length > 0) whyParts.push(`created by ${sharedCreators[0]}`);
    if (sharedGenres.length > 0) whyParts.push(`shares ${sharedGenres.slice(0, 2).join(' & ')} themes`);
    if (sharedMoods.length > 0) whyParts.push(`${sharedMoods[0].toLowerCase()} tone`);
    if (sharedKeywords.length > 0) whyParts.push(`motifs of ${sharedKeywords.slice(0, 2).join(' and ')}`);

    const reasonText =
      whyParts.length > 0
        ? `Similar because it ${whyParts.join(', ')}.`
        : `Comparable ${cand.industry} storytelling.`;

    const sortScore =
      matchScore * 10 + computeBayesianRating(cand.rating, cand.ratingCount) * 2;

    scoredAll.push({
      rec: { item: cand, matchScore, reasons: [reasonText] },
      sortScore,
      sharedGenres,
      sharedCreators,
      sharedKeywords,
      relationType: isFranchiseRelation ? relationType : undefined,
    });
  }

  scoredAll.sort((a, b) => b.sortScore - a.sortScore);

  const similarMovies = scoredAll
    .filter((s) => s.rec.item.format === 'film' && s.rec.item.medium !== 'anime')
    .slice(0, 8)
    .map((s) => s.rec);

  const similarSeries = scoredAll
    .filter(
      (s) =>
        (s.rec.item.format === 'series' || s.rec.item.format === 'tv_short') &&
        s.rec.item.medium !== 'anime'
    )
    .slice(0, 8)
    .map((s) => s.rec);

  const sameGenre = scoredAll
    .filter((s) => s.sharedGenres.length >= 1)
    .slice(0, 8)
    .map((s) => s.rec);

  const sameCreatorOrDirector = scoredAll
    .filter((s) => s.sharedCreators.length > 0)
    .slice(0, 8)
    .map((s) => s.rec);

  const relatedFranchise = scoredAll
    .filter((s) => Boolean(s.relationType))
    .slice(0, 8)
    .map((s) => s.rec);

  const relatedAnime = scoredAll
    .filter((s) => s.rec.item.medium === 'anime')
    .slice(0, 8)
    .map((s) => s.rec);

  return {
    anchor,
    similarMovies,
    similarSeries,
    sameGenre,
    sameCreatorOrDirector,
    relatedFranchise,
    relatedAnime,
  };
}
