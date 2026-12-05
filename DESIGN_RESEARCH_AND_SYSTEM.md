# Flickscape — Product Architecture, Classification Spec & Design System

## 1. Brand Identity
- **Name**: Flickscape (`src/lib/brand.ts`)
- **Tagline**: *"Find your next favourite story."*
- **Focus**: Calm, truthful global discovery across feature films, TV series, Japanese anime, documentaries, and world cinema without fabricated metadata or visual clutter.

---

## 2. Forest-Sage Visual System (`src/index.css`)

### Surface & Text Tokens
| Role | Hex / Value | Usage |
| :--- | :--- | :--- |
| Canvas | `#171D19` | Primary page background |
| Surface | `#222A24` | Cards, panels, inputs, sidebars |
| Surface Raised | `#2B352D` | Elevated controls, segmented selectors |
| Surface Hover | `#333E35` | Interactive hover states |
| Text Primary | `#F0F1E9` | Headlines, card titles, primary labels |
| Text Secondary | `#B8C1B6` | Synopses, body copy, secondary controls |
| Text Muted | `#8B968D` | Metadata captions, counts, placeholders |
| Accent Sage | `#A3B9A4` | Primary CTAs, active tabs, selected filters |
| Accent Hover | `#B6CDB6` | Hover state for sage buttons |
| Rating Gold | `#C6AD7C` | Verified scores, personal ratings, stars |
| Hairline Border | `rgba(232, 238, 228, 0.10)` | Structural dividers & subtle card borders |

### Typography
- **Display**: `Instrument Serif` / `Plus Jakarta Sans` for editorial headings.
- **UI & Body**: `Inter` with `tabular-nums` for years, runtimes, episodes, and ratings.
- **Mono**: `JetBrains Mono` for compact metadata, scores, and counts.

---

## 3. Canonical Classification Model (`src/lib/classification.ts`)

Every normalized record carries three orthogonal, evidence-based dimensions plus a source marker:

1. **Format (`MediaFormat`)**:
   - `film`, `series`, `tv_short`, `ova`, `ona`, `special`, `music_video`, `unknown`
   - AniList maps all 7 native formats (`TV`, `TV_SHORT`, `MOVIE`, `SPECIAL`, `OVA`, `ONA`, `MUSIC`) without collapsing them.
2. **Medium (`MediaMedium`)**:
   - `live_action`, `anime`, `other_animation`, `documentary`, `reality`, `mixed`, `unknown`
   - Anime is strictly separated from live-action Japanese cinema and western animation.
   - Documentary series preserve `format: 'series'` and `medium: 'documentary'`.
3. **Region (`MediaRegion`)**:
   - `US_HOLLYWOOD`, `IN_BOLLYWOOD`, `IN_SOUTH`, `IN_REGIONAL`, `KR`, `JP`, `CN`, `TH`, `EUROPE`, `INTERNATIONAL`, `UNKNOWN`
   - **Bollywood** strictly requires Indian origin (`IN`) + Hindi (`hi`).
   - **South Indian** strictly requires Indian origin (`IN`) + Tamil (`ta`), Telugu (`te`), Malayalam (`ml`), or Kannada (`kn`), keeping individual languages as clean language facets rather than competing top-level industries.
   - **Hollywood** strictly requires `US` origin; English titles with missing country metadata remain `UNKNOWN` rather than defaulting to Hollywood.
4. **Truthful Nulls**:
   - Provider normalizers (`tmdbProvider.ts`, `aniListProvider.ts`, `tvMazeProvider.ts`) never fabricate countries (`US`), languages (`en`), genres (`Drama`), moods (`Emotional`), episode durations (`24`), or vote counts (`1200` / favourites).

---

## 4. Anime Characters & Voice Actors
- AniList titles store structured `characters: AnimeCharacterEntry[]` (`id`, `name`, `role`, `imageUrl`, `voiceActors: VoiceActorEntry[]` with `language`).
- Live-action `cast` stays empty for AniList entries; character names are never overwritten by voice actor names.
- Detail pages render a dedicated **Characters & Voice Actors** section with an interactive dub/original language switcher (e.g. Japanese, English, Hindi).

---

## 5. Recommendation & Similarity Architecture (`src/lib/recommendations/engine.ts`)

1. **Enrich-on-Merge Deduplication**: Merges multi-source records by external ID or normalized title/year, preserving AniList classification & character arrays alongside TMDB watch providers and trailers.
2. **Strict Hard Constraints**: Active `minRating`, `maxDuration`, `releasePeriod`/`yearFrom`/`yearTo`, `language`, `preferredStreamingService`, `contentType`, and `excludeWatched` strictly filter out items that fail or lack the required metadata.
3. **Taste History & Feedback**: Authenticated requests hydrate rich `TasteSnapshot` payloads from PostgreSQL (`user_ratings`, `favourites`, `watch_history`, `watchlists`, `recommendation_feedback`). High ratings, favourites, and *"More Like This"* boost matching genres, regions, mediums, and creators; low ratings and *"Less Like This"* suppress or demote them with confidence dampening.
4. **Honest Match Scores**: Normalized to `0–100` across active preference dimensions. Cold-start requests with no preferences or history return `coldStart: true`, `isPersonalized: false`, and `matchScore: null`. Bayesian rating serves only as a quality tie-breaker and never inflates `matchScore`.
5. **Diversity & Cross-Medium Guards**: Franchise roots are capped at 2 entries per recommendation set, multi-region selections round-robin balance across regions, and `computeSimilarTitles` guards against cross-medium anime leakage on live-action anchors.

---

## 6. URL Routing & Navigation (`src/App.tsx`)
- `/` — Home (dynamic trending hero + regional rows + honest curated vs. personalized rows)
- `/discover?...` — Multi-dimensional browse with URL-synced Format, Region, Language, Genre, Year, Rating, and Sort controls
- `/recommend` — Recommendation Studio (separated Hard Filters vs. Soft Preferences + More/Less Like This + Reset All)
- `/similar?anchor=...` — Similar-title explorer with grouped thematic, regional, creator, and franchise matches
- `/anime` — Dedicated AniList-powered Anime Hub (format shelves for TV, Movies, Shorts, OVA, ONA, Specials)
- `/watchlist` — Library with 5 watchlist statuses (`Plan to Watch`, `Watching`, `Completed`, `On Hold`, `Dropped`), Watched Diary, Favourites, Rated Titles, and Custom Lists
- `/profile` — Account sync, persistent discovery preferences, and taste signal summary
- `/title/:key` — Format-aware title detail view
- `/list/:slug` — Public shared list view
