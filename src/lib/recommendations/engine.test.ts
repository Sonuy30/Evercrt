import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBayesianRating,
  computeSimilarTitles,
  deduplicateMedia,
  filterMediaCatalog,
  generatePersonalizedRecommendations,
} from './engine';
import { CURATED_CATALOG } from '../providers/curatedCatalog';

test('computeBayesianRating dampens low-vote extremes toward prior mean', () => {
  const highScoreFewVotes = computeBayesianRating(9.9, 2);
  const establishedAcclaimed = computeBayesianRating(8.5, 15000);
  assert.ok(establishedAcclaimed > highScoreFewVotes);
});

test('deduplicateMedia removes duplicate keys and same-title-year entries', () => {
  const duplicated = [CURATED_CATALOG[0], CURATED_CATALOG[0], CURATED_CATALOG[1]];
  const result = deduplicateMedia(duplicated);
  assert.equal(result.length, 2);
});

test('filterMediaCatalog combines industry, genre, and minimum rating filters', () => {
  const results = filterMediaCatalog(CURATED_CATALOG, {
    industries: ['Korean'],
    genres: ['Crime'],
    minRating: 8.0,
    sortBy: 'rating',
  });
  assert.ok(results.length >= 2);
  assert.ok(results.every((item) => item.industries.includes('Korean')));
  assert.ok(results.every((item) => (item.rating || 0) >= 8.0));
});

test('generatePersonalizedRecommendations excludes watched titles and explains matches', () => {
  const watchedKey = 'catalog:movie:parasite-2019';
  const recs = generatePersonalizedRecommendations(CURATED_CATALOG, {
    contentType: 'any',
    industries: ['Korean'],
    genres: ['Crime', 'Thriller'],
    moods: ['Dark', 'Suspenseful'],
    excludeWatched: true,
    watchedKeys: [watchedKey],
  });
  assert.ok(recs.length > 0);
  assert.ok(recs.every((r) => r.item.key !== watchedKey));
  assert.ok(recs[0].reasons[0].startsWith('Recommended because'));
});

test('computeSimilarTitles surfaces same-director and shared-genre matches with explanations', () => {
  const bladeRunner = CURATED_CATALOG.find((m) => m.key === 'catalog:movie:blade-runner-2049')!;
  const groups = computeSimilarTitles(bladeRunner, CURATED_CATALOG);
  assert.ok(groups.sameCreatorOrDirector.some((r) => r.item.title === 'Arrival'));
  assert.ok(groups.similarMovies.length > 0);
  assert.ok(groups.sameCreatorOrDirector[0].reasons[0].includes('Denis Villeneuve'));
});
