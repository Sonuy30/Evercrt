import { useCallback, useEffect, useState } from 'react';
import { Filter, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import { MediaCard } from '../components/cards/MediaCard';
import { MediaCardSkeleton } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';
import type { MediaRegion, RecommendedMediaItem } from '../types/media';

interface RecommendPageProps {
  onSelectMedia: (key: string) => void;
}

interface RecommendationMeta {
  isPersonalized: boolean;
  coldStart: boolean;
  tasteSignalCount: number;
  appliedHardFilters: string[];
  appliedSoftPreferences: string[];
}

const CONTENT_TYPES = [
  { id: 'any', label: 'Any Format' },
  { id: 'movie', label: 'Feature Films' },
  { id: 'tv', label: 'TV & Web Series' },
  { id: 'anime', label: 'Anime' },
  { id: 'documentary', label: 'Documentaries' },
] as const;

const REGION_CHOICES: Array<{ value: MediaRegion; label: string }> = [
  { value: 'US_HOLLYWOOD', label: 'Hollywood' },
  { value: 'IN_BOLLYWOOD', label: 'Bollywood' },
  { value: 'IN_SOUTH', label: 'South Indian' },
  { value: 'IN_REGIONAL', label: 'Indian Regional' },
  { value: 'KR', label: 'Korean' },
  { value: 'JP', label: 'Japanese' },
  { value: 'CN', label: 'Chinese' },
  { value: 'TH', label: 'Thai' },
  { value: 'EUROPE', label: 'European' },
  { value: 'INTERNATIONAL', label: 'International' },
];

const GENRE_CHOICES = [
  'Action',
  'Drama',
  'Thriller',
  'Mystery',
  'Crime',
  'Science Fiction',
  'Comedy',
  'Romance',
  'Fantasy',
  'Horror',
  'History',
  'Adventure',
];

const MOOD_CHOICES = [
  'Suspenseful',
  'Mind-bending',
  'Emotional',
  'Exciting',
  'Funny',
  'Dark',
  'Relaxing',
  'Romantic',
  'Inspirational',
];

const LANGUAGE_CHOICES = [
  { code: 'any', label: 'Any Language' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
  { code: 'zh', label: 'Mandarin' },
];

const STREAMING_CHOICES = [
  { value: 'any', label: 'Any Service' },
  { value: 'Netflix', label: 'Netflix' },
  { value: 'Amazon Prime', label: 'Prime Video' },
  { value: 'Hotstar', label: 'Disney+ Hotstar' },
  { value: 'Apple TV', label: 'Apple TV+' },
  { value: 'Crunchyroll', label: 'Crunchyroll' },
  { value: 'SonyLIV', label: 'SonyLIV' },
  { value: 'ZEE5', label: 'ZEE5' },
];

export function RecommendPage({ onSelectMedia }: RecommendPageProps) {
  const { user, workspace, region, getToken } = useApp();

  // Hard Filters (strictly enforced — default cleanly to Any / no hidden floors)
  const [contentType, setContentType] = useState<'any' | 'movie' | 'tv' | 'anime' | 'documentary'>('any');
  const [regions, setRegions] = useState<MediaRegion[]>([]);
  const [language, setLanguage] = useState('any');
  const [minRating, setMinRating] = useState<number | null>(null);
  const [releasePeriod, setReleasePeriod] = useState<'any' | 'classic' | '2000s' | '2010s' | 'recent' | 'upcoming'>('any');
  const [maxDuration, setMaxDuration] = useState<number | null>(null);
  const [preferredStreamingService, setPreferredStreamingService] = useState('any');
  const [excludeWatched, setExcludeWatched] = useState(true);

  // Soft Preferences (shape ranking & match percentage)
  const [genres, setGenres] = useState<string[]>([]);
  const [moods, setMoods] = useState<string[]>([]);
  const [dubbingPreference, setDubbingPreference] = useState('any');

  const [results, setResults] = useState<RecommendedMediaItem[]>([]);
  const [meta, setMeta] = useState<RecommendationMeta | null>(null);
  const [loading, setLoading] = useState(true);

  const toggleRegion = (reg: MediaRegion) =>
    setRegions((prev) => (prev.includes(reg) ? prev.filter((r) => r !== reg) : [...prev, reg]));
  const toggleGenre = (g: string) =>
    setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  const toggleMood = (m: string) =>
    setMoods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));

  const runRecommendations = useCallback(
    async (override?: {
      contentType?: 'any' | 'movie' | 'tv' | 'anime' | 'documentary';
      regions?: MediaRegion[];
      genres?: string[];
      moods?: string[];
      language?: string;
      dubbingPreference?: string;
      minRating?: number | null;
      releasePeriod?: 'any' | 'classic' | '2000s' | '2010s' | 'recent' | 'upcoming';
      maxDuration?: number | null;
      preferredStreamingService?: string;
      excludeWatched?: boolean;
    }) => {
      setLoading(true);
      try {
        const token = await getToken();
        const body: Record<string, unknown> = {
          contentType: override?.contentType ?? contentType,
          industries: [],
          regions: override?.regions ?? regions,
          genres: override?.genres ?? genres,
          moods: override?.moods ?? moods,
          language: override?.language ?? language,
          dubbingPreference: override?.dubbingPreference ?? dubbingPreference,
          minRating: override !== undefined && 'minRating' in override ? override.minRating : minRating,
          releasePeriod: override?.releasePeriod ?? releasePeriod,
          maxDuration: override !== undefined && 'maxDuration' in override ? override.maxDuration : maxDuration,
          preferredStreamingService: override?.preferredStreamingService ?? preferredStreamingService,
          region,
          excludeWatched: override?.excludeWatched ?? excludeWatched,
          watchedKeys: workspace.watchHistory.map((h) => h.mediaKey),
        };

        // For guest users, forward validated local taste signals so personalization works immediately
        if (!user) {
          body.guestRatedItems = workspace.ratings.map((r) => ({
            mediaKey: r.mediaKey,
            score: r.score,
            genres: r.tasteSnapshot?.genres || [],
            industry: r.tasteSnapshot?.industry || '',
            region: r.tasteSnapshot?.region,
            medium: r.tasteSnapshot?.medium,
            format: r.tasteSnapshot?.format,
            originalLanguage: r.tasteSnapshot?.originalLanguage ?? null,
            creators: r.tasteSnapshot?.creators,
            director: r.tasteSnapshot?.director ?? null,
            moods: r.tasteSnapshot?.moods,
          }));
          body.guestFavouriteSnapshots = workspace.favourites
            .map((f) => f.tasteSnapshot)
            .filter(Boolean);
          body.guestWatchedSnapshots = workspace.watchHistory
            .map((h) => h.tasteSnapshot)
            .filter(Boolean);
          body.guestWatchlistSnapshots = workspace.watchlist
            .map((w) => w.tasteSnapshot)
            .filter(Boolean);
          body.guestFeedback = workspace.feedback.map((fb) => ({
            mediaKey: fb.mediaKey,
            sentiment: fb.sentiment,
            snapshot: fb.snapshot || null,
          }));
        }

        const res = await fetch('/api/recommendations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error('Recommendation request failed');
        const data = await res.json();
        setResults(data.recommendations || []);
        setMeta(data.meta || null);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [
      contentType,
      regions,
      genres,
      moods,
      language,
      dubbingPreference,
      minRating,
      releasePeriod,
      maxDuration,
      preferredStreamingService,
      region,
      excludeWatched,
      user,
      workspace.watchHistory,
      workspace.ratings,
      workspace.favourites,
      workspace.watchlist,
      workspace.feedback,
      getToken,
    ]
  );

  useEffect(() => {
    runRecommendations();
  }, [runRecommendations]);

  // Complete reset covering EVERY single control — no hidden defaults left behind
  const resetWizard = () => {
    setContentType('any');
    setRegions([]);
    setGenres([]);
    setMoods([]);
    setLanguage('any');
    setDubbingPreference('any');
    setMinRating(null);
    setReleasePeriod('any');
    setMaxDuration(null);
    setPreferredStreamingService('any');
    setExcludeWatched(true);
    runRecommendations({
      contentType: 'any',
      regions: [],
      genres: [],
      moods: [],
      language: 'any',
      dubbingPreference: 'any',
      minRating: null,
      releasePeriod: 'any',
      maxDuration: null,
      preferredStreamingService: 'any',
      excludeWatched: true,
    });
  };

  const localTasteSignals =
    workspace.ratings.length +
    workspace.favourites.length +
    workspace.watchHistory.length +
    workspace.feedback.length;

  return (
    <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 py-8 pb-16 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(232,238,228,0.10)] pb-6">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
            <Sparkles className="h-3.5 w-3.5" />
            Explainable Recommendations
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F0F1E9]">
            Recommendation Studio
          </h1>
          <p className="mt-1 text-sm text-[#8B968D] max-w-2xl">
            Hard filters strictly narrow what qualifies. Soft preferences and your viewing history shape how results are ranked.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] px-3.5 py-2 text-xs text-[#B8C1B6]">
            Taste profile:{' '}
            <span className="font-mono font-semibold text-[#F0F1E9]">
              {meta?.tasteSignalCount ?? localTasteSignals}
            </span>{' '}
            {(meta?.tasteSignalCount ?? localTasteSignals) === 1 ? 'signal' : 'signals'}
          </div>
          <button
            type="button"
            onClick={resetWizard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#222A24] px-3.5 py-2 text-xs font-medium text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All
          </button>
        </div>
      </div>

      {/* Two-Column Controls: Hard Filters vs Soft Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Hard Filters */}
        <section className="lg:col-span-6 rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[rgba(232,238,228,0.08)] pb-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#F0F1E9]">
                <Filter className="h-4 w-4 text-[#A3B9A4]" />
                Hard Filters
              </h2>
              <p className="text-xs text-[#8B968D]">Strictly enforced — titles missing required metadata are excluded.</p>
            </div>
          </div>

          {/* Content Type */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
              Content Format
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CONTENT_TYPES.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => setContentType(ct.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    contentType === ct.id
                      ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                      : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
                  }`}
                >
                  {ct.label}
                </button>
              ))}
            </div>
          </div>

          {/* Regions */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
              Regions &amp; Industries (leave empty for any)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REGION_CHOICES.map((reg) => {
                const active = regions.includes(reg.value);
                return (
                  <button
                    key={reg.value}
                    type="button"
                    onClick={() => toggleRegion(reg.value)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                        : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
                    }`}
                  >
                    {reg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Strict Constraints Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B968D] mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              >
                {LANGUAGE_CHOICES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#222A24]">
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B968D] mb-1.5">
                Min Rating
              </label>
              <select
                value={minRating === null ? '' : String(minRating)}
                onChange={(e) => setMinRating(e.target.value ? Number(e.target.value) : null)}
                className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              >
                <option value="" className="bg-[#222A24]">No minimum</option>
                <option value="6" className="bg-[#222A24]">6.0+</option>
                <option value="7" className="bg-[#222A24]">7.0+</option>
                <option value="7.5" className="bg-[#222A24]">7.5+</option>
                <option value="8" className="bg-[#222A24]">8.0+</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B968D] mb-1.5">
                Release Era
              </label>
              <select
                value={releasePeriod}
                onChange={(e) =>
                  setReleasePeriod(
                    e.target.value as 'any' | 'classic' | '2000s' | '2010s' | 'recent' | 'upcoming'
                  )
                }
                className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              >
                <option value="any" className="bg-[#222A24]">Any Era</option>
                <option value="recent" className="bg-[#222A24]">Recent (2021+)</option>
                <option value="2010s" className="bg-[#222A24]">2010s</option>
                <option value="2000s" className="bg-[#222A24]">2000s</option>
                <option value="classic" className="bg-[#222A24]">Classic (&lt;2000)</option>
                <option value="upcoming" className="bg-[#222A24]">Upcoming</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B968D] mb-1.5">
                Max Runtime
              </label>
              <select
                value={maxDuration === null ? '' : String(maxDuration)}
                onChange={(e) => setMaxDuration(e.target.value ? Number(e.target.value) : null)}
                className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              >
                <option value="" className="bg-[#222A24]">No limit</option>
                <option value="45" className="bg-[#222A24]">≤ 45 min</option>
                <option value="90" className="bg-[#222A24]">≤ 90 min</option>
                <option value="120" className="bg-[#222A24]">≤ 120 min</option>
                <option value="160" className="bg-[#222A24]">≤ 160 min</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B968D] mb-1.5">
                Streaming Service
              </label>
              <select
                value={preferredStreamingService}
                onChange={(e) => setPreferredStreamingService(e.target.value)}
                className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              >
                {STREAMING_CHOICES.map((s) => (
                  <option key={s.value} value={s.value} className="bg-[#222A24]">
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-xs text-[#B8C1B6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeWatched}
                  onChange={(e) => setExcludeWatched(e.target.checked)}
                  className="accent-[#A3B9A4]"
                />
                Hide watched
              </label>
            </div>
          </div>
        </section>

        {/* Soft Preferences */}
        <section className="lg:col-span-6 rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-5 sm:p-6 space-y-5">
          <div className="border-b border-[rgba(232,238,228,0.08)] pb-3">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#F0F1E9]">
              <Sliders className="h-4 w-4 text-[#C6AD7C]" />
              Soft Ranking Preferences
            </h2>
            <p className="text-xs text-[#8B968D]">
              Weighted alongside your ratings, favourites, and More/Less feedback to compute match scores.
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
              Preferred Genres
            </p>
            <div className="flex flex-wrap gap-1.5">
              {GENRE_CHOICES.map((g) => {
                const active = genres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGenre(g)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#C6AD7C] bg-[#C6AD7C]/18 text-[#F0F1E9]'
                        : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B968D] mb-2">
              Mood &amp; Tone
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_CHOICES.map((m) => {
                const active = moods.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMood(m)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                        : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
            <div className="w-44">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B968D] mb-1.5">
                Dubbing Preference
              </label>
              <select
                value={dubbingPreference}
                onChange={(e) => setDubbingPreference(e.target.value)}
                className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-2.5 py-2 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              >
                <option value="any" className="bg-[#222A24]">No preference</option>
                <option value="Hindi" className="bg-[#222A24]">Hindi Dubbed</option>
                <option value="English" className="bg-[#222A24]">English Dubbed</option>
                <option value="Tamil" className="bg-[#222A24]">Tamil Dubbed</option>
                <option value="Telugu" className="bg-[#222A24]">Telugu Dubbed</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => runRecommendations()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#A3B9A4] px-5 py-2.5 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6] transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Refresh Recommendations
            </button>
          </div>
        </section>
      </div>

      {/* Results Header */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
              {meta?.coldStart ? 'Cold-Start Discovery' : 'Personalized Ranking'}
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#F0F1E9]">
              {meta?.coldStart
                ? 'Popular & Acclaimed Titles'
                : `Tailored Picks (${results.length})`}
            </h2>
            <p className="mt-1 text-xs text-[#8B968D]">
              {meta?.coldStart
                ? 'No genres, moods, regions, or personal taste history active yet—showing acclaimed titles honestly without fabricated match percentages.'
                : 'Scores reflect active preference and taste-history alignment (0–100%), with franchise diversity capping.'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-12 text-center">
            <p className="font-display text-lg font-semibold text-[#F0F1E9]">
              No titles pass every hard filter
            </p>
            <p className="mt-2 text-sm text-[#8B968D]">
              Because hard constraints are enforced strictly (including excluding titles with unknown ratings or runtimes), try relaxing one filter.
            </p>
            <button
              type="button"
              onClick={resetWizard}
              className="mt-5 rounded-lg bg-[#A3B9A4] px-4 py-2 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6]"
            >
              Reset All Controls
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {results.map((rec) => (
              <MediaCard
                key={rec.item.key}
                item={rec.item}
                onSelect={onSelectMedia}
                matchScore={rec.matchScore}
                reason={rec.reasons[0]}
                showFeedbackControls
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
