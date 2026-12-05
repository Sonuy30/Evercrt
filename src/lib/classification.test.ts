import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classifyTitle, mapAniListFormat } from './classification.ts';
import { normalizeAniListMedia } from './providers/aniListProvider.ts';
import { normalizeTvMazeShow } from './providers/tvMazeProvider.ts';
import { normalizeTmdbSummary } from './providers/tmdbProvider.ts';

describe('Canonical Entertainment Classification', () => {
  it('1. classifies IN + Hindi as Bollywood (IN_BOLLYWOOD)', () => {
    const res = classifyTitle({
      source: 'tmdb',
      rawFormat: 'movie',
      originalLanguage: 'hi',
      countries: ['IN'],
      genres: ['Thriller', 'Crime'],
    });
    assert.equal(res.region, 'IN_BOLLYWOOD');
    assert.equal(res.industry, 'Bollywood');
    assert.equal(res.format, 'film');
    assert.equal(res.medium, 'live_action');
  });

  it('2. does NOT classify non-Indian Hindi (PK + hi) as Bollywood', () => {
    const res = classifyTitle({
      source: 'tmdb',
      rawFormat: 'movie',
      originalLanguage: 'hi',
      countries: ['PK'],
      genres: ['Drama'],
    });
    assert.notEqual(res.region, 'IN_BOLLYWOOD');
    assert.equal(res.region, 'INTERNATIONAL');
  });

  it('3. classifies IN + Tamil/Telugu/Malayalam/Kannada as IN_SOUTH (South Indian)', () => {
    for (const lang of ['ta', 'te', 'ml', 'kn']) {
      const res = classifyTitle({
        source: 'tmdb',
        rawFormat: 'movie',
        originalLanguage: lang,
        countries: ['IN'],
        genres: ['Action'],
      });
      assert.equal(res.region, 'IN_SOUTH');
      assert.equal(res.industry, 'South Indian');
      // Languages remain facets rather than separate competing top-level industries
      assert.deepEqual(res.industries, ['South Indian']);
    }
  });

  it('4. does NOT classify non-Indian Tamil (SG + ta) as South Indian', () => {
    const res = classifyTitle({
      source: 'tmdb',
      rawFormat: 'movie',
      originalLanguage: 'ta',
      countries: ['SG'],
      genres: ['Drama'],
    });
    assert.notEqual(res.region, 'IN_SOUTH');
    assert.equal(res.region, 'INTERNATIONAL');
  });

  it('5. classifies IN + Marathi/Bengali/Punjabi as IN_REGIONAL', () => {
    for (const lang of ['mr', 'bn', 'pa']) {
      const res = classifyTitle({
        source: 'tmdb',
        rawFormat: 'movie',
        originalLanguage: lang,
        countries: ['IN'],
        genres: ['Drama'],
      });
      assert.equal(res.region, 'IN_REGIONAL');
      assert.equal(res.industry, 'Indian Regional');
    }
  });

  it('6. keeps English title with unknown country as UNKNOWN (NOT Hollywood)', () => {
    const res = classifyTitle({
      source: 'tmdb',
      rawFormat: 'movie',
      originalLanguage: 'en',
      countries: [],
      genres: ['Drama'],
    });
    assert.equal(res.region, 'UNKNOWN');
    assert.notEqual(res.industry, 'Hollywood');
  });

  it('7. classifies English title from GB as EUROPE (NOT Hollywood)', () => {
    const res = classifyTitle({
      source: 'tmdb',
      rawFormat: 'series',
      originalLanguage: 'en',
      countries: ['GB'],
      genres: ['Crime'],
    });
    assert.equal(res.region, 'EUROPE');
    assert.equal(res.industry, 'European');
  });

  it('8. classifies English title from US as US_HOLLYWOOD', () => {
    const res = classifyTitle({
      source: 'tmdb',
      rawFormat: 'movie',
      originalLanguage: 'en',
      countries: ['US'],
      genres: ['Science Fiction'],
    });
    assert.equal(res.region, 'US_HOLLYWOOD');
    assert.equal(res.industry, 'Hollywood');
  });

  it('9. classifies Japanese live-action (JP + ja + Drama) as live_action, NEVER anime', () => {
    const res = classifyTitle({
      source: 'tmdb',
      rawFormat: 'movie',
      originalLanguage: 'ja',
      countries: ['JP'],
      genres: ['Drama', 'Mystery'],
    });
    assert.equal(res.medium, 'live_action');
    assert.equal(res.region, 'JP');
    assert.notEqual(res.mediaType, 'anime');
    assert.notEqual(res.mediaType, 'anime_movie');
  });

  it('10. classifies Korean and Chinese films vs series cleanly', () => {
    const krFilm = normalizeTmdbSummary(
      {
        id: 496243,
        title: 'Parasite',
        original_language: 'ko',
        origin_country: ['KR'],
        genre_ids: [18, 53],
        release_date: '2019-05-30',
      },
      'movie'
    );
    const krSeries = normalizeTmdbSummary(
      {
        id: 93405,
        name: 'Squid Game',
        original_language: 'ko',
        origin_country: ['KR'],
        genre_ids: [18, 9648],
        first_air_date: '2021-09-17',
      },
      'tv'
    );
    const cnSeries = normalizeTmdbSummary(
      {
        id: 1001,
        name: 'The Untamed',
        original_language: 'zh',
        origin_country: ['CN'],
        genre_ids: [18, 10765],
        first_air_date: '2019-06-27',
      },
      'tv'
    );
    assert.equal(krFilm.region, 'KR');
    assert.equal(krFilm.format, 'film');
    assert.equal(krSeries.region, 'KR');
    assert.equal(krSeries.format, 'series');
    assert.equal(cnSeries.region, 'CN');
    assert.equal(cnSeries.format, 'series');
  });
});

