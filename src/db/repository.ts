import { and, desc, eq } from 'drizzle-orm';
import type { TasteSnapshot } from '../types/media.ts';
import { normalizeWatchlistStatus } from '../lib/classification.ts';
import { db } from './index.ts';
import {
  customListItems,
  customLists,
  favourites,
  follows,
  profiles,
  recommendationFeedback,
  reviews,
  searchHistory,
  userPreferences,
  userRatings,
  watchHistory,
  watchlists,
} from './schema.ts';

export async function getOrCreateProfile(
  uid: string,
  email: string,
  displayName?: string,
  avatarUrl?: string
) {
  try {
    const existing = await db.select().from(profiles).where(eq(profiles.uid, uid)).limit(1);
    if (existing.length > 0) {
      const profile = existing[0];
      const prefs = await db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.userId, profile.id))
        .limit(1);
      if (prefs.length === 0) {
        await db.insert(userPreferences).values({ userId: profile.id }).onConflictDoNothing();
      }
      return profile;
    }

    const inserted = await db
      .insert(profiles)
      .values({
        uid,
        email,
        displayName: displayName || email.split('@')[0] || 'Story Explorer',
        avatarUrl: avatarUrl || '',
        defaultRegion: 'IN',
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    const profile = inserted[0];
    await db.insert(userPreferences).values({ userId: profile.id }).onConflictDoNothing();
    return profile;
  } catch (error) {
    console.error('Database error in getOrCreateProfile:', error);
    throw new Error('Unable to load or create user profile.', { cause: error });
  }
}

export async function getFullUserWorkspace(uid: string) {
  try {
    const profileRows = await db.select().from(profiles).where(eq(profiles.uid, uid)).limit(1);
    if (!profileRows.length) return null;
    const profile = profileRows[0];

    const [
      prefsRows,
      watchlistRows,
      historyRows,
      favouriteRows,
      ratingRows,
      feedbackRows,
      listRows,
      recentSearches,
    ] = await Promise.all([
      db.select().from(userPreferences).where(eq(userPreferences.userId, profile.id)).limit(1),
      db
        .select()
        .from(watchlists)
        .where(eq(watchlists.userId, profile.id))
        .orderBy(desc(watchlists.addedAt)),
      db
        .select()
        .from(watchHistory)
        .where(eq(watchHistory.userId, profile.id))
        .orderBy(desc(watchHistory.watchedAt)),
      db
        .select()
        .from(favourites)
        .where(eq(favourites.userId, profile.id))
        .orderBy(desc(favourites.createdAt)),
      db
        .select()
        .from(userRatings)
        .where(eq(userRatings.userId, profile.id))
        .orderBy(desc(userRatings.updatedAt)),
      db
        .select()
        .from(recommendationFeedback)
        .where(eq(recommendationFeedback.userId, profile.id))
        .orderBy(desc(recommendationFeedback.updatedAt)),
      db
        .select()
        .from(customLists)
        .where(eq(customLists.userId, profile.id))
        .orderBy(desc(customLists.createdAt)),
      db
        .select()
        .from(searchHistory)
        .where(eq(searchHistory.userId, profile.id))
        .orderBy(desc(searchHistory.createdAt))
        .limit(12),
    ]);

    const listIds = listRows.map((l) => l.id);
    const itemsByList: Record<number, (typeof customListItems.$inferSelect)[]> = {};
    if (listIds.length > 0) {
      const allItems = await db.select().from(customListItems);
      for (const item of allItems) {
        if (listIds.includes(item.listId)) {
          itemsByList[item.listId] = itemsByList[item.listId] || [];
          itemsByList[item.listId].push(item);
        }
      }
    }

    return {
      profile,
      preferences: prefsRows[0] || {
        preferredIndustries: [],
        favoriteGenres: [],
        preferredLanguages: ['en', 'hi'],
        dubbingPreference: 'any',
        minRating: 0,
        excludeWatched: true,
      },
      watchlist: watchlistRows.map((w) => ({
        ...w,
        status: normalizeWatchlistStatus(w.status),
      })),
      watchHistory: historyRows,
      favourites: favouriteRows,
      ratings: ratingRows,
      feedback: feedbackRows,
      customLists: listRows.map((l) => ({
        ...l,
        items: itemsByList[l.id] || [],
      })),
      searchHistory: recentSearches,
    };
  } catch (error) {
    console.error('Database error in getFullUserWorkspace:', error);
    throw new Error('Unable to load workspace data.', { cause: error });
  }
}

