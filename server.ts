import 'dotenv/config';
import express from 'express';
import path from 'path';
import { z } from 'zod';
import {
  addCustomListItem,
  createCustomList,
  createReview,
  deleteCustomList,
  getFullUserWorkspace,
  getOrCreateProfile,
  getPublicListBySlug,
  getPublicReviewsForMedia,
  recordSearchQuery,
  removeCustomListItem,
  removeRecommendationFeedback,
  removeWatchHistoryItem,
  removeWatchlistItem,
  toggleFavouriteItem,
  toggleFollowUser,
  updateProfileAndPreferences,
  upsertRecommendationFeedback,
  upsertUserRating,
  upsertWatchHistoryItem,
  upsertWatchlistItem,
} from './src/db/repository.ts';
import { APP_BRAND_NAME } from './src/lib/brand.ts';
import { fetchAniListHub, searchAniList } from './src/lib/providers/aniListProvider.ts';
import {
  discoverUnified,
  getHomeDashboard,
  getMediaDetailsByKey,
  getSimilarForKey,
  runRecommendationWizard,
  searchUnified,
} from './src/lib/providers/aggregator.ts';
import { isTmdbConfigured } from './src/lib/providers/tmdbProvider.ts';
import { isWatchmodeConfigured } from './src/lib/providers/watchmodeProvider.ts';
import { type AuthRequest, optionalAuth, requireAuth } from './src/middleware/auth.ts';
import type {
  MediaFormat,
  MediaMedium,
  MediaRegion,
  RatedHistorySignal,
  RecommendationFeedbackEntry,
  TasteSnapshot,
} from './src/types/media.ts';

const PORT = Number(process.env.PORT) || 3000;

const tasteSnapshotSchema = z
  .object({
    mediaKey: z.string().min(1).max(160),
    title: z.string().max(300).optional(),
    format: z
      .enum(['film', 'series', 'tv_short', 'ova', 'ona', 'special', 'music_video', 'unknown'])
      .optional(),
    medium: z
      .enum(['live_action', 'anime', 'other_animation', 'documentary', 'reality', 'mixed', 'unknown'])
      .optional(),
    region: z
      .enum([
        'US_HOLLYWOOD',
        'IN_BOLLYWOOD',
        'IN_SOUTH',
        'IN_REGIONAL',
        'KR',
        'JP',
        'CN',
        'TH',
        'EUROPE',
        'INTERNATIONAL',
        'UNKNOWN',
      ])
      .optional(),
    industry: z.string().max(80).optional(),
    industries: z.array(z.string().max(80)).max(12).optional(),
    genres: z.array(z.string().max(60)).max(20).optional(),
    moods: z.array(z.string().max(60)).max(15).optional(),
    originalLanguage: z.string().max(12).nullable().optional(),
    creators: z.array(z.string().max(120)).max(12).optional(),
    director: z.string().max(120).nullable().optional(),
    releaseYear: z.number().int().min(1880).max(2100).nullable().optional(),
  })
  .nullable()
  .optional();

const mediaSnapshotSchema = z.object({
  mediaKey: z.string().min(1).max(160),
  title: z.string().min(1).max(300),
  mediaType: z.string().min(1).max(40),
  industry: z.string().max(80).optional(),
  posterUrl: z.string().max(600).optional(),
  releaseYear: z.number().int().min(1880).max(2100).nullable().optional(),
  rating: z.number().min(0).max(10).nullable().optional(),
  ratingSource: z.string().max(40).optional(),
  genres: z.array(z.string().max(60)).max(20).optional(),
  status: z.string().max(40).optional(),
  tasteSnapshot: tasteSnapshotSchema,
});