describe('AniList Provider Normalizer', () => {
  it('11. maps AniList TV -> format: series, medium: anime, classificationSource: anilist', () => {
    const item = normalizeAniListMedia({
      id: 16498,
      format: 'TV',
      title: { english: 'Attack on Titan', romaji: 'Shingeki no Kyojin' },
      countryOfOrigin: 'JP',
      genres: ['Action', 'Drama'],
      averageScore: 84,
      popularity: 750000,
      favourites: 170000,
    });
    assert.equal(item.format, 'series');
    assert.equal(item.medium, 'anime');
    assert.equal(item.classificationSource, 'anilist');
    assert.equal(item.mediaType, 'anime');
  });

  it('12. maps AniList MOVIE -> format: film, medium: anime', () => {
    const item = normalizeAniListMedia({
      id: 21519,
      format: 'MOVIE',
      title: { english: 'Your Name.', romaji: 'Kimi no Na wa.' },
      countryOfOrigin: 'JP',
      genres: ['Romance', 'Drama'],
      duration: 106,
      averageScore: 86,
    });
    assert.equal(item.format, 'film');
    assert.equal(item.medium, 'anime');
    assert.equal(item.mediaType, 'anime_movie');
    assert.equal(item.runtimeMinutes, 106);
  });

  it('13. maps all remaining AniList formats (TV_SHORT, OVA, ONA, SPECIAL, MUSIC) distinctly', () => {
    assert.equal(mapAniListFormat('TV_SHORT'), 'tv_short');
    assert.equal(mapAniListFormat('OVA'), 'ova');
    assert.equal(mapAniListFormat('ONA'), 'ona');
    assert.equal(mapAniListFormat('SPECIAL'), 'special');
    assert.equal(mapAniListFormat('MUSIC'), 'music_video');
  });

  it('14. preserves null episodeDuration (no 24 fallback) and null ratingCount (not favourites/popularity)', () => {
    const item = normalizeAniListMedia({
      id: 99999,
      format: 'TV',
      title: { romaji: 'Mystery Anime' },
      countryOfOrigin: 'JP',
      duration: null,
      averageScore: 79,
      popularity: 120000,
      favourites: 4500,
    });
    assert.equal(item.episodeDuration, null);
    assert.equal(item.runtimeMinutes, null);
    assert.equal(item.ratingCount, null);
    assert.equal(item.popularity, 120000);
  });

  it('15. separates Anime Characters and multi-language Voice Actors with deterministic IDs and empty live-action cast', () => {
    const item = normalizeAniListMedia({
      id: 20,
      format: 'TV',
      title: { english: 'Naruto' },
      countryOfOrigin: 'JP',
      characters: {
        edges: [
          {
            role: 'MAIN',
            node: {
              id: 17,
              name: { full: 'Naruto Uzumaki' },
              image: { large: 'https://cdn.example.com/naruto.jpg' },
            },
            voiceActors: [
              {
                id: 95014,
                name: { full: 'Junko Takeuchi' },
                languageV2: 'Japanese',
                image: { large: 'https://cdn.example.com/junko.jpg' },
              },
              {
                id: 95120,
                name: { full: 'Maile Flanagan' },
                languageV2: 'English',
                image: { large: 'https://cdn.example.com/maile.jpg' },
              },
            ],
          },
        ],
      },
    });

    assert.deepEqual(item.cast, []);
    assert.ok(Array.isArray(item.characters));
    assert.equal(item.characters!.length, 1);
    const char = item.characters![0];
    assert.equal(char.id, '17');
    assert.equal(char.name, 'Naruto Uzumaki');
    assert.equal(char.role, 'MAIN');
    assert.equal(char.voiceActors.length, 2);
    assert.equal(char.voiceActors[0].id, '95014');
    assert.equal(char.voiceActors[0].name, 'Junko Takeuchi');
    assert.equal(char.voiceActors[0].language, 'Japanese');
    assert.equal(char.voiceActors[1].name, 'Maile Flanagan');
    assert.equal(char.voiceActors[1].language, 'English');
  });
});

