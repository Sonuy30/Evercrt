# EverCtrl — Design Audit, UI/UX Research & Design System

## 1. Existing Application Audit (Inventory)

### Tech Stack & Runtime
- **Framework**: React `19.0.1` + TypeScript `7.0.2` (Vite `8.3.0` + `@vitejs/plugin-react` `6.1.1`)
- **Styling**: Tailwind CSS `4.3.3` via `@tailwindcss/vite` (`@import "tailwindcss";` in `src/index.css`)
- **Motion & Icons**: `motion` `^12.23.24` (`motion/react` — installed, previously unused), `lucide-react` `^0.546.0`
- **Backend & Data**: Express `server.ts` serving `/api/home`, `/api/discover`, `/api/search`, `/api/anime`, `/api/media/:key`, `/api/similar/:key`, `/api/recommendations`, `/api/lists/public/:slug`, and authenticated `/api/me/*` endpoints backed by Cloud SQL PostgreSQL (`drizzle-orm`) + Firebase Auth (`GoogleAuthProvider`).
- **Live Data Providers**: AniList GraphQL (live keyless), TVmaze REST (live keyless), TMDB (live when `TMDB_READ_ACCESS_TOKEN` set), Watchmode (optional), and curated catalog fallback (`src/lib/providers/aggregator.ts`).

### Existing Routing & State Architecture
- **State**: `AppContext` (`src/context/AppContext.tsx`) manages Firebase Auth user, guest `localStorage` fallback (`everctrl_guest_workspace_v1`), cloud workspace sync, watchlist, watch history, favourites, ratings, custom lists, recent searches, default region (`IN`), and toast notifications.
- **Routing**: View-state router in `src/App.tsx` supporting URL query hydration (`?media=`, `?list=`, `?page=`) across 9 pages:
  1. `HomePage` (16 discovery sections + spotlight hero + industry bar)
  2. `DiscoverPage` (multi-facet filtering across type, industry, genre, language, country, year range, min rating, runtime, dubbing, streaming service, sort)
  3. `RecommendPage` (6-step recommendation wizard wired to `POST /api/recommendations`)
  4. `SimilarPage` (search disambiguation + quick anchors + categorized similarity groups via `/api/similar/:key`)
  5. `AnimePage` (AniList live hub + genre/title search)
  6. `DetailPage` (backdrop hero, poster, metadata, watchlist/watched/favourite/rating/list/share actions, Where to Watch by region, YouTube/Dailymotion official trailer, credits & cast, relations, similar titles, community reviews)
  7. `WatchlistPage` (Watchlist, Watched History, Favourites, Custom Lists with public sharing)
  8. `ProfilePage` (Google Sign-In/Out, stats summary, account & discovery preferences form, personal ratings list)
  9. `PublicListPage` (read-only shared custom list page)

### Diagnosed UX & Visual Defects in Current UI
1. **Repetitive Template Rhythm**: `HomePage` stacks 15 consecutive identical horizontal `MediaCarousel` rows with the exact same card geometry, creating visual fatigue.
2. **Cluttered Top Strip**: A full-width boxed search bar sits permanently between the navbar and hero on every route, breaking edge-to-edge cinema immersion and consuming excessive vertical space on mobile.
3. **Generic SaaS Card Framing**: Rounded-2xl dark boxes (`bg-[#12141A] border-white/10`) wrap nearly every sub-panel ("cards inside cards"), and every poster carries an identical top-right bookmark button obscuring poster artwork.
4. **Minor Formatting Bug**: `7.2TMDB` on cards lacks spacing between score and rating source.
5. **Discover Mobile & View Modes**: Discover lacks a Grid/List toggle and collapses mobile filters into an inline block pushing results far down the page instead of a dedicated bottom drawer/sheet.
6. **Underutilized Motion**: `motion` v12 is installed but zero route/tab/modal/hero transitions are active.

---

## 2. Design Research Summary (Verified Live Web Research)