export async function updateProfileAndPreferences(
  userId: number,
  data: {
    displayName?: string;
    bio?: string;
    defaultRegion?: string;
    isPublic?: boolean;
    preferredIndustries?: string[];
    favoriteGenres?: string[];
    preferredLanguages?: string[];
    dubbingPreference?: string;
    minRating?: number;
    excludeWatched?: boolean;
  }
) {
  try {
    if (
      data.displayName !== undefined ||
      data.bio !== undefined ||
      data.defaultRegion !== undefined ||
      data.isPublic !== undefined
    ) {
      await db
        .update(profiles)
        .set({
          ...(data.displayName !== undefined ? { displayName: data.displayName } : {}),
          ...(data.bio !== undefined ? { bio: data.bio } : {}),
          ...(data.defaultRegion !== undefined ? { defaultRegion: data.defaultRegion } : {}),
          ...(data.isPublic !== undefined ? { isPublic: data.isPublic } : {}),
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, userId));
    }

    if (
      data.preferredIndustries !== undefined ||
      data.favoriteGenres !== undefined ||
      data.preferredLanguages !== undefined ||
      data.dubbingPreference !== undefined ||
      data.minRating !== undefined ||
      data.excludeWatched !== undefined
    ) {
      await db
        .insert(userPreferences)
        .values({
          userId,
          preferredIndustries: data.preferredIndustries ?? [],
          favoriteGenres: data.favoriteGenres ?? [],
          preferredLanguages: data.preferredLanguages ?? ['en', 'hi'],
          dubbingPreference: data.dubbingPreference ?? 'any',
          minRating: data.minRating ?? 0,
          excludeWatched: data.excludeWatched ?? true,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: userPreferences.userId,
          set: {
            ...(data.preferredIndustries !== undefined
              ? { preferredIndustries: data.preferredIndustries }
              : {}),
            ...(data.favoriteGenres !== undefined ? { favoriteGenres: data.favoriteGenres } : {}),
            ...(data.preferredLanguages !== undefined
              ? { preferredLanguages: data.preferredLanguages }
              : {}),
            ...(data.dubbingPreference !== undefined
              ? { dubbingPreference: data.dubbingPreference }
              : {}),
            ...(data.minRating !== undefined ? { minRating: data.minRating } : {}),
            ...(data.excludeWatched !== undefined ? { excludeWatched: data.excludeWatched } : {}),
            updatedAt: new Date(),
          },
        });
    }
  } catch (error) {
    console.error('Database error in updateProfileAndPreferences:', error);
    throw new Error('Failed to save profile preferences.', { cause: error });
  }
}

export interface MediaSnapshotInput {
  mediaKey: string;
  title: string;
  mediaType: string;
  industry?: string;
  posterUrl?: string;
  releaseYear?: number | null;
  rating?: number | null;
  ratingSource?: string;
  genres?: string[];
  status?: string;
  tasteSnapshot?: TasteSnapshot | null;
}

