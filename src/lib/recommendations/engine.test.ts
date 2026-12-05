import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSimilarTitles,
  deduplicateMedia,
  generateRecommendationResponse,
} from './engine.ts';
import type {
  MediaItem,
  RatedHistorySignal,
  RecommendationWizardInput,
  TasteSnapshot,
} from '../../types/media.ts';

function baseInput(overrides: Partial<RecommendationWizardInput> = {}): RecommendationWizardInput {
  return {
    contentType: 'any',
    industries: [],
    genres: [],
    moods: [],
    ...overrides,
  };
}

function makeItem(overrides: Partial<MediaItem>): MediaItem {
  return {
    key: overrides.key || 'test:movie:1',
    provider: overrides.provider || 'tmdb',
    externalIds: overrides.externalIds || {},
    title: overrides.title || 'Test Film',
    originalTitle: overrides.originalTitle || overrides.title || 'Test Film',
    format: overrides.format || 'film',
    medium: overrides.medium || 'live_action',
    region: overrides.region || 'US_HOLLYWOOD',
    classificationSource: overrides.classificationSource || 'tmdb',
    mediaType: overrides.mediaType || 'movie',
    subCategory: overrides.subCategory || 'Feature Film',
    industry: overrides.industry || 'Hollywood',
    industries: overrides.industries || ['Hollywood'],
    overview: overrides.overview || 'A compelling story.',
    tagline: overrides.tagline || '',
    posterUrl: overrides.posterUrl || 'https://image.tmdb.org/t/p/w500/test.jpg',
    backdropUrl: overrides.backdropUrl || '',
    releaseDate: overrides.releaseDate !== undefined ? overrides.releaseDate : '2022-05-01',
    releaseYear: overrides.releaseYear !== undefined ? overrides.releaseYear : 2022,
    runtimeMinutes: overrides.runtimeMinutes !== undefined ? overrides.runtimeMinutes : 120,
    episodeDuration: overrides.episodeDuration !== undefined ? overrides.episodeDuration : null,
    seasons: overrides.seasons !== undefined ? overrides.seasons : null,
    episodes: overrides.episodes !== undefined ? overrides.episodes : null,
    isEpisodeCountVerified: overrides.isEpisodeCountVerified ?? false,
    status: overrides.status !== undefined ? overrides.status : 'Released',
    isUpcoming: overrides.isUpcoming ?? false,
    genres: overrides.genres || ['Drama'],
    moods: overrides.moods || ['Intense'],
    keywords: overrides.keywords || ['twist'],
    originalLanguage:
      overrides.originalLanguage !== undefined ? overrides.originalLanguage : 'en',
    spokenLanguages: overrides.spokenLanguages || ['English'],
    dubbingAvailable: overrides.dubbingAvailable || [],
    countries: overrides.countries || ['US'],
    rating: overrides.rating !== undefined ? overrides.rating : 8.0,
    ratingSource: overrides.ratingSource || 'TMDB',
    ratingCount: overrides.ratingCount !== undefined ? overrides.ratingCount : 1500,
    popularity: overrides.popularity !== undefined ? overrides.popularity : 80,
    director: overrides.director !== undefined ? overrides.director : 'Jane Director',
    creators: overrides.creators || ['Jane Director'],
    writers: overrides.writers || [],
    producers: overrides.producers || [],
    productionCompanies: overrides.productionCompanies || [],
    cast: overrides.cast || [],
    characters: overrides.characters,
    trailers: overrides.trailers || [],
    watchProviders: overrides.watchProviders || {},
    relations: overrides.relations || [],
  };
}

