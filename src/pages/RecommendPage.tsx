import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Film,
  RotateCcw,
  Sparkles,
  Star,
  Tv,
} from 'lucide-react';
import { RecommendedMediaItem } from '../types/media';
import { PosterImage } from '../components/media/PosterImage';
import { PosterGridSkeleton } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';

interface RecommendPageProps {
  onSelectMedia: (key: string) => void;
}

const STEP_LABELS = [
  'Format',
  'Industries',
  'Genres',
  'Mood',
  'Fine-Tune',
  'Your Picks',
];

const STEP_TITLES = [
  'What do you want to watch?',
  'Which entertainment industries interest you?',
  'Pick the genres you enjoy',
  'What mood fits tonight?',
  'Fine-tune optional preferences',
  'Your Personalized Recommendations',
];

const WIZARD_INDUSTRIES = [
  'Hollywood',
  'Bollywood',
  'South Indian',
  'Korean',
  'Japanese',
  'Chinese',
  'Other international',
  'No preference',
];

const WIZARD_GENRES = [
  'Action',
  'Adventure',
  'Thriller',
  'Crime',
  'Romance',
  'Comedy',
  'Horror',
  'Mystery',
  'Science Fiction',
  'Fantasy',
  'Drama',
  'Animation',
  'Family',
  'Documentary',
  'Others',
];

const WIZARD_MOODS = [
  { name: 'Mind-bending', hint: 'Layered twists & high-concept ideas' },
  { name: 'Emotional', hint: 'Character-driven resonance' },
  { name: 'Exciting', hint: 'High momentum & spectacle' },
  { name: 'Relaxing', hint: 'Warm, gentle & comforting pacing' },
  { name: 'Dark', hint: 'Gritty atmosphere & moral tension' },
  { name: 'Suspenseful', hint: 'Edge-of-your-seat mystery' },
  { name: 'Funny', hint: 'Sharp comedy & levity' },
  { name: 'Inspirational', hint: 'Uplifting human stories' },
  { name: 'Romantic', hint: 'Intimate chemistry & longing' },
];

