import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { RecommendedMediaItem } from '../types/media';
import { MediaCard } from '../components/cards/MediaCard';
import { useApp } from '../context/AppContext';

interface RecommendPageProps {
  onSelectMedia: (key: string) => void;
}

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
  'Mind-bending',
  'Emotional',
  'Exciting',
  'Relaxing',
  'Dark',
  'Suspenseful',
  'Funny',
  'Inspirational',
  'Romantic',
];

export function RecommendPage({ onSelectMedia }: RecommendPageProps) {
  const { workspace, region, getToken } = useApp();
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
  };

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 pb-20 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-xs font-medium text-orange-400 tabular-nums">
            Step {step} of 6
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {STEP_TITLES[step - 1]}
          </h1>
        </div>

        <button
          type="button"
          onClick={resetWizard}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#14161C] px-3 py-2 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Start Over
        </button>
      </div>

      {/* Step Progress Track */}
      <div className="mb-8 grid grid-cols-6 gap-2" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className={`h-1.5 rounded-full transition-colors ${
              n <= step ? 'bg-orange-500' : 'bg-white/10'
            }`}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { id: 'movie', title: 'Movie', desc: 'Feature films, classics, and cinema releases' },
            { id: 'tv', title: 'TV Series', desc: 'Web series, K-dramas, and limited shows' },
            { id: 'anime', title: 'Anime', desc: 'Japanese anime series and animated films' },
            { id: 'any', title: 'Any Type', desc: 'Blend movies, series, documentaries, and anime' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setContentType(opt.id as any)}
              className={`rounded-2xl border p-6 text-left transition-colors ${
                contentType === opt.id
                  ? 'border-orange-500 bg-orange-500/10'
                  : 'border-white/10 bg-[#14161C] hover:border-white/25'
              }`}
            >
              <p className="font-display text-lg font-semibold text-white">{opt.title}</p>
              <p className="mt-2 text-sm text-zinc-400">{opt.desc}</p>
            </button>
          ))}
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
                className={`rounded-xl border px-4 py-4 text-left text-sm font-medium transition-colors ${
                  active
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-white/10 bg-[#14161C] text-zinc-300 hover:border-white/25'
                }`}
              >
                {ind}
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
                className={`rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-white/10 bg-[#14161C] text-zinc-300 hover:border-white/25'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      )}

      {step === 4 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {WIZARD_MOODS.map((mood) => {
            const active = moods.includes(mood);
            return (
              <button
                key={mood}
                type="button"
                onClick={() => toggleMulti(moods, mood, setMoods)}
                className={`rounded-xl border px-4 py-4 text-left text-sm font-medium transition-colors ${
                  active
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-white/10 bg-[#14161C] text-zinc-300 hover:border-white/25'
                }`}
              >
                {mood}
              </button>
            );
          })}
        </div>
      )}

      {step === 5 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 rounded-2xl border border-white/10 bg-[#14161C] p-6">
          <div>
            <label htmlFor="wiz-lang" className="block text-xs font-medium text-zinc-300 mb-2">
              Original Language
            </label>
            <select
              id="wiz-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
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
              className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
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
              className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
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
              className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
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
              className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
            >
              <option value="any">Any availability</option>
              <option value="Netflix">Netflix</option>
              <option value="Amazon Prime Video">Amazon Prime Video</option>
              <option value="JioHotstar">JioHotstar</option>
              <option value="Sony LIV">Sony LIV</option>
              <option value="ZEE5">ZEE5</option>
            </select>
          </div>

          <label className="sm:col-span-2 flex items-center gap-2.5 text-sm text-zinc-200 pt-2">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="aspect-[3/4] animate-pulse rounded-xl bg-[#14161C]" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-white/10 bg-[#14161C] p-10 text-center text-sm text-zinc-300">
              {error}
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#14161C] p-10 text-center">
              <p className="font-display text-lg font-semibold text-white">
                No exact matches found for this strict combination
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                Try relaxing the minimum rating or runtime constraint.
              </p>
              <button
                type="button"
                onClick={() => setStep(5)}
                className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950"
              >
                Adjust Preferences
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
              {results.map((rec) => (
                <MediaCard
                  key={rec.item.key}
                  item={rec.item}
                  reason={rec.reasons[0]}
                  onSelect={onSelectMedia}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Wizard Navigation Controls */}
      <div className="mt-8 flex items-center justify-between border-t border-white/[0.08] pt-6">
        <button
          type="button"
          disabled={step <= 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#14161C] px-4 py-2.5 text-sm font-medium text-zinc-200 disabled:opacity-40 hover:border-white/25"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {step < 5 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
          >
            Continue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : step === 5 ? (
          <button
            type="button"
            onClick={generateRecommendations}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Generate Recommendations
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStep(2)}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#14161C] px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-orange-500/50"
          >
            Refine Selections
          </button>
        )}
      </div>
    </div>
  );
}