describe('Recommendation Engine — Hard Constraints', () => {
  const pool: MediaItem[] = [
    makeItem({
      key: 'a',
      title: 'High Rated Short',
      rating: 8.5,
      runtimeMinutes: 95,
      releaseYear: 2023,
      originalLanguage: 'hi',
      region: 'IN_BOLLYWOOD',
      industry: 'Bollywood',
      industries: ['Bollywood'],
      genres: ['Thriller', 'Crime'],
      watchProviders: {
        IN: {
          region: 'IN',
          providers: [
            { id: 'nf', name: 'Netflix', availabilityType: 'stream', logoUrl: '', link: '' },
          ],
        },
      },
    }),
    makeItem({
      key: 'b',
      title: 'Unrated Null Item',
      rating: null,
      runtimeMinutes: null,
      releaseYear: null,
      originalLanguage: null,
      genres: ['Thriller'],
    }),
    makeItem({
      key: 'c',
      title: 'Low Rated Long Classic',
      rating: 5.8,
      runtimeMinutes: 175,
      releaseYear: 1998,
      originalLanguage: 'en',
      genres: ['Thriller', 'Drama'],
      watchProviders: {
        IN: {
          region: 'IN',
          providers: [
            { id: 'pv', name: 'Prime Video', availabilityType: 'stream', logoUrl: '', link: '' },
          ],
        },
      },
    }),
    makeItem({
      key: 'd',
      title: 'Anime Action Show',
      format: 'series',
      medium: 'anime',
      region: 'JP',
      classificationSource: 'anilist',
      mediaType: 'anime',
      industry: 'Japanese Anime',
      industries: ['Japanese Anime'],
      rating: 8.7,
      runtimeMinutes: null,
      episodeDuration: 24,
      releaseYear: 2021,
      originalLanguage: 'ja',
      genres: ['Action', 'Thriller'],
    }),
    makeItem({
      key: 'e',
      title: 'Documentary Series',
      format: 'series',
      medium: 'documentary',
      region: 'EUROPE',
      mediaType: 'documentary',
      industry: 'European',
      industries: ['European'],
      rating: 8.9,
      runtimeMinutes: null,
      episodeDuration: 50,
      releaseYear: 2020,
      originalLanguage: 'en',
      genres: ['Documentary'],
    }),
  ];

  it('1 & 2. minRating excludes null ratings AND ratings below threshold', () => {
    const res = generateRecommendationResponse(pool, baseInput({ minRating: 7.5 }));
    const keys = res.results.map((r) => r.item.key);
    assert.ok(keys.includes('a'));
    assert.ok(!keys.includes('b'));
    assert.ok(!keys.includes('c'));
  });

  it('3. maxDuration excludes missing duration AND duration exceeding cap', () => {
    const res = generateRecommendationResponse(pool, baseInput({ maxDuration: 100 }));
    const keys = res.results.map((r) => r.item.key);
    assert.ok(keys.includes('a'));
    assert.ok(keys.includes('d'));
    assert.ok(!keys.includes('b'));
    assert.ok(!keys.includes('c'));
  });

  it('4. releasePeriod excludes missing releaseYear AND years outside period', () => {
    const res = generateRecommendationResponse(pool, baseInput({ releasePeriod: 'recent' }));
    const keys = res.results.map((r) => r.item.key);
    assert.ok(keys.includes('a'));
    assert.ok(!keys.includes('b'));
    assert.ok(!keys.includes('c'));
  });

  it('5. contentType strictly gates movie, tv, anime, and documentary', () => {
    const movies = generateRecommendationResponse(pool, baseInput({ contentType: 'movie' }));
    assert.ok(movies.results.every((r) => r.item.format === 'film' && r.item.medium !== 'anime'));

    const anime = generateRecommendationResponse(pool, baseInput({ contentType: 'anime' }));
    assert.deepEqual(
      anime.results.map((r) => r.item.key),
      ['d']
    );

    const docs = generateRecommendationResponse(pool, baseInput({ contentType: 'documentary' }));
    assert.deepEqual(
      docs.results.map((r) => r.item.key),
      ['e']
    );
  });

  it('6. excludeWatched removes watched keys', () => {
    const res = generateRecommendationResponse(
      pool,
      baseInput({ excludeWatched: true, watchedKeys: ['a'] })
    );
    assert.ok(!res.results.some((r) => r.item.key === 'a'));
  });

  it('7. language hard filter excludes unknown and mismatched originalLanguage', () => {
    const res = generateRecommendationResponse(pool, baseInput({ language: 'hi' }));
    assert.deepEqual(
      res.results.map((r) => r.item.key),
      ['a']
    );
  });

  it('8. preferredStreamingService strictly filters out non-matching providers', () => {
    const res = generateRecommendationResponse(
      pool,
      baseInput({ preferredStreamingService: 'Netflix', region: 'IN' })
    );
    assert.deepEqual(
      res.results.map((r) => r.item.key),
      ['a']
    );
  });
});