### Product Reference Benchmarks
- **MUBI**: Matte cinema charcoal surfaces (avoiding harsh pure black), editorial pacing with generous whitespace/hairline dividers rather than infinite identical grids, strong lead spotlight focal hierarchy.
- **Letterboxd**: Poster-first 2:3 / 3:4 discipline, dense scannable typography for film metadata (year, director, star ratings, community reviews), ranked tabular lists and clean list/grid density options.
- **Apple TV**: Edge-to-edge cinematic hero framing, crisp widescreen (`16:9`) stills for episodic series alongside portrait film posters, high-contrast typography over measured gradient scrims, restrained hardware-accelerated motion.
- **JustWatch**: High-clarity regional streaming availability utility (`stream` / `rent` / `buy`), rapid multi-facet filtering, clear provider badges without visual noise.

### Component Library & Ecosystem Evaluation
| Ecosystem | React 19 & Tailwind v4 Fit | Decision for EverCtrl |
| :--- | :--- | :--- |
| **Motion (`motion/react` v12.23.24)** | Native React 19 (`ref` prop), supports `AnimatePresence`, `layoutId`, `useScroll`, `<MotionConfig reducedMotion="user">`. Already installed. | **Adopted** selectively for route/step transitions, shared `layoutId` active underlines/tabs, modal/bottom-sheet animations, and subtle hero cross-fades. |
| **shadcn/ui patterns** | Source-owned accessible primitives (Dialog, Sheet/Drawer, Tabs, Segmented Control) styled directly with Tailwind v4 `@theme` tokens (`data-slot`, `focus-visible`). | **Adopted as local source primitives** (`src/components/ui/`)—zero peer-dependency risk with React 19. |
| **21st.dev / Magic UI / Aceternity / React Bits** | Copy-paste animated patterns (editorial showcase columns, command search palette, tactile drawers). Heavy WebGL shaders/glow effects skipped to avoid AI cliches. | **Adopted selectively**: clean editorial column showcases, `⌘K`-friendly search dropdown, and mobile filter bottom sheet. |
| **HeroUI v3** | Separate React Aria runtime (`@heroui/react`). | **Skipped** to avoid introducing a competing second component library. |

---

## 3. EverCtrl Design System Specification

### Color Tokens (`src/index.css`)
- **Canvas (60%)**: `#090A0D` (Cinema Deep Charcoal)
- **Surfaces (30%)**: `#111318` (Base Surface), `#171A21` (Elevated Interactive Surface), `rgba(255,255,255,0.08)` (1px Hairline Dividers)
- **Accent (10%)**: `#F97316` (EverCtrl Signal Orange), `#FB923C` (Warm Text Highlight)
- **Typography**: `#F4F4F5` (Primary Off-White), `#A1A1AA` (Secondary Muted Grey), `#71717A` (Metadata & Labels)

### Typography Scale (`Outfit` + `Plus Jakarta Sans` + `JetBrains Mono`)
- **Hero Display**: `Outfit`, `clamp(2rem, 4vw, 3.5rem)`, `font-bold`, `tracking-[-0.025em]`, `leading-[1.06]`, `[text-wrap:balance]`
- **Page Title**: `Outfit`, `1.75rem–2.25rem`, `font-bold`, `tracking-[-0.02em]`
- **Section Heading**: `Outfit`, `1.25rem–1.5rem`, `font-semibold`, `tracking-[-0.015em]`
- **Card / List Title**: `Outfit`, `0.9375rem` (`15px`), `font-semibold`, `leading-snug`
- **Body Prose**: `Plus Jakarta Sans`, `0.9375rem–1rem`, `leading-relaxed` (`1.6–1.7`), `max-w-[68ch]`
- **Metadata & Telemetry**: `Plus Jakarta Sans` / `JetBrains Mono`, `0.75rem` (`12px`), `tabular-nums`, unboxed with `·` or `/` separators (Zero-Pill Rule)

### Motion & Accessibility Rules
- `<MotionConfig reducedMotion="user">` wraps the entire application.
- Routine hover/focus/press states settle in `<= 200ms` using `cubic-bezier(0.16, 1, 0.3, 1)` on compositor-only properties (`transform`, `opacity`).
- WCAG AA contrast, `44px` minimum mobile touch targets, `<= 15%` sticky mobile chrome height, semantic HTML (`<header>`, `<nav>`, `<main>`, `<dialog>`/`role="dialog"`, native `<button>`), and zero broken images via `PosterImage` fallback.