export async function upsertWatchlistItem(userId: number, item: MediaSnapshotInput) {
  try {
    const normalizedStatus = normalizeWatchlistStatus(item.status);
    const rows = await db
      .insert(watchlists)
      .values({
        userId,
        mediaKey: item.mediaKey,
        title: item.title,
        mediaType: item.mediaType,
        industry: item.industry || 'Global',
        posterUrl: item.posterUrl || '',
        releaseYear: item.releaseYear ?? null,
        rating: item.rating ?? null,
        ratingSource: item.ratingSource || 'TMDB',
        genres: item.genres ?? [],
        status: normalizedStatus,
        tasteSnapshot: item.tasteSnapshot ?? null,
      })
      .onConflictDoUpdate({
        target: [watchlists.userId, watchlists.mediaKey],
        set: {
          status: normalizedStatus,
          title: item.title,
          posterUrl: item.posterUrl || '',
          rating: item.rating ?? null,
          ...(item.tasteSnapshot ? { tasteSnapshot: item.tasteSnapshot } : {}),
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in upsertWatchlistItem:', error);
    throw new Error('Failed to update watchlist.', { cause: error });
  }
}

export async function removeWatchlistItem(userId: number, mediaKey: string) {
  try {
    await db
      .delete(watchlists)
      .where(and(eq(watchlists.userId, userId), eq(watchlists.mediaKey, mediaKey)));
  } catch (error) {
    console.error('Database error in removeWatchlistItem:', error);
    throw new Error('Failed to remove item from watchlist.', { cause: error });
  }
}

export async function upsertWatchHistoryItem(userId: number, item: MediaSnapshotInput) {
  try {
    const rows = await db
      .insert(watchHistory)
      .values({
        userId,
        mediaKey: item.mediaKey,
        title: item.title,
        mediaType: item.mediaType,
        industry: item.industry || 'Global',
        posterUrl: item.posterUrl || '',
        releaseYear: item.releaseYear ?? null,
        rating: item.rating ?? null,
        ratingSource: item.ratingSource || 'TMDB',
        genres: item.genres ?? [],
        tasteSnapshot: item.tasteSnapshot ?? null,
      })
      .onConflictDoUpdate({
        target: [watchHistory.userId, watchHistory.mediaKey],
        set: {
          watchedAt: new Date(),
          ...(item.tasteSnapshot ? { tasteSnapshot: item.tasteSnapshot } : {}),
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in upsertWatchHistoryItem:', error);
    throw new Error('Failed to update watch history.', { cause: error });
  }
}

export async function removeWatchHistoryItem(userId: number, mediaKey: string) {
  try {
    await db
      .delete(watchHistory)
      .where(and(eq(watchHistory.userId, userId), eq(watchHistory.mediaKey, mediaKey)));
  } catch (error) {
    console.error('Database error in removeWatchHistoryItem:', error);
    throw new Error('Failed to remove item from watch history.', { cause: error });
  }
}

export async function toggleFavouriteItem(userId: number, item: MediaSnapshotInput) {
  try {
    const existing = await db
      .select()
      .from(favourites)
      .where(and(eq(favourites.userId, userId), eq(favourites.mediaKey, item.mediaKey)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(favourites).where(eq(favourites.id, existing[0].id));
      return { favourited: false };
    }

    await db.insert(favourites).values({
      userId,
      mediaKey: item.mediaKey,
      title: item.title,
      mediaType: item.mediaType,
      industry: item.industry || 'Global',
      posterUrl: item.posterUrl || '',
      releaseYear: item.releaseYear ?? null,
      rating: item.rating ?? null,
      ratingSource: item.ratingSource || 'TMDB',
      genres: item.genres ?? [],
      tasteSnapshot: item.tasteSnapshot ?? null,
    });
    return { favourited: true };
  } catch (error) {
    console.error('Database error in toggleFavouriteItem:', error);
    throw new Error('Failed to toggle favourite.', { cause: error });
  }
}

export async function upsertUserRating(
  userId: number,
  input: {
    mediaKey: string;
    title: string;
    mediaType: string;
    posterUrl?: string;
    score: number;
    tasteSnapshot?: TasteSnapshot | null;
  }
) {
  try {
    const rows = await db
      .insert(userRatings)
      .values({
        userId,
        mediaKey: input.mediaKey,
        title: input.title,
        mediaType: input.mediaType,
        posterUrl: input.posterUrl || '',
        score: input.score,
        tasteSnapshot: input.tasteSnapshot ?? null,
      })
      .onConflictDoUpdate({
        target: [userRatings.userId, userRatings.mediaKey],
        set: {
          score: input.score,
          ...(input.tasteSnapshot ? { tasteSnapshot: input.tasteSnapshot } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in upsertUserRating:', error);
    throw new Error('Failed to save rating.', { cause: error });
  }
}

export async function upsertRecommendationFeedback(
  userId: number,
  input: {
    mediaKey: string;
    sentiment: 'more' | 'less';
    tasteSnapshot?: TasteSnapshot | null;
  }
) {
  try {
    const rows = await db
      .insert(recommendationFeedback)
      .values({
        userId,
        mediaKey: input.mediaKey,
        sentiment: input.sentiment,
        tasteSnapshot: input.tasteSnapshot ?? null,
      })
      .onConflictDoUpdate({
        target: [recommendationFeedback.userId, recommendationFeedback.mediaKey],
        set: {
          sentiment: input.sentiment,
          ...(input.tasteSnapshot ? { tasteSnapshot: input.tasteSnapshot } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in upsertRecommendationFeedback:', error);
    throw new Error('Failed to save feedback.', { cause: error });
  }
}

export async function removeRecommendationFeedback(userId: number, mediaKey: string) {
  try {
    await db
      .delete(recommendationFeedback)
      .where(
        and(
          eq(recommendationFeedback.userId, userId),
          eq(recommendationFeedback.mediaKey, mediaKey)
        )
      );
  } catch (error) {
    console.error('Database error in removeRecommendationFeedback:', error);
    throw new Error('Failed to remove feedback.', { cause: error });
  }
}

export async function createCustomList(
  userId: number,
  input: { name: string; description?: string; isPublic?: boolean }
) {
  try {
    const slugBase = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    const shareSlug = `${slugBase || 'list'}-${Math.random().toString(36).slice(2, 8)}`;

    const rows = await db
      .insert(customLists)
      .values({
        userId,
        name: input.name,
        description: input.description || '',
        isPublic: input.isPublic ?? false,
        shareSlug,
      })
      .returning();
    return { ...rows[0], items: [] };
  } catch (error) {
    console.error('Database error in createCustomList:', error);
    throw new Error('Failed to create custom list.', { cause: error });
  }
}

export async function addCustomListItem(
  userId: number,
  listId: number,
  item: MediaSnapshotInput & { note?: string }
) {
  try {
    const listRows = await db
      .select()
      .from(customLists)
      .where(and(eq(customLists.id, listId), eq(customLists.userId, userId)))
      .limit(1);

    if (!listRows.length) {
      throw new Error('Custom list not found or unauthorized.');
    }

    const rows = await db
      .insert(customListItems)
      .values({
        listId,
        mediaKey: item.mediaKey,
        title: item.title,
        mediaType: item.mediaType,
        industry: item.industry || 'Global',
        posterUrl: item.posterUrl || '',
        releaseYear: item.releaseYear ?? null,
        rating: item.rating ?? null,
        ratingSource: item.ratingSource || 'TMDB',
        note: item.note || '',
      })
      .onConflictDoUpdate({
        target: [customListItems.listId, customListItems.mediaKey],
        set: { note: item.note || '' },
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in addCustomListItem:', error);
    throw new Error('Failed to add item to custom list.', { cause: error });
  }
}

export async function removeCustomListItem(userId: number, listId: number, mediaKey: string) {
  try {
    const listRows = await db
      .select()
      .from(customLists)
      .where(and(eq(customLists.id, listId), eq(customLists.userId, userId)))
      .limit(1);

    if (!listRows.length) {
      throw new Error('Custom list not found or unauthorized.');
    }

    await db
      .delete(customListItems)
      .where(and(eq(customListItems.listId, listId), eq(customListItems.mediaKey, mediaKey)));
  } catch (error) {
    console.error('Database error in removeCustomListItem:', error);
    throw new Error('Failed to remove item from custom list.', { cause: error });
  }
}

export async function deleteCustomList(userId: number, listId: number) {
  try {
    await db
      .delete(customLists)
      .where(and(eq(customLists.id, listId), eq(customLists.userId, userId)));
  } catch (error) {
    console.error('Database error in deleteCustomList:', error);
    throw new Error('Failed to delete custom list.', { cause: error });
  }
}

export async function getPublicReviewsForMedia(mediaKey: string) {
  try {
    return await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.mediaKey, mediaKey), eq(reviews.isPublic, true)))
      .orderBy(desc(reviews.createdAt))
      .limit(20);
  } catch (error) {
    console.error('Database error in getPublicReviewsForMedia:', error);
    throw new Error('Failed to load community reviews.', { cause: error });
  }
}

export async function createReview(
  userId: number,
  authorName: string,
  input: { mediaKey: string; headline: string; body: string; score?: number; isPublic?: boolean }
) {
  try {
    const rows = await db
      .insert(reviews)
      .values({
        userId,
        mediaKey: input.mediaKey,
        authorName,
        headline: input.headline,
        body: input.body,
        score: input.score ?? null,
        isPublic: input.isPublic ?? true,
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in createReview:', error);
    throw new Error('Failed to publish review.', { cause: error });
  }
}

export async function recordSearchQuery(userId: number, query: string) {
  try {
    await db.insert(searchHistory).values({
      userId,
      query: query.trim().slice(0, 120),
    });
  } catch (error) {
    console.error('Database error in recordSearchQuery:', error);
  }
}

export async function getPublicListBySlug(shareSlug: string) {
  try {
    const listRows = await db
      .select()
      .from(customLists)
      .where(and(eq(customLists.shareSlug, shareSlug), eq(customLists.isPublic, true)))
      .limit(1);
    if (!listRows.length) return null;
    const list = listRows[0];
    const items = await db
      .select()
      .from(customListItems)
      .where(eq(customListItems.listId, list.id));
    const owner = await db
      .select({ displayName: profiles.displayName, bio: profiles.bio })
      .from(profiles)
      .where(eq(profiles.id, list.userId))
      .limit(1);
    return { ...list, owner: owner[0] ?? null, items };
  } catch (error) {
    console.error('Database error in getPublicListBySlug:', error);
    throw new Error('Failed to load shared list.', { cause: error });
  }
}

export async function toggleFollowUser(followerId: number, followingId: number) {
  try {
    if (followerId === followingId) return { following: false };
    const existing = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)))
      .limit(1);
    if (existing.length > 0) {
      await db.delete(follows).where(eq(follows.id, existing[0].id));
      return { following: false };
    }
    await db.insert(follows).values({ followerId, followingId });
    return { following: true };
  } catch (error) {
    console.error('Database error in toggleFollowUser:', error);
    throw new Error('Failed to update follow status.', { cause: error });
  }
}