describe('TVmaze Provider Normalizer', () => {
  it('16. never fabricates US, en, Drama, Emotional, 1200, or 50 when metadata is missing', () => {
    const item = normalizeTvMazeShow({
      id: 777,
      name: 'Minimal Show',
      type: 'Scripted',
      language: null,
      genres: [],
      rating: { average: null },
      weight: null,
      network: null,
      webChannel: null,
      summary: null,
    });
    assert.deepEqual(item.countries, []);
    assert.equal(item.region, 'UNKNOWN');
    assert.equal(item.originalLanguage, null);
    assert.deepEqual(item.genres, []);
    assert.deepEqual(item.moods, []);
    assert.equal(item.rating, null);
    assert.equal(item.ratingCount, null);
    assert.equal(item.popularity, null);
  });

  it('17. preserves format: series and medium: documentary for documentary series', () => {
    const item = normalizeTvMazeShow({
      id: 888,
      name: 'Planet Earth',
      type: 'Documentary',
      language: 'English',
      genres: ['Nature'],
      network: { name: 'BBC One', country: { code: 'GB' } },
      rating: { average: 9.2 },
    });
    assert.equal(item.format, 'series');
    assert.equal(item.medium, 'documentary');
    assert.equal(item.region, 'EUROPE');
  });

  it('18. leaves seasons/episodes null and isEpisodeCountVerified false when _embedded.episodes is absent', () => {
    const item = normalizeTvMazeShow({
      id: 889,
      name: 'Unverified Series',
      type: 'Scripted',
      language: 'English',
      genres: ['Drama'],
      network: { name: 'HBO', country: { code: 'US' } },
    });
    assert.equal(item.seasons, null);
    assert.equal(item.episodes, null);
    assert.equal(item.isEpisodeCountVerified, false);

    const verified = normalizeTvMazeShow({
      id: 890,
      name: 'Verified Series',
      type: 'Scripted',
      language: 'English',
      genres: ['Drama'],
      network: { name: 'HBO', country: { code: 'US' } },
      _embedded: {
        episodes: [
          { id: 1, season: 1, number: 1 },
          { id: 2, season: 1, number: 2 },
          { id: 3, season: 2, number: 1 },
        ],
      },
    });
    assert.equal(verified.seasons, 2);
    assert.equal(verified.episodes, 3);
    assert.equal(verified.isEpisodeCountVerified, true);
  });
});
