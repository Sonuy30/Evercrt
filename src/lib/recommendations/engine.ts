import type {
  DiscoverFilters,
  MediaItem,
  RecommendationWizardInput,
  RecommendedMediaItem,
  SimilarityGroupResult,
} from '../../types/media.ts';

/**
 * Bayesian weighted score to prevent low-vote titles from outranking established acclaimed titles.
 * Formula: WR = (v / (v + m)) * R + (m / (v + m)) * C
 */
export function computeBayesianRating(rating: number | null, voteCount: number, m = 300, c = 6.8): number {
  if (rating === null || rating <= 0) return c - 1.2;
  const v = Math.max(0, voteCount);
  return (v / (v + m)) * rating + (m / (v + m)) * c;
}

export function deduplicateMedia(items: MediaItem[]): MediaItem[] {
  const seenKeys = new Set<string>();
  const seenTitleYears = new Set<string>();
  const result: MediaItem[] = [];

  for (const item of items) {
    if (seenKeys.has(item.key)) continue;
    const normTitle = `${item.title.toLowerCase().replace(/[^a-z0-9]/g, '')}:${item.releaseYear || 'na'}:${item.mediaType}`;
    if (seenTitleYears.has(normTitle)) continue;
    seenKeys.add(item.key);
    seenTitleYears.add(normTitle);
    result.push(item);
  }
  return result;
}

export function filterMediaCatalog(items: MediaItem[], filters: DiscoverFilters): MediaItem[] {
  const queryLower = (filters.query || '').trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (queryLower) {
      const hay = [
        item.title,
        item.originalTitle,
        item.director || '',
        ...item.creators,
        ...item.genres,
        ...item.industries,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(queryLower)) return false;
    }

    if (filters.mediaType && filters.mediaType !== 'all') {
      if (filters.mediaType === 'anime') {
        if (item.mediaType !== 'anime' && item.mediaType !== 'anime_movie') return false;
      } else if (item.mediaType !== filters.mediaType) {
        return false;
      }
    }

    if (filters.industries && filters.industries.length > 0) {
      const wanted = filters.industries.map((i) => i.toLowerCase());
      const itemInds = item.industries.map((i) => i.toLowerCase());
      const matched = wanted.some((w) => itemInds.includes(w) || item.industry.toLowerCase() === w);
      if (!matched) return false;
    }

    if (filters.genres && filters.genres.length > 0) {
      const itemGenres = item.genres.map((g) => g.toLowerCase());
      const wantedGenres = filters.genres.map((g) => g.toLowerCase());
      const hasAny = wantedGenres.some((wg) =>
        itemGenres.some((ig) => ig.includes(wg) || wg.includes(ig))
      );
      if (!hasAny) return false;
    }

    if (filters.language && filters.language !== 'all') {
      if (item.originalLanguage.toLowerCase() !== filters.language.toLowerCase()) return false;
    }

    if (filters.country && filters.country !== 'all') {
      const cUpper = filters.country.toUpperCase();
      if (!item.countries.map((c) => c.toUpperCase()).includes(cUpper)) return false;
    }

    if (filters.yearFrom && item.releaseYear && item.releaseYear < filters.yearFrom) {
      return false;
    }
    if (filters.yearTo && item.releaseYear && item.releaseYear > filters.yearTo) {
      return false;
    }

    if (filters.minRating && filters.minRating > 0) {
      if (!item.rating || item.rating < filters.minRating) return false;
    }

    if (filters.maxRuntime && filters.maxRuntime > 0) {
      const duration = item.runtimeMinutes ?? item.episodeDuration;
      if (duration && duration > filters.maxRuntime) return false;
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
    return b.popularity - a.popularity;
  });

  return sorted;
}

