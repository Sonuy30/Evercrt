# EverCtrl Architecture Documentation

## Overview
EverCtrl is a full-stack entertainment discovery and personalized recommendation platform supporting global movies, web series, regional Indian cinema (Bollywood, Tamil, Telugu, Malayalam, Kannada), Korean & Chinese dramas, Japanese anime, documentaries, and upcoming releases.

## Tech Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons (`src/pages/`, `src/components/`, `src/context/`)
- **Backend**: Express + Vite middleware (`server.ts`)
- **Database**: PostgreSQL (Cloud SQL) managed with Drizzle ORM (`src/db/schema.ts`, `src/db/repository.ts`, `src/db/drizzle.config.ts`)
- **Authentication**: Firebase Authentication (Google Sign-In) with server-side JWT verification (`src/lib/firebase.ts`, `src/lib/firebase-admin.ts`, `src/middleware/auth.ts`)

## API Provider Layer (`src/lib/providers/`)
All external APIs normalize into the shared `MediaItem` contract (`src/types/media.ts`):
- `tmdbProvider.ts`: Primary movies/TV/credits/videos/watch-providers adapter (uses server-side `TMDB_READ_ACCESS_TOKEN` or `TMDB_API_KEY` when configured).
- `aniListProvider.ts`: Live keyless GraphQL integration for anime discovery, seasonal schedules, characters, voice actors, studios, trailers, and franchise relations.
- `tvMazeProvider.ts`: Live keyless REST integration for global TV series, cast, episode counts, and network metadata.
- `watchmodeProvider.ts`: Optional regional streaming availability adapter gated on `WATCHMODE_API_KEY`.
- `trailerProvider.ts`: Validates official trailer IDs into safe YouTube/Dailymotion embed URLs.
- `curatedCatalog.ts` & `aggregator.ts`: Merges live feeds with a factual multi-industry catalog, deduplicates by key/title-year, and caches responses with retry/rate-limit handling (`cache.ts`).

## Recommendation & Similarity Engines (`src/lib/recommendations/engine.ts`)
- **Bayesian Confidence Weighting**: Prevents titles with tiny vote counts from outranking established acclaimed titles.
- **Wizard Engine**: Combines content type, multi-industry selections, genres, mood tags, language/dubbing, release period, runtime, regional streaming availability, watched-history exclusion, and personal rating affinity, returning human-readable match reasons.
- **Similarity Engine**: Groups matches into related franchises, same director/creator, similar movies, similar series, related anime, and shared genre/theme matches with explicit similarity reasons.

## Database Schema (`src/db/schema.ts`)
Tables: `profiles`, `user_preferences`, `watchlists`, `watch_history`, `favourites`, `user_ratings`, `reviews`, `custom_lists`, `custom_list_items`, `search_history`, and `follows`. Guest browsing works out of the box with local persistence and syncs to PostgreSQL upon Google Sign-In.
