import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import type { TasteSnapshot } from '../types/media';

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Cinema Explorer'),
  bio: text('bio').notNull().default(''),
  avatarUrl: text('avatar_url').notNull().default(''),
  defaultRegion: text('default_region').notNull().default('IN'),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userPreferences = pgTable('user_preferences', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  preferredIndustries: jsonb('preferred_industries').$type<string[]>().notNull().default([]),
  favoriteGenres: jsonb('favorite_genres').$type<string[]>().notNull().default([]),
  preferredLanguages: jsonb('preferred_languages').$type<string[]>().notNull().default(['en', 'hi']),
  dubbingPreference: text('dubbing_preference').notNull().default('any'),
  minRating: real('min_rating').notNull().default(0),
  excludeWatched: boolean('exclude_watched').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const watchlists = pgTable(
  'watchlists',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    mediaKey: text('media_key').notNull(),
    title: text('title').notNull(),
    mediaType: text('media_type').notNull(),
    industry: text('industry').notNull().default('Global'),
    posterUrl: text('poster_url').notNull().default(''),
    releaseYear: integer('release_year'),
    rating: real('rating'),
    ratingSource: text('rating_source').notNull().default('TMDB'),
    genres: jsonb('genres').$type<string[]>().notNull().default([]),
    status: text('status').notNull().default('plan_to_watch'),
    tasteSnapshot: jsonb('taste_snapshot').$type<TasteSnapshot | null>(),
    addedAt: timestamp('added_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('watchlists_user_media_idx').on(table.userId, table.mediaKey)]
);

export const watchHistory = pgTable(
  'watch_history',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    mediaKey: text('media_key').notNull(),
    title: text('title').notNull(),
    mediaType: text('media_type').notNull(),
    industry: text('industry').notNull().default('Global'),
    posterUrl: text('poster_url').notNull().default(''),
    releaseYear: integer('release_year'),
    rating: real('rating'),
    ratingSource: text('rating_source').notNull().default('TMDB'),
    genres: jsonb('genres').$type<string[]>().notNull().default([]),
    tasteSnapshot: jsonb('taste_snapshot').$type<TasteSnapshot | null>(),
    watchedAt: timestamp('watched_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('watch_history_user_media_idx').on(table.userId, table.mediaKey)]
);

export const favourites = pgTable(
  'favourites',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    mediaKey: text('media_key').notNull(),
    title: text('title').notNull(),
    mediaType: text('media_type').notNull(),
    industry: text('industry').notNull().default('Global'),
    posterUrl: text('poster_url').notNull().default(''),
    releaseYear: integer('release_year'),
    rating: real('rating'),
    ratingSource: text('rating_source').notNull().default('TMDB'),
    genres: jsonb('genres').$type<string[]>().notNull().default([]),
    tasteSnapshot: jsonb('taste_snapshot').$type<TasteSnapshot | null>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('favourites_user_media_idx').on(table.userId, table.mediaKey)]
);

export const userRatings = pgTable(
  'user_ratings',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    mediaKey: text('media_key').notNull(),
    title: text('title').notNull(),
    mediaType: text('media_type').notNull(),
    posterUrl: text('poster_url').notNull().default(''),
    score: real('score').notNull(),
    tasteSnapshot: jsonb('taste_snapshot').$type<TasteSnapshot | null>(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_ratings_user_media_idx').on(table.userId, table.mediaKey)]
);

export const recommendationFeedback = pgTable(
  'recommendation_feedback',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    mediaKey: text('media_key').notNull(),
    sentiment: text('sentiment').notNull(),
    tasteSnapshot: jsonb('taste_snapshot').$type<TasteSnapshot | null>(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('rec_feedback_user_media_idx').on(table.userId, table.mediaKey)]
);

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  mediaKey: text('media_key').notNull(),
  authorName: text('author_name').notNull(),
  headline: text('headline').notNull(),
  body: text('body').notNull(),
  score: real('score'),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customLists = pgTable('custom_lists', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  isPublic: boolean('is_public').notNull().default(false),
  shareSlug: text('share_slug').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customListItems = pgTable(
  'custom_list_items',
  {
    id: serial('id').primaryKey(),
    listId: integer('list_id')
      .references(() => customLists.id, { onDelete: 'cascade' })
      .notNull(),
    mediaKey: text('media_key').notNull(),
    title: text('title').notNull(),
    mediaType: text('media_type').notNull(),
    industry: text('industry').notNull().default('Global'),
    posterUrl: text('poster_url').notNull().default(''),
    releaseYear: integer('release_year'),
    rating: real('rating'),
    ratingSource: text('rating_source').notNull().default('TMDB'),
    note: text('note').notNull().default(''),
    addedAt: timestamp('added_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('custom_list_items_list_media_idx').on(table.listId, table.mediaKey)]
);

export const searchHistory = pgTable('search_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  query: text('query').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const follows = pgTable(
  'follows',
  {
    id: serial('id').primaryKey(),
    followerId: integer('follower_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    followingId: integer('following_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('follows_pair_idx').on(table.followerId, table.followingId)]
);

export const profilesRelations = relations(profiles, ({ one, many }) => ({
  preferences: one(userPreferences, {
    fields: [profiles.id],
    references: [userPreferences.userId],
  }),
  watchlists: many(watchlists),
  watchHistory: many(watchHistory),
  favourites: many(favourites),
  ratings: many(userRatings),
  feedback: many(recommendationFeedback),
  reviews: many(reviews),
  customLists: many(customLists),
}));

export const customListsRelations = relations(customLists, ({ one, many }) => ({
  owner: one(profiles, {
    fields: [customLists.userId],
    references: [profiles.id],
  }),
  items: many(customListItems),
}));

export const customListItemsRelations = relations(customListItems, ({ one }) => ({
  list: one(customLists, {
    fields: [customListItems.listId],
    references: [customLists.id],
  }),
}));