const wizardSchema = z.object({
  contentType: z.enum(['movie', 'tv', 'anime', 'documentary', 'any']).default('any'),
  format: z
    .enum(['any', 'film', 'series', 'tv_short', 'ova', 'ona', 'special', 'music_video', 'unknown'])
    .optional(),
  medium: z
    .enum(['any', 'live_action', 'anime', 'other_animation', 'documentary', 'reality', 'mixed', 'unknown'])
    .optional(),
  industries: z.array(z.string()).default([]),
  regions: z
    .array(
      z.enum([
        'US_HOLLYWOOD',
        'IN_BOLLYWOOD',
        'IN_SOUTH',
        'IN_REGIONAL',
        'KR',
        'JP',
        'CN',
        'TH',
        'EUROPE',
        'INTERNATIONAL',
        'UNKNOWN',
      ])
    )
    .optional(),
  genres: z.array(z.string()).default([]),
  moods: z.array(z.string()).default([]),
  language: z.string().optional(),
  dubbingPreference: z.string().optional(),
  minRating: z.number().min(0).max(10).nullable().optional(),
  releasePeriod: z.enum(['any', 'classic', '2000s', '2010s', 'recent', 'upcoming']).optional(),
  yearFrom: z.number().int().min(1880).max(2100).nullable().optional(),
  yearTo: z.number().int().min(1880).max(2100).nullable().optional(),
  maxDuration: z.number().int().min(15).max(400).nullable().optional(),
  preferredStreamingService: z.string().optional(),
  region: z.string().max(10).optional(),
  excludeWatched: z.boolean().optional(),
  watchedKeys: z.array(z.string()).optional(),
  // Guest-only client-provided history signals (ignored for authenticated users in favor of DB records)
  guestRatedItems: z
    .array(
      z.object({
        mediaKey: z.string(),
        score: z.number().min(1).max(10),
        genres: z.array(z.string()).default([]),
        industry: z.string().default(''),
        region: z
          .enum([
            'US_HOLLYWOOD',
            'IN_BOLLYWOOD',
            'IN_SOUTH',
            'IN_REGIONAL',
            'KR',
            'JP',
            'CN',
            'TH',
            'EUROPE',
            'INTERNATIONAL',
            'UNKNOWN',
          ])
          .optional(),
        medium: z
          .enum(['live_action', 'anime', 'other_animation', 'documentary', 'reality', 'mixed', 'unknown'])
          .optional(),
        format: z
          .enum(['film', 'series', 'tv_short', 'ova', 'ona', 'special', 'music_video', 'unknown'])
          .optional(),
        originalLanguage: z.string().nullable().optional(),
        creators: z.array(z.string()).optional(),
        director: z.string().nullable().optional(),
        moods: z.array(z.string()).optional(),
      })
    )
    .max(200)
    .optional(),
  guestFavouriteSnapshots: z.array(tasteSnapshotSchema).max(200).optional(),
  guestWatchedSnapshots: z.array(tasteSnapshotSchema).max(200).optional(),
  guestWatchlistSnapshots: z.array(tasteSnapshotSchema).max(200).optional(),
  guestFeedback: z
    .array(
      z.object({
        mediaKey: z.string(),
        sentiment: z.enum(['more', 'less']),
        snapshot: tasteSnapshotSchema,
      })
    )
    .max(200)
    .optional(),
});

async function resolveProfileFromReq(req: AuthRequest) {
  if (!req.user) throw new Error('Unauthenticated');
  return getOrCreateProfile(
    req.user.uid,
    req.user.email || `${req.user.uid}@flickscape.user`,
    req.user.name,
    req.user.picture
  );
}