export function generatePersonalizedRecommendations(
  pool: MediaItem[],
  input: RecommendationWizardInput
): RecommendedMediaItem[] {
  const watchedSet = new Set(input.excludeWatched ? input.watchedKeys || [] : []);
  const deduped = deduplicateMedia(pool);

  // Aggregate user rating taste affinity
  const genreAffinity: Record<string, number> = {};
  const industryAffinity: Record<string, number> = {};
  for (const r of input.userRatedItems || []) {
    const delta = r.score >= 7 ? (r.score - 6) * 1.5 : r.score <= 4 ? -3 : 0;
    for (const g of r.genres) {
      genreAffinity[g.toLowerCase()] = (genreAffinity[g.toLowerCase()] || 0) + delta;
    }
    industryAffinity[r.industry.toLowerCase()] =
      (industryAffinity[r.industry.toLowerCase()] || 0) + delta;
  }

  const scored: RecommendedMediaItem[] = [];

  for (const item of deduped) {
    if (watchedSet.has(item.key)) continue;

    // Hard content-type gate when specified
    if (input.contentType !== 'any') {
      if (input.contentType === 'movie' && item.mediaType !== 'movie' && item.mediaType !== 'documentary') {
        continue;
      }
      if (input.contentType === 'tv' && item.mediaType !== 'tv') {
        continue;
      }
      if (input.contentType === 'anime' && item.mediaType !== 'anime' && item.mediaType !== 'anime_movie') {
        continue;
      }
    }

    if (input.minRating && item.rating !== null && item.rating < input.minRating) {
      continue;
    }

    if (input.maxDuration) {
      const dur = item.runtimeMinutes ?? item.episodeDuration;
      if (dur && dur > input.maxDuration) continue;
    }

    if (input.releasePeriod && input.releasePeriod !== 'any' && item.releaseYear) {
      if (input.releasePeriod === 'upcoming' && !item.isUpcoming) continue;
      if (input.releasePeriod === 'recent' && item.releaseYear < 2021) continue;
      if (input.releasePeriod === '2010s' && (item.releaseYear < 2010 || item.releaseYear > 2019)) continue;
      if (input.releasePeriod === '2000s' && (item.releaseYear < 2000 || item.releaseYear > 2009)) continue;
      if (input.releasePeriod === 'classic' && item.releaseYear >= 2000) continue;
    }

    let score = 0;
    const reasons: string[] = [];

    // 1. Industry match (weight: 42)
    const wantedIndustries = input.industries
      .map((i) => i.toLowerCase())
      .filter((i) => i !== 'no preference' && i !== 'all');
    if (wantedIndustries.length > 0) {
      const matchedInd = item.industries.find((ind) => wantedIndustries.includes(ind.toLowerCase()));
      if (matchedInd) {
        score += 42;
        reasons.push(`${matchedInd} ${item.subCategory.toLowerCase()}`);
      } else {
        continue;
      }
    }

    // 2. Genre overlap (weight: up to 34)
    const wantedGenres = input.genres.map((g) => g.toLowerCase());
    const matchedGenres = item.genres.filter((g) =>
      wantedGenres.some((wg) => g.toLowerCase().includes(wg) || wg.includes(g.toLowerCase()))
    );
    if (wantedGenres.length > 0 && matchedGenres.length > 0) {
      score += Math.min(34, matchedGenres.length * 14);
      reasons.push(`matches ${matchedGenres.slice(0, 2).join(' & ')}`);
    } else if (wantedGenres.length > 0) {
      score -= 6;
    }

    // 3. Mood alignment (weight: up to 22)
    const wantedMoods = input.moods.map((m) => m.toLowerCase());
    const matchedMoods = item.moods.filter((m) => wantedMoods.includes(m.toLowerCase()));
    if (wantedMoods.length > 0 && matchedMoods.length > 0) {
      score += Math.min(22, matchedMoods.length * 11);
      reasons.push(`${matchedMoods[0].toLowerCase()} tone`);
    }

    // 4. Language & dubbing preference
    if (input.language && input.language !== 'any') {
      if (item.originalLanguage.toLowerCase() === input.language.toLowerCase()) {
        score += 10;
      }
    }
    if (input.dubbingPreference && input.dubbingPreference !== 'any') {
      if (
        item.dubbingAvailable.some((d) => d.toLowerCase() === input.dubbingPreference!.toLowerCase())
      ) {
        score += 8;
        reasons.push(`available dubbed in ${input.dubbingPreference}`);
      }
    }

    // 5. Streaming provider boost when data exists
    if (input.preferredStreamingService && input.preferredStreamingService !== 'any') {
      const regionKey = input.region || 'IN';
      const provs = item.watchProviders[regionKey]?.providers || [];
      if (
        provs.some((p) =>
          p.name.toLowerCase().includes(input.preferredStreamingService!.toLowerCase())
        )
      ) {
        score += 12;
        reasons.push(`streaming on ${input.preferredStreamingService}`);
      }
    }

    // 6. User rating history taste boost
    let historyBoost = 0;
    for (const g of item.genres) {
      historyBoost += genreAffinity[g.toLowerCase()] || 0;
    }
    historyBoost += industryAffinity[item.industry.toLowerCase()] || 0;
    if (historyBoost > 2) {
      score += Math.min(12, historyBoost);
      reasons.push('aligned with your rated favourites');
    }

    // 7. Bayesian rating confidence
    const bayesian = computeBayesianRating(item.rating, item.ratingCount);
    score += bayesian * 2.5;
    if (item.rating && item.rating >= 7.8) {
      reasons.push(`acclaimed ${item.rating.toFixed(1)} ${item.ratingSource} rating`);
    }

    const explanation =
      reasons.length > 0
        ? `Recommended because it brings ${reasons.slice(0, 3).join(', ')}.`
        : `Well-rated ${item.industry} ${item.subCategory.toLowerCase()} worth discovering.`;

    scored.push({
      item,
      matchScore: Math.round(Math.max(10, score)),
      reasons: [explanation],
    });
  }

  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, 24);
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
    [anchor.director, ...anchor.creators].filter((v): v is string => Boolean(v)).map((s) => s.toLowerCase())
  );

  const scoredAll: Array<{
    rec: RecommendedMediaItem;
    sharedGenres: string[];
    sharedCreators: string[];
    relationType?: string;
  }> = [];

  for (const cand of pool) {
    let score = 0;
    const sharedGenres = cand.genres.filter((g) => anchorGenres.has(g.toLowerCase()));
    const sharedMoods = cand.moods.filter((m) => anchorMoods.has(m.toLowerCase()));
    const sharedKeywords = cand.keywords.filter((k) => anchorKeywords.has(k.toLowerCase()));
    const candCreators = [cand.director, ...cand.creators].filter((v): v is string => Boolean(v));
    const sharedCreators = candCreators.filter((c) => anchorCreators.has(c.toLowerCase()));
    const relationType = relationMap.get(cand.key);

    if (relationType) score += 45;
    if (sharedCreators.length > 0) score += 32;
    score += sharedGenres.length * 14;
    score += sharedMoods.length * 9;
    score += sharedKeywords.length * 8;
    if (cand.industry === anchor.industry) score += 8;
    score += computeBayesianRating(cand.rating, cand.ratingCount) * 1.5;

    if (score < 16 && !relationType && sharedGenres.length === 0) continue;

    const whyParts: string[] = [];
    if (relationType) whyParts.push(`connected via ${relationType.toLowerCase()}`);
    if (sharedCreators.length > 0) whyParts.push(`created by ${sharedCreators[0]}`);
    if (sharedGenres.length > 0) whyParts.push(`shares ${sharedGenres.slice(0, 2).join(' & ')} DNA`);
    if (sharedMoods.length > 0) whyParts.push(`${sharedMoods[0].toLowerCase()} atmosphere`);
    if (sharedKeywords.length > 0) whyParts.push(`themes of ${sharedKeywords.slice(0, 2).join(' and ')}`);

    const reasonText =
      whyParts.length > 0
        ? `Similar because it ${whyParts.join(', ')}.`
        : `Comparable ${cand.industry} storytelling and audience acclaim.`;

    scoredAll.push({
      rec: { item: cand, matchScore: Math.round(score), reasons: [reasonText] },
      sharedGenres,
      sharedCreators,
      relationType,
    });
  }

  scoredAll.sort((a, b) => b.rec.matchScore - a.rec.matchScore);

  const similarMovies = scoredAll
    .filter((s) => s.rec.item.mediaType === 'movie' || s.rec.item.mediaType === 'documentary')
    .slice(0, 8)
    .map((s) => s.rec);

  const similarSeries = scoredAll
    .filter((s) => s.rec.item.mediaType === 'tv')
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
    .filter((s) => s.rec.item.mediaType === 'anime' || s.rec.item.mediaType === 'anime_movie')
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