export function RecommendPage({ onSelectMedia }: RecommendPageProps) {
  const { workspace, region, getToken, addToWatchlist, removeFromWatchlist } = useApp();
  const [step, setStep] = useState(1);

  const [contentType, setContentType] = useState<'movie' | 'tv' | 'anime' | 'any'>('any');
  const [industries, setIndustries] = useState<string[]>(
    workspace.preferences.preferredIndustries.length ? workspace.preferences.preferredIndustries : []
  );
  const [genres, setGenres] = useState<string[]>(
    workspace.preferences.favoriteGenres.length ? workspace.preferences.favoriteGenres : []
  );
  const [moods, setMoods] = useState<string[]>([]);

  const [language, setLanguage] = useState('any');
  const [dubbingPreference, setDubbingPreference] = useState(
    workspace.preferences.dubbingPreference || 'any'
  );
  const [minRating, setMinRating] = useState<number>(workspace.preferences.minRating || 6.5);
  const [releasePeriod, setReleasePeriod] = useState<
    'any' | 'classic' | '2000s' | '2010s' | 'recent' | 'upcoming'
  >('any');
  const [maxDuration, setMaxDuration] = useState<string>('');
  const [preferredStreamingService, setPreferredStreamingService] = useState('any');
  const [excludeWatched, setExcludeWatched] = useState(workspace.preferences.excludeWatched);

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RecommendedMediaItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggleMulti = (arr: string[], val: string, setter: (v: string[]) => void) => {
    if (val === 'No preference') {
      setter(['No preference']);
      return;
    }
    const cleaned = arr.filter((x) => x !== 'No preference');
    setter(cleaned.includes(val) ? cleaned.filter((x) => x !== val) : [...cleaned, val]);
  };

  const generateRecommendations = async () => {
    setStep(6);
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const normalizedIndustries = industries.map((ind) =>
        ind === 'Other international' ? 'International' : ind
      );
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          contentType,
          industries: normalizedIndustries,
          genres: genres.filter((g) => g !== 'Others'),
          moods,
          language,
          dubbingPreference,
          minRating,
          releasePeriod,
          maxDuration: maxDuration ? Number(maxDuration) : undefined,
          preferredStreamingService,
          region,
          excludeWatched,
          watchedKeys: workspace.watchHistory.map((h) => h.mediaKey),
        }),
      });
      if (!res.ok) throw new Error('Unable to generate recommendations');
      const data = await res.json();
      setResults(data.recommendations || []);
    } catch (err: any) {
      setError(err.message || 'Failed to run recommendation engine.');
    } finally {
      setLoading(false);
    }
  };

  const resetWizard = () => {
    setStep(1);
    setContentType('any');
    setIndustries([]);
    setGenres([]);
    setMoods([]);
    setResults([]);
    setError(null);
  };

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 pb-20 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-xs font-medium text-orange-400 tabular-nums">
            Step {step} of 6 · {STEP_LABELS[step - 1]}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            {STEP_TITLES[step - 1]}
          </h1>
        </div>

        <button
          type="button"
          onClick={resetWizard}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#111318] px-3 py-2 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Start Over
        </button>
      </div>

      {/* Interactive Step Index */}
      <nav aria-label="Recommendation steps" className="mt-5 mb-4 grid grid-cols-6 gap-2">
        {STEP_LABELS.map((label, index) => {
          const n = index + 1;
          const active = n === step;
          const completed = n < step;
          const canClick = n < 6 || results.length > 0;
          return (
            <button
              key={label}
              type="button"
              disabled={!canClick}
              onClick={() => {
                if (n === 6 && results.length === 0) return;
                setStep(n);
              }}
              className="group text-left disabled:cursor-default"
            >
              <div
                className={`h-1 rounded-full transition-colors ${
                  active
                    ? 'bg-orange-500'
                    : completed
                    ? 'bg-orange-500/50'
                    : 'bg-white/10'
                }`}
              />
              <span
                className={`mt-2 hidden sm:block text-[11px] font-medium truncate ${
                  active ? 'text-white' : completed ? 'text-zinc-400 group-hover:text-zinc-200' : 'text-zinc-600'
                }`}
              >
                {String(n).padStart(2, '0')}. {label}
              </span>
            </button>
          );
        })}
      </nav>

      {step < 6 && (
        <div className="mb-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400 border-b border-white/[0.06] pb-3">
          <span className="text-zinc-500">Current taste profile:</span>
          <span className="text-zinc-200 font-medium capitalize">
            {contentType === 'any' ? 'All formats' : contentType === 'tv' ? 'TV Series' : contentType}
          </span>
          {industries.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{industries.join(', ')}</span>
            </>
          )}
          {genres.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{genres.join(', ')}</span>
            </>
          )}
          {moods.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-orange-300">{moods.join(', ')}</span>
            </>
          )}
        </div>
      )}

      {/* Step Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`step-${step}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  id: 'movie',
                  title: 'Movie',
                  desc: 'Feature films, modern classics, and cinema releases',
                  Icon: Film,
                },
                {
                  id: 'tv',
                  title: 'TV Series',
                  desc: 'Web series, K-dramas, and limited shows',
                  Icon: Tv,
                },
                {
                  id: 'anime',
                  title: 'Anime',
                  desc: 'Japanese anime series and animated films',
                  Icon: Sparkles,
                },
                {
                  id: 'any',
                  title: 'Any Type',
                  desc: 'Blend movies, series, documentaries, and anime',
                  Icon: Check,
                },
              ].map((opt) => {
                const selected = contentType === opt.id;
                const Icon = opt.Icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setContentType(opt.id as any)}
                    className={`flex flex-col justify-between rounded-lg border p-6 text-left transition-colors ${
                      selected
                        ? 'border-orange-500 bg-orange-500/10'
                        : 'border-white/10 bg-[#111318] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon
                        className={`h-5 w-5 ${selected ? 'text-orange-400' : 'text-zinc-400'}`}
                        aria-hidden="true"
                      />
                      {selected && (
                        <span className="text-[11px] font-medium text-orange-400">Selected</span>
                      )}
                    </div>
                    <div className="mt-6">
                      <p className="font-display text-lg font-semibold text-white">{opt.title}</p>
                      <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {WIZARD_INDUSTRIES.map((ind) => {
                const active = industries.includes(ind);
                return (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => toggleMulti(industries, ind, setIndustries)}
                    className={`flex items-center justify-between rounded-lg border px-4 py-4 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-500/12 text-white'
                        : 'border-white/10 bg-[#111318] text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <span>{ind}</span>
                    {active && <Check className="h-4 w-4 text-orange-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {WIZARD_GENRES.map((genre) => {
                const active = genres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleMulti(genres, genre, setGenres)}
                    className={`flex items-center justify-between rounded-lg border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-500/12 text-white'
                        : 'border-white/10 bg-[#111318] text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <span>{genre}</span>
                    {active && <Check className="h-3.5 w-3.5 text-orange-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {step === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {WIZARD_MOODS.map((mood) => {
                const active = moods.includes(mood.name);
                return (
                  <button
                    key={mood.name}
                    type="button"
                    onClick={() => toggleMulti(moods, mood.name, setMoods)}
                    className={`rounded-lg border p-4 text-left transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-500/12 text-white'
                        : 'border-white/10 bg-[#111318] text-zinc-200 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-base font-semibold">{mood.name}</span>
                      {active && <Check className="h-4 w-4 text-orange-400" />}
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">{mood.hint}</p>
                  </button>
                );
              })}
            </div>
          )}

          {step === 5 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 rounded-lg border border-white/10 bg-[#111318] p-6">
              <div>
                <label htmlFor="wiz-lang" className="block text-xs font-medium text-zinc-300 mb-2">
                  Original Language
                </label>
                <select
                  id="wiz-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="h-10 w-full rounded-md border border-white/10 bg-[#090A0D] px-3 text-sm text-white"
                >
                  <option value="any">Any language</option>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="ko">Korean</option>
                  <option value="ja">Japanese</option>
                  <option value="ta">Tamil</option>
                  <option value="te">Telugu</option>
                  <option value="ml">Malayalam</option>
                  <option value="zh">Mandarin</option>
                </select>
              </div>

              <div>
                <label htmlFor="wiz-dub" className="block text-xs font-medium text-zinc-300 mb-2">
                  Dubbing Preference
                </label>
                <select
                  id="wiz-dub"
                  value={dubbingPreference}
                  onChange={(e) => setDubbingPreference(e.target.value)}
                  className="h-10 w-full rounded-md border border-white/10 bg-[#090A0D] px-3 text-sm text-white"
                >
                  <option value="any">Subtitles or any audio</option>
                  <option value="English">Dubbed in English</option>
                  <option value="Hindi">Dubbed in Hindi</option>
                  <option value="Tamil">Dubbed in Tamil</option>
                  <option value="Telugu">Dubbed in Telugu</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="wiz-rating" className="text-xs font-medium text-zinc-300">
                    Minimum Rating
                  </label>
                  <span className="font-mono text-xs text-orange-400 tabular-nums">
                    {minRating.toFixed(1)}+
                  </span>
                </div>
                <input
                  id="wiz-rating"
                  type="range"
                  min={0}
                  max={9}
                  step={0.5}
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                  className="w-full accent-orange-500"
                />
              </div>

              <div>
                <label htmlFor="wiz-era" className="block text-xs font-medium text-zinc-300 mb-2">
                  Release Period
                </label>
                <select
                  id="wiz-era"
                  value={releasePeriod}
                  onChange={(e) => setReleasePeriod(e.target.value as any)}
                  className="h-10 w-full rounded-md border border-white/10 bg-[#090A0D] px-3 text-sm text-white"
                >
                  <option value="any">Any era</option>
                  <option value="recent">Recent (2021 – Present)</option>
                  <option value="2010s">2010s</option>
                  <option value="2000s">2000s</option>
                  <option value="classic">Pre-2000 Classics</option>
                  <option value="upcoming">Upcoming Releases</option>
                </select>
              </div>

              <div>
                <label htmlFor="wiz-dur" className="block text-xs font-medium text-zinc-300 mb-2">
                  Maximum Duration
                </label>
                <select
                  id="wiz-dur"
                  value={maxDuration}
                  onChange={(e) => setMaxDuration(e.target.value)}
                  className="h-10 w-full rounded-md border border-white/10 bg-[#090A0D] px-3 text-sm text-white"
                >
                  <option value="">No runtime limit</option>
                  <option value="90">Under 90 minutes</option>
                  <option value="120">Under 2 hours</option>
                  <option value="150">Under 2.5 hours</option>
                  <option value="190">Under 3 hours</option>
                </select>
              </div>

              <div>
                <label htmlFor="wiz-stream" className="block text-xs font-medium text-zinc-300 mb-2">
                  Preferred Streaming Service
                </label>
                <select
                  id="wiz-stream"
                  value={preferredStreamingService}
                  onChange={(e) => setPreferredStreamingService(e.target.value)}
                  className="h-10 w-full rounded-md border border-white/10 bg-[#090A0D] px-3 text-sm text-white"
                >
                  <option value="any">Any availability</option>
                  <option value="Netflix">Netflix</option>
                  <option value="Amazon Prime Video">Amazon Prime Video</option>
                  <option value="JioHotstar">JioHotstar</option>
                  <option value="Sony LIV">Sony LIV</option>
                  <option value="ZEE5">ZEE5</option>
                </select>
              </div>

              <label className="sm:col-span-2 flex items-center gap-2.5 text-sm text-zinc-200 pt-2 border-t border-white/[0.07]">
                <input
                  type="checkbox"
                  checked={excludeWatched}
                  onChange={(e) => setExcludeWatched(e.target.checked)}
                  className="h-4 w-4 rounded accent-orange-500"
                />
                Exclude titles I have already marked as watched
              </label>
            </div>
          )}

          {step === 6 && (
            <div>
              {loading ? (
                <PosterGridSkeleton count={8} />
              ) : error ? (
                <div className="rounded-lg border border-white/10 bg-[#111318] p-10 text-center text-sm text-zinc-300">
                  {error}
                </div>
              ) : results.length === 0 ? (
                <div className="rounded-lg border border-white/10 bg-[#111318] p-10 text-center">
                  <p className="font-display text-lg font-semibold text-white">
                    No exact matches found for this strict combination
                  </p>
                  <p className="mt-1 text-sm text-zinc-400">
                    Try relaxing the minimum rating or runtime constraint.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="mt-4 rounded-md bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950"
                  >
                    Adjust Preferences
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Applied Taste Summary */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4 text-xs text-zinc-400">
                    <p className="tabular-nums">
                      Showing <span className="text-zinc-100 font-medium">{results.length}</span> tailored recommendations
                      {industries.length > 0 ? ` · ${industries.join(', ')}` : ''}
                      {genres.length > 0 ? ` · ${genres.join(', ')}` : ''}
                      {moods.length > 0 ? ` · ${moods.join(', ')}` : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-orange-400 hover:text-orange-300 font-medium"
                    >
                      Adjust criteria
                    </button>
                  </div>

                  {/* Editorial Recommendation Rows */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {results.map((rec, idx) => {
                      const inWatchlist = workspace.watchlist.some(
                        (w) => w.mediaKey === rec.item.key
                      );
                      return (
                        <article
                          key={rec.item.key}
                          className="group flex gap-4 rounded-lg border border-white/[0.08] bg-[#111318] p-4 hover:border-white/25 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectMedia(rec.item.key)}
                            className="h-36 w-24 shrink-0 overflow-hidden rounded border border-white/10 bg-[#171A21]"
                          >
                            <PosterImage
                              src={rec.item.posterUrl}
                              alt={rec.item.title}
                              titleFallback={rec.item.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </button>

                          <div className="flex min-w-0 flex-1 flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-mono text-[11px] font-medium text-orange-400 tabular-nums">
                                  #{String(idx + 1).padStart(2, '0')} · {Math.round(rec.matchScore)}% Match
                                </span>
                                {rec.item.rating !== null && (
                                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-zinc-200 tabular-nums shrink-0">
                                    <Star className="h-3 w-3 fill-orange-400 text-orange-400" aria-hidden="true" />
                                    {rec.item.rating.toFixed(1)}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => onSelectMedia(rec.item.key)}
                                className="mt-1 text-left font-display text-lg font-semibold text-white hover:text-orange-400 transition-colors line-clamp-1"
                              >
                                {rec.item.title}
                              </button>

                              <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                                {rec.item.releaseYear || 'TBA'} · {rec.item.subCategory} · {rec.item.industry}
                              </p>

                              {rec.reasons.length > 0 && (
                                <p className="mt-2.5 text-xs leading-relaxed text-zinc-300 line-clamp-2">
                                  {rec.reasons.join(' · ')}
                                </p>
                              )}
                            </div>

                            <div className="mt-3 flex items-center gap-3 pt-2 border-t border-white/[0.06]">
                              <button
                                type="button"
                                onClick={() => onSelectMedia(rec.item.key)}
                                className="text-xs font-semibold text-orange-400 hover:text-orange-300"
                              >
                                Explore Title
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  inWatchlist
                                    ? removeFromWatchlist(rec.item.key)
                                    : addToWatchlist(rec.item)
                                }
                                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                              >
                                {inWatchlist ? (
                                  <Check className="h-3.5 w-3.5 text-orange-400" />
                                ) : (
                                  <Bookmark className="h-3.5 w-3.5" />
                                )}
                                {inWatchlist ? 'In Watchlist' : 'Watchlist'}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Wizard Navigation Controls */}
      <div className="mt-8 flex items-center justify-between border-t border-white/[0.08] pt-6">
        <button
          type="button"
          disabled={step <= 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-[#111318] px-4 py-2.5 text-sm font-medium text-zinc-200 disabled:opacity-40 hover:border-white/25 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {step < 5 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
          >
            Continue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : step === 5 ? (
          <button
            type="button"
            onClick={generateRecommendations}
            className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Generate Recommendations
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStep(2)}
            className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-[#111318] px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-orange-500/50 transition-colors"
          >
            Refine Selections
          </button>
        )}
      </div>
    </div>
  );
}