function buildTrustedTasteSignalsFromWorkspace(workspace: NonNullable<Awaited<ReturnType<typeof getFullUserWorkspace>>>) {
  const watchedKeys = workspace.watchHistory.map((h) => h.mediaKey);

  const userRatedItems: RatedHistorySignal[] = workspace.ratings.map((r) => {
    const snap = r.tasteSnapshot as TasteSnapshot | null;
    return {
      mediaKey: r.mediaKey,
      score: r.score,
      genres: snap?.genres || [],
      industry: snap?.industry || '',
      region: snap?.region,
      medium: snap?.medium,
      format: snap?.format,
      originalLanguage: snap?.originalLanguage ?? null,
      creators: snap?.creators,
      director: snap?.director ?? null,
      moods: snap?.moods,
    };
  });

  const favouriteSnapshots: TasteSnapshot[] = workspace.favourites.map((f) => {
    const snap = f.tasteSnapshot as TasteSnapshot | null;
    return (
      snap || {
        mediaKey: f.mediaKey,
        title: f.title,
        industry: f.industry,
        genres: Array.isArray(f.genres) ? f.genres : [],
        releaseYear: f.releaseYear,
      }
    );
  });

  const watchedSnapshots: TasteSnapshot[] = workspace.watchHistory.map((h) => {
    const snap = h.tasteSnapshot as TasteSnapshot | null;
    return (
      snap || {
        mediaKey: h.mediaKey,
        title: h.title,
        industry: h.industry,
        genres: Array.isArray(h.genres) ? h.genres : [],
        releaseYear: h.releaseYear,
      }
    );
  });

  const watchlistSnapshots: TasteSnapshot[] = workspace.watchlist.map((w) => {
    const snap = w.tasteSnapshot as TasteSnapshot | null;
    return (
      snap || {
        mediaKey: w.mediaKey,
        title: w.title,
        industry: w.industry,
        genres: Array.isArray(w.genres) ? w.genres : [],
        releaseYear: w.releaseYear,
      }
    );
  });

  const feedback: RecommendationFeedbackEntry[] = (workspace.feedback || []).map((fb) => ({
    mediaKey: fb.mediaKey,
    sentiment: fb.sentiment === 'less' ? 'less' : 'more',
    snapshot: (fb.tasteSnapshot as TasteSnapshot | null) || null,
  }));

  return {
    watchedKeys,
    userRatedItems,
    favouriteSnapshots,
    watchedSnapshots,
    watchlistSnapshots,
    feedback,
    preferredIndustries: workspace.preferences?.preferredIndustries || [],
    favoriteGenres: workspace.preferences?.favoriteGenres || [],
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & Provider Status
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      brand: APP_BRAND_NAME,
      providers: {
        tmdb: isTmdbConfigured(),
        anilist: true,
        tvmaze: true,
        watchmode: isWatchmodeConfigured(),
      },
    });
  });

  // Home Dashboard (honestly personalized only when authenticated user has taste profile)
  app.get('/api/home', optionalAuth, async (req: AuthRequest, res) => {
    try {
      let personalInput: Parameters<typeof getHomeDashboard>[0] = undefined;
      if (req.user) {
        const workspace = await getFullUserWorkspace(req.user.uid).catch(() => null);
        if (workspace) {
          const trusted = buildTrustedTasteSignalsFromWorkspace(workspace);
          personalInput = {
            industries: trusted.preferredIndustries,
            genres: trusted.favoriteGenres,
            watchedKeys: trusted.watchedKeys,
            userRatedItems: trusted.userRatedItems,
            favouriteSnapshots: trusted.favouriteSnapshots,
            watchedSnapshots: trusted.watchedSnapshots,
            watchlistSnapshots: trusted.watchlistSnapshots,
            feedback: trusted.feedback,
          };
        }
      }
      const data = await getHomeDashboard(personalInput);
      res.json(data);
    } catch (error) {
      console.error('Error loading home dashboard:', error);
      res.status(500).json({ error: 'Failed to load home discovery feed.' });
    }
  });

  // Global Search
  app.get('/api/search', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!q) return res.json({ items: [] });

      if (req.user && q.length >= 2) {
        const profile = await resolveProfileFromReq(req).catch(() => null);
        if (profile) await recordSearchQuery(profile.id, q);
      }

      const items = await searchUnified(q);
      res.json({ items });
    } catch (error) {
      console.error('Search failed:', error);
      res.status(500).json({ error: 'Search service encountered an error.' });
    }
  });

  // Discover with multi-facet independent filters
  app.get('/api/discover', async (req, res) => {
    try {
      const parseArr = (val: unknown) =>
        typeof val === 'string' && val.trim()
          ? val
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined;

      const mediaTypeParam = typeof req.query.mediaType === 'string' ? req.query.mediaType : 'all';
      const mediaType = ['all', 'movie', 'tv', 'anime', 'documentary'].includes(mediaTypeParam)
        ? (mediaTypeParam as 'all' | 'movie' | 'tv' | 'anime' | 'documentary')
        : 'all';

      const formatParam = typeof req.query.format === 'string' ? req.query.format : 'all';
      const validFormats = ['all', 'film', 'series', 'tv_short', 'ova', 'ona', 'special', 'music_video'];
      const format = validFormats.includes(formatParam)
        ? (formatParam as 'all' | MediaFormat)
        : undefined;

      const mediumParam = typeof req.query.medium === 'string' ? req.query.medium : 'all';
      const validMediums = ['all', 'live_action', 'anime', 'other_animation', 'documentary', 'reality'];
      const medium = validMediums.includes(mediumParam)
        ? (mediumParam as 'all' | MediaMedium)
        : undefined;

      const regions = parseArr(req.query.regions) as MediaRegion[] | undefined;

      const sortParam = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'popularity';
      const sortBy = ['popularity', 'rating', 'recent'].includes(sortParam)
        ? (sortParam as 'popularity' | 'rating' | 'recent')
        : 'popularity';

      const result = await discoverUnified({
        query: typeof req.query.query === 'string' ? req.query.query : undefined,
        mediaType,
        format,
        medium,
        regions,
        industries: parseArr(req.query.industries),
        genres: parseArr(req.query.genres),
        language: typeof req.query.language === 'string' ? req.query.language : undefined,
        country: typeof req.query.country === 'string' ? req.query.country : undefined,
        yearFrom: req.query.yearFrom ? Number(req.query.yearFrom) : undefined,
        yearTo: req.query.yearTo ? Number(req.query.yearTo) : undefined,
        minRating: req.query.minRating ? Number(req.query.minRating) : undefined,
        maxRuntime: req.query.maxRuntime ? Number(req.query.maxRuntime) : undefined,
        provider: typeof req.query.provider === 'string' ? req.query.provider : undefined,
        dubbing: typeof req.query.dubbing === 'string' ? req.query.dubbing : undefined,
        sortBy,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 24,
      });

      res.json(result);
    } catch (error) {
      console.error('Discover failed:', error);
      res.status(500).json({ error: 'Failed to load discovery catalog.' });
    }
  });

  // Anime Hub (with full AniList format buckets)
  app.get('/api/anime', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
      const format = typeof req.query.format === 'string' ? req.query.format.trim() : '';
      const [hub, searchResults] = await Promise.all([
        fetchAniListHub(),
        q || genre || format
          ? searchAniList(q, genre || undefined, format || undefined)
          : Promise.resolve([]),
      ]);
      res.json({ hub, searchResults });
    } catch (error) {
      console.error('Anime hub failed:', error);
      res.status(500).json({ error: 'Failed to load AniList anime catalog.' });
    }
  });

  // Content Details + Public Community Reviews
  app.get('/api/media/:key', async (req, res) => {
    try {
      const key = decodeURIComponent(req.params.key);
      const region = typeof req.query.region === 'string' ? req.query.region.toUpperCase() : 'IN';
      const [item, publicReviews] = await Promise.all([
        getMediaDetailsByKey(key, region),
        getPublicReviewsForMedia(key).catch(() => []),
      ]);

      if (!item) {
        return res.status(404).json({ error: 'Title not found.' });
      }
      res.json({ item, reviews: publicReviews });
    } catch (error) {
      console.error('Media detail failed:', error);
      res.status(500).json({ error: 'Failed to load title details.' });
    }
  });

  // Similar Movies & Shows
  app.get('/api/similar/:key', async (req, res) => {
    try {
      const key = decodeURIComponent(req.params.key);
      const result = await getSimilarForKey(key);
      if (!result) {
        return res.status(404).json({ error: 'Reference title not found.' });
      }
      res.json(result);
    } catch (error) {
      console.error('Similar lookup failed:', error);
      res.status(500).json({ error: 'Failed to compute similar titles.' });
    }
  });

  // Smart Recommendation Engine (uses trusted PostgreSQL history for signed-in users, guest signals for guests)
  app.post('/api/recommendations', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = wizardSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid recommendation preferences.' });
      }

      const input = parsed.data;
      let watchedKeys = input.watchedKeys || [];
      let userRatedItems: RatedHistorySignal[] = [];
      let favouriteSnapshots: TasteSnapshot[] = [];
      let watchedSnapshots: TasteSnapshot[] = [];
      let watchlistSnapshots: TasteSnapshot[] = [];
      let feedback: RecommendationFeedbackEntry[] = [];

      if (req.user) {
        // Server-side trusted DB history for authenticated users (ignore spoofed client ratings)
        const workspace = await getFullUserWorkspace(req.user.uid).catch(() => null);
        if (workspace) {
          const trusted = buildTrustedTasteSignalsFromWorkspace(workspace);
          watchedKeys = Array.from(new Set([...watchedKeys, ...trusted.watchedKeys]));
          userRatedItems = trusted.userRatedItems;
          favouriteSnapshots = trusted.favouriteSnapshots;
          watchedSnapshots = trusted.watchedSnapshots;
          watchlistSnapshots = trusted.watchlistSnapshots;
          feedback = trusted.feedback;
        }
      } else {
        // Guest mode uses validated local signals
        userRatedItems = (input.guestRatedItems || []) as RatedHistorySignal[];
        favouriteSnapshots = (input.guestFavouriteSnapshots || []).filter(
          (s): s is TasteSnapshot => Boolean(s)
        );
        watchedSnapshots = (input.guestWatchedSnapshots || []).filter(
          (s): s is TasteSnapshot => Boolean(s)
        );
        watchlistSnapshots = (input.guestWatchlistSnapshots || []).filter(
          (s): s is TasteSnapshot => Boolean(s)
        );
        feedback = (input.guestFeedback || []).map((f) => ({
          mediaKey: f.mediaKey,
          sentiment: f.sentiment,
          snapshot: (f.snapshot as TasteSnapshot | null) || null,
        }));
      }

      const response = await runRecommendationWizard({
        ...input,
        watchedKeys,
        userRatedItems,
        favouriteSnapshots,
        watchedSnapshots,
        watchlistSnapshots,
        feedback,
      });

      res.json({
        recommendations: response.results,
        meta: {
          isPersonalized: response.isPersonalized,
          coldStart: response.coldStart,
          tasteSignalCount: response.tasteSignalCount,
          appliedHardFilters: response.appliedHardFilters,
          appliedSoftPreferences: response.appliedSoftPreferences,
        },
      });
    } catch (error) {
      console.error('Recommendation wizard failed:', error);
      res.status(500).json({ error: 'Failed to generate recommendations.' });
    }
  });

  // Public Shared Custom List
  app.get('/api/lists/public/:slug', async (req, res) => {
    try {
      const list = await getPublicListBySlug(req.params.slug);
      if (!list) return res.status(404).json({ error: 'Shared list not found.' });
      res.json({ list });
    } catch (error) {
      console.error('Public list fetch failed:', error);
      res.status(500).json({ error: 'Failed to load shared list.' });
    }
  });

  // Authenticated User Workspace Routes
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveProfileFromReq(req);
      const workspace = await getFullUserWorkspace(req.user!.uid);
      res.json(workspace);
    } catch (error) {
      console.error('Failed to fetch user workspace:', error);
      res.status(500).json({ error: 'Failed to load user workspace.' });
    }
  });

  app.put('/api/me/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const schema = z.object({
        displayName: z.string().min(1).max(80).optional(),
        bio: z.string().max(300).optional(),
        defaultRegion: z.string().min(2).max(5).optional(),
        isPublic: z.boolean().optional(),
        preferredIndustries: z.array(z.string().max(50)).max(20).optional(),
        favoriteGenres: z.array(z.string().max(50)).max(25).optional(),
        preferredLanguages: z.array(z.string().max(10)).max(15).optional(),
        dubbingPreference: z.string().max(30).optional(),
        minRating: z.number().min(0).max(10).optional(),
        excludeWatched: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid profile payload.' });

      await updateProfileAndPreferences(profile.id, parsed.data);
      const updated = await getFullUserWorkspace(req.user!.uid);
      res.json(updated);
    } catch (error) {
      console.error('Profile update failed:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  app.post('/api/me/watchlist', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const parsed = mediaSnapshotSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid watchlist item.' });
      const row = await upsertWatchlistItem(profile.id, parsed.data);
      res.json({ item: row });
    } catch (error) {
      console.error('Watchlist add failed:', error);
      res.status(500).json({ error: 'Failed to save to watchlist.' });
    }
  });

  app.delete('/api/me/watchlist/:key', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      await removeWatchlistItem(profile.id, decodeURIComponent(req.params.key));
      res.json({ ok: true });
    } catch (error) {
      console.error('Watchlist delete failed:', error);
      res.status(500).json({ error: 'Failed to remove from watchlist.' });
    }
  });

  app.post('/api/me/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const parsed = mediaSnapshotSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid watch history item.' });
      const row = await upsertWatchHistoryItem(profile.id, parsed.data);
      res.json({ item: row });
    } catch (error) {
      console.error('Watch history add failed:', error);
      res.status(500).json({ error: 'Failed to update watch history.' });
    }
  });

  app.delete('/api/me/history/:key', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      await removeWatchHistoryItem(profile.id, decodeURIComponent(req.params.key));
      res.json({ ok: true });
    } catch (error) {
      console.error('Watch history delete failed:', error);
      res.status(500).json({ error: 'Failed to remove from watch history.' });
    }
  });

  app.post('/api/me/favourites/toggle', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const parsed = mediaSnapshotSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid favourite payload.' });
      const result = await toggleFavouriteItem(profile.id, parsed.data);
      res.json(result);
    } catch (error) {
      console.error('Favourite toggle failed:', error);
      res.status(500).json({ error: 'Failed to update favourite.' });
    }
  });

  app.post('/api/me/ratings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const schema = z.object({
        mediaKey: z.string().min(1),
        title: z.string().min(1),
        mediaType: z.string().min(1),
        posterUrl: z.string().optional(),
        score: z.number().min(1).max(10),
        tasteSnapshot: tasteSnapshotSchema,
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid rating.' });
      const row = await upsertUserRating(profile.id, parsed.data);
      res.json({ rating: row });
    } catch (error) {
      console.error('Rating save failed:', error);
      res.status(500).json({ error: 'Failed to save rating.' });
    }
  });

  app.post('/api/me/feedback', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const schema = z.object({
        mediaKey: z.string().min(1).max(160),
        sentiment: z.enum(['more', 'less']),
        tasteSnapshot: tasteSnapshotSchema,
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid feedback payload.' });
      const row = await upsertRecommendationFeedback(profile.id, parsed.data);
      res.json({ feedback: row });
    } catch (error) {
      console.error('Feedback save failed:', error);
      res.status(500).json({ error: 'Failed to save recommendation feedback.' });
    }
  });

  app.delete('/api/me/feedback/:key', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      await removeRecommendationFeedback(profile.id, decodeURIComponent(req.params.key));
      res.json({ ok: true });
    } catch (error) {
      console.error('Feedback delete failed:', error);
      res.status(500).json({ error: 'Failed to clear feedback.' });
    }
  });

  app.post('/api/me/lists', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const schema = z.object({
        name: z.string().min(1).max(80),
        description: z.string().max(240).optional(),
        isPublic: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid list name.' });
      const list = await createCustomList(profile.id, parsed.data);
      res.json({ list });
    } catch (error) {
      console.error('Custom list create failed:', error);
      res.status(500).json({ error: 'Failed to create custom list.' });
    }
  });

  app.delete('/api/me/lists/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      await deleteCustomList(profile.id, Number(req.params.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Custom list delete failed:', error);
      res.status(500).json({ error: 'Failed to delete custom list.' });
    }
  });

  app.post('/api/me/lists/:id/items', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const parsed = mediaSnapshotSchema
        .extend({ note: z.string().max(200).optional() })
        .safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid list item.' });
      const item = await addCustomListItem(profile.id, Number(req.params.id), parsed.data);
      res.json({ item });
    } catch (error) {
      console.error('Add item to custom list failed:', error);
      res.status(500).json({ error: 'Failed to add item to list.' });
    }
  });

  app.delete('/api/me/lists/:id/items/:key', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      await removeCustomListItem(
        profile.id,
        Number(req.params.id),
        decodeURIComponent(req.params.key)
      );
      res.json({ ok: true });
    } catch (error) {
      console.error('Remove item from custom list failed:', error);
      res.status(500).json({ error: 'Failed to remove item from list.' });
    }
  });

  app.post('/api/media/:key/reviews', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const schema = z.object({
        headline: z.string().min(2).max(120),
        body: z.string().min(5).max(2000),
        score: z.number().min(1).max(10).optional(),
        isPublic: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success)
        return res.status(400).json({ error: 'Please provide a headline and review text.' });
      const review = await createReview(profile.id, profile.displayName, {
        mediaKey: decodeURIComponent(req.params.key),
        ...parsed.data,
      });
      res.json({ review });
    } catch (error) {
      console.error('Review submission failed:', error);
      res.status(500).json({ error: 'Failed to publish review.' });
    }
  });

  app.post('/api/users/:id/follow', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileFromReq(req);
      const result = await toggleFollowUser(profile.id, Number(req.params.id));
      res.json(result);
    } catch (error) {
      console.error('Follow failed:', error);
      res.status(500).json({ error: 'Failed to update follow status.' });
    }
  });

  // Vite Dev Middleware or Production Static Assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
      plugins: [
        {
          name: 'flickscape-disable-hmr-ws',
          enforce: 'post',
          transform(code: string, id: string) {
            if (id.includes('vite/dist/client/client.mjs')) {
              return code
                .replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled */'
                )
                .replace(
                  'setupForwardConsoleHandler(transport, forwardConsole);',
                  '/* console forward disabled */'
                );
            }
          },
        },
      ],
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${APP_BRAND_NAME} server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error(`Failed to start ${APP_BRAND_NAME} server:`, err);
  process.exit(1);
});