describe('Recommendation Engine — Scoring, Cold-Start, Taste History & Diversity', () => {
  it('9 & 10. cold-start returns coldStart: true, isPersonalized: false, matchScore: null; personalized matchScore is bounded 0-100', () => {
    const pool = [
      makeItem({ key: 'm1', title: 'Alpha', genres: ['Sci-Fi', 'Thriller'], rating: 9.0 }),
      makeItem({ key: 'm2', title: 'Beta', genres: ['Comedy'], rating: 7.5 }),
    ];

    const cold = generateRecommendationResponse(pool, baseInput());
    assert.equal(cold.coldStart, true);
    assert.equal(cold.isPersonalized, false);
    assert.ok(cold.results.every((r) => r.matchScore === null));

    const personalized = generateRecommendationResponse(
      pool,
      baseInput({ genres: ['Sci-Fi', 'Thriller'], moods: ['Intense'] })
    );
    assert.equal(personalized.coldStart, false);
    assert.equal(personalized.isPersonalized, true);
    for (const r of personalized.results) {
      assert.ok(r.matchScore !== null && r.matchScore >= 0 && r.matchScore <= 100);
    }
    assert.equal(personalized.results[0].item.key, 'm1');
  });

  it('11 & 12. user ratings with rich signals shift ranking and apply confidence dampening', () => {
    const sciFi = makeItem({
      key: 'sf',
      title: 'Deep Space',
      genres: ['Science Fiction', 'Mystery'],
      moods: ['Mind-Bending'],
      creators: ['Denis Villeneuve'],
      director: 'Denis Villeneuve',
      rating: 8.1,
    });
    const romCom = makeItem({
      key: 'rc',
      title: 'Sunny Romance',
      genres: ['Romance', 'Comedy'],
      moods: ['Feel-Good'],
      creators: ['Nancy Meyers'],
      director: 'Nancy Meyers',
      rating: 8.1,
    });

    const sfRated: RatedHistorySignal = {
      mediaKey: 'seed-sf',
      score: 10,
      format: 'film',
      medium: 'live_action',
      region: 'US_HOLLYWOOD',
      industry: 'Hollywood',
      genres: ['Science Fiction', 'Mystery'],
      moods: ['Mind-Bending'],
      originalLanguage: 'en',
      creators: ['Denis Villeneuve'],
      director: 'Denis Villeneuve',
    };

    const rcRated: RatedHistorySignal = {
      mediaKey: 'seed-rc',
      score: 2,
      format: 'film',
      medium: 'live_action',
      region: 'US_HOLLYWOOD',
      industry: 'Hollywood',
      genres: ['Romance', 'Comedy'],
      moods: ['Feel-Good'],
      originalLanguage: 'en',
      creators: ['Nancy Meyers'],
      director: 'Nancy Meyers',
    };

    const oneSignal = generateRecommendationResponse(
      [romCom, sciFi],
      baseInput({ userRatedItems: [sfRated] })
    );

    const fiveSignals = generateRecommendationResponse(
      [romCom, sciFi],
      baseInput({
        userRatedItems: [
          { ...sfRated, mediaKey: 'seed-sf-1', score: 10 },
          { ...sfRated, mediaKey: 'seed-sf-2', score: 9 },
          { ...sfRated, mediaKey: 'seed-sf-3', score: 9 },
          { ...sfRated, mediaKey: 'seed-sf-4', score: 10 },
          { ...rcRated, mediaKey: 'seed-rc-1', score: 2 },
        ],
      })
    );

    assert.equal(fiveSignals.results[0].item.key, 'sf');
    assert.ok((fiveSignals.results[0].matchScore || 0) > (fiveSignals.results[1].matchScore || 0));
    const gapOne = (oneSignal.results[0].matchScore || 0) - (oneSignal.results[1].matchScore || 0);
    const gapFive =
      (fiveSignals.results[0].matchScore || 0) - (fiveSignals.results[1].matchScore || 0);
    assert.ok(gapFive >= gapOne);
  });

  it('13. More Like This boosts aligned items and Less Like This suppresses exact item & demotes aligned attributes', () => {
    const crimeA = makeItem({
      key: 'crime-a',
      title: 'Dark Alley',
      genres: ['Crime', 'Noir'],
      creators: ['Fincher'],
      rating: 8.0,
    });
    const crimeB = makeItem({
      key: 'crime-b',
      title: 'Night Investigation',
      genres: ['Crime', 'Noir'],
      creators: ['Fincher'],
      rating: 8.0,
    });
    const fantasy = makeItem({
      key: 'fan-a',
      title: 'Starlight Kingdom',
      genres: ['Fantasy', 'Adventure'],
      creators: ['Miyazaki'],
      rating: 8.0,
    });

    const crimeSnap: TasteSnapshot = {
      mediaKey: 'crime-a',
      title: 'Dark Alley',
      format: 'film',
      medium: 'live_action',
      region: 'US_HOLLYWOOD',
      industry: 'Hollywood',
      industries: ['Hollywood'],
      genres: ['Crime', 'Noir'],
      moods: ['Dark'],
      originalLanguage: 'en',
      creators: ['Fincher'],
      director: 'Fincher',
      releaseYear: 2020,
    };

    const moreRes = generateRecommendationResponse(
      [fantasy, crimeB],
      baseInput({ feedback: [{ mediaKey: 'crime-a', sentiment: 'more', snapshot: crimeSnap }] })
    );
    assert.equal(moreRes.results[0].item.key, 'crime-b');

    const lessRes = generateRecommendationResponse(
      [crimeA, crimeB, fantasy],
      baseInput({ feedback: [{ mediaKey: 'crime-a', sentiment: 'less', snapshot: crimeSnap }] })
    );
    assert.ok(!lessRes.results.some((r) => r.item.key === 'crime-a'));
    assert.equal(lessRes.results[0].item.key, 'fan-a');
  });

  it('14. Franchise diversity cap limits results to at most 2 titles per franchise root', () => {
    const pool = [
      makeItem({ key: 'd1', title: 'Dune', genres: ['Sci-Fi'], rating: 8.5 }),
      makeItem({ key: 'd2', title: 'Dune: Part Two', genres: ['Sci-Fi'], rating: 8.8 }),
      makeItem({ key: 'd3', title: 'Dune: Messiah', genres: ['Sci-Fi'], rating: 8.7 }),
      makeItem({ key: 'd4', title: 'Dune: Season 1', genres: ['Sci-Fi'], rating: 8.4 }),
      makeItem({ key: 'o1', title: 'Arrival', genres: ['Sci-Fi'], rating: 8.2 }),
    ];
    const res = generateRecommendationResponse(pool, baseInput({ genres: ['Sci-Fi'] }));
    const duneCount = res.results.filter((r) => r.item.title.startsWith('Dune')).length;
    assert.ok(duneCount <= 2);
    assert.ok(res.results.some((r) => r.item.key === 'o1'));
  });

  it('15. Multi-region balance interleaves selected regions rather than starving one region', () => {
    const pool = [
      makeItem({
        key: 'h1',
        title: 'Hollywood A',
        region: 'US_HOLLYWOOD',
        industry: 'Hollywood',
        industries: ['Hollywood'],
        rating: 9.0,
        genres: ['Thriller'],
      }),
      makeItem({
        key: 'h2',
        title: 'Hollywood B',
        region: 'US_HOLLYWOOD',
        industry: 'Hollywood',
        industries: ['Hollywood'],
        rating: 8.9,
        genres: ['Thriller'],
      }),
      makeItem({
        key: 'h3',
        title: 'Hollywood C',
        region: 'US_HOLLYWOOD',
        industry: 'Hollywood',
        industries: ['Hollywood'],
        rating: 8.8,
        genres: ['Thriller'],
      }),
      makeItem({
        key: 'b1',
        title: 'Bollywood A',
        region: 'IN_BOLLYWOOD',
        industry: 'Bollywood',
        industries: ['Bollywood'],
        rating: 8.4,
        genres: ['Thriller'],
      }),
      makeItem({
        key: 'b2',
        title: 'Bollywood B',
        region: 'IN_BOLLYWOOD',
        industry: 'Bollywood',
        industries: ['Bollywood'],
        rating: 8.3,
        genres: ['Thriller'],
      }),
    ];

    const res = generateRecommendationResponse(
      pool,
      baseInput({ industries: ['Hollywood', 'Bollywood'], genres: ['Thriller'] })
    );

    const topTwoRegions = new Set(res.results.slice(0, 2).map((r) => r.item.region));
    assert.ok(topTwoRegions.has('US_HOLLYWOOD'));
    assert.ok(topTwoRegions.has('IN_BOLLYWOOD'));
  });

  it('16. deduplicateMedia enriches merged records (AniList characters + TMDB watchProviders)', () => {
    const tmdbVersion = makeItem({
      key: 'tmdb:tv:1429',
      provider: 'tmdb',
      classificationSource: 'inferred',
      title: 'Attack on Titan',
      format: 'series',
      medium: 'anime',
      region: 'JP',
      releaseYear: 2013,
      watchProviders: {
        IN: {
          region: 'IN',
          providers: [
            { id: 'cr', name: 'Crunchyroll', availabilityType: 'stream', logoUrl: '', link: '' },
          ],
        },
      },
      trailers: [
        {
          id: 'tr1',
          name: 'Official Trailer',
          site: 'YouTube',
          key: 'MGRm4IzK1SQ',
          official: true,
          embedUrl: 'https://www.youtube-nocookie.com/embed/MGRm4IzK1SQ',
        },
      ],
    });

    const anilistVersion = makeItem({
      key: 'anilist:16498',
      provider: 'anilist',
      classificationSource: 'anilist',
      externalIds: { anilistId: 16498 },
      title: 'Attack on Titan',
      format: 'series',
      medium: 'anime',
      region: 'JP',
      releaseYear: 2013,
      characters: [
        {
          id: '40882',
          name: 'Eren Yeager',
          role: 'MAIN',
          imageUrl: '',
          voiceActors: [{ id: '95672', name: 'Yuki Kaji', language: 'Japanese', imageUrl: '' }],
        },
      ],
      watchProviders: {},
      trailers: [],
    });

    const merged = deduplicateMedia([tmdbVersion, anilistVersion]);
    assert.equal(merged.length, 1);
    assert.equal(merged[0].classificationSource, 'anilist');
    assert.equal(merged[0].characters?.length, 1);
    assert.equal(merged[0].characters?.[0].name, 'Eren Yeager');
    assert.equal(merged[0].watchProviders.IN?.providers[0].name, 'Crunchyroll');
    assert.equal(merged[0].trailers.length, 1);
  });

  it('17. computeSimilarTitles does NOT inject unrelated anime for live-action anchors, while returning accurate anime matches for anime anchors', () => {
    const bollywoodAnchor = makeItem({
      key: 'catalog:movie:andhadhun',
      title: 'Andhadhun',
      format: 'film',
      medium: 'live_action',
      region: 'IN_BOLLYWOOD',
      industry: 'Bollywood',
      industries: ['Bollywood'],
      originalLanguage: 'hi',
      director: 'Sriram Raghavan',
      creators: ['Sriram Raghavan'],
      genres: ['Thriller', 'Crime', 'Mystery'],
      moods: ['Tense', 'Mind-Bending'],
      keywords: ['pianist', 'twist', 'murder'],
    });

    const bollywoodMatch = makeItem({
      key: 'catalog:movie:drishyam',
      title: 'Drishyam',
      format: 'film',
      medium: 'live_action',
      region: 'IN_BOLLYWOOD',
      industry: 'Bollywood',
      industries: ['Bollywood'],
      originalLanguage: 'hi',
      director: 'Nishikant Kamat',
      creators: ['Nishikant Kamat'],
      genres: ['Thriller', 'Crime', 'Mystery'],
      moods: ['Tense'],
      keywords: ['cover-up', 'twist'],
    });

    const koreanMatch = makeItem({
      key: 'catalog:movie:memories',
      title: 'Memories of Murder',
      format: 'film',
      medium: 'live_action',
      region: 'KR',
      industry: 'Korean',
      industries: ['Korean'],
      originalLanguage: 'ko',
      director: 'Bong Joon-ho',
      creators: ['Bong Joon-ho'],
      genres: ['Thriller', 'Crime', 'Mystery'],
      moods: ['Tense'],
      keywords: ['detective', 'murder'],
    });

    const unrelatedAnime = makeItem({
      key: 'anilist:1535',
      title: 'Death Note',
      format: 'series',
      medium: 'anime',
      region: 'JP',
      classificationSource: 'anilist',
      mediaType: 'anime',
      industry: 'Japanese Anime',
      industries: ['Japanese Anime'],
      originalLanguage: 'ja',
      director: 'Tetsuro Araki',
      creators: ['Madhouse'],
      genres: ['Thriller', 'Crime', 'Mystery'],
      moods: ['Tense', 'Mind-Bending'],
      keywords: ['murder', 'twist'],
    });

    const animeMatch = makeItem({
      key: 'anilist:19',
      title: 'Monster',
      format: 'series',
      medium: 'anime',
      region: 'JP',
      classificationSource: 'anilist',
      mediaType: 'anime',
      industry: 'Japanese Anime',
      industries: ['Japanese Anime'],
      originalLanguage: 'ja',
      director: 'Masayuki Kojima',
      creators: ['Madhouse'],
      genres: ['Thriller', 'Crime', 'Mystery'],
      moods: ['Tense', 'Mind-Bending'],
      keywords: ['murder', 'detective'],
    });

    const liveActionSimilar = computeSimilarTitles(bollywoodAnchor, [
      bollywoodAnchor,
      bollywoodMatch,
      koreanMatch,
      unrelatedAnime,
      animeMatch,
    ]);
    const combinedLive = [
      ...liveActionSimilar.similarMovies,
      ...liveActionSimilar.similarSeries,
      ...liveActionSimilar.sameGenre,
      ...liveActionSimilar.sameCreatorOrDirector,
      ...liveActionSimilar.relatedFranchise,
      ...liveActionSimilar.relatedAnime,
    ];
    assert.ok(combinedLive.length >= 2);
    assert.ok(
      combinedLive.every((r) => r.item.medium !== 'anime'),
      'Live-action film anchor must not receive unrelated anime in similar results'
    );

    const animeSimilar = computeSimilarTitles(unrelatedAnime, [
      bollywoodAnchor,
      bollywoodMatch,
      unrelatedAnime,
      animeMatch,
    ]);
    assert.ok(animeSimilar.relatedAnime.some((r) => r.item.key === 'anilist:19'));
  });
});
