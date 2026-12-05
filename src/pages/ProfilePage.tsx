import React, { useEffect, useState } from 'react';
import { LogIn, LogOut, Save, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ProfilePageProps {
  onSelectMedia: (key: string) => void;
}

const REGIONS = [
  'Hollywood',
  'Bollywood',
  'South Indian',
  'Indian Regional',
  'Korean',
  'Japanese',
  'Chinese',
  'Thai',
  'European',
  'Japanese Anime',
];

const GENRES = [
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
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'kn', label: 'Kannada' },
  { code: 'mr', label: 'Marathi' },
  { code: 'bn', label: 'Bengali' },
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
  { code: 'zh', label: 'Mandarin' },
  { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' },
];

export function ProfilePage({ onSelectMedia }: ProfilePageProps) {
  const { user, workspace, signInWithGoogle, signOutUser, updatePreferences } = useApp();

  const [displayName, setDisplayName] = useState(workspace.displayName);
  const [bio, setBio] = useState(workspace.bio);
  const [defaultRegion, setDefaultRegion] = useState(workspace.defaultRegion || 'IN');
  const [isPublic, setIsPublic] = useState(workspace.isPublic);
  const [preferredIndustries, setPreferredIndustries] = useState(
    workspace.preferences.preferredIndustries
  );
  const [favoriteGenres, setFavoriteGenres] = useState(workspace.preferences.favoriteGenres);
  const [preferredLanguages, setPreferredLanguages] = useState(
    workspace.preferences.preferredLanguages
  );
  const [dubbingPreference, setDubbingPreference] = useState(
    workspace.preferences.dubbingPreference
  );
  const [minRating, setMinRating] = useState(workspace.preferences.minRating);
  const [excludeWatched, setExcludeWatched] = useState(workspace.preferences.excludeWatched);
  const [saving, setSaving] = useState(false);

  // Sync local form state when authenticated workspace hydrates from PostgreSQL
  useEffect(() => {
    setDisplayName(workspace.displayName);
    setBio(workspace.bio);
    setDefaultRegion(workspace.defaultRegion || 'IN');
    setIsPublic(workspace.isPublic);
    setPreferredIndustries(workspace.preferences.preferredIndustries);
    setFavoriteGenres(workspace.preferences.favoriteGenres);
    setPreferredLanguages(workspace.preferences.preferredLanguages);
    setDubbingPreference(workspace.preferences.dubbingPreference);
    setMinRating(workspace.preferences.minRating);
    setExcludeWatched(workspace.preferences.excludeWatched);
  }, [
    user?.uid,
    workspace.displayName,
    workspace.bio,
    workspace.defaultRegion,
    workspace.isPublic,
    workspace.preferences,
  ]);

  const toggleVal = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updatePreferences({
      displayName,
      bio,
      defaultRegion,
      isPublic,
      preferredIndustries,
      favoriteGenres,
      preferredLanguages,
      dubbingPreference,
      minRating,
      excludeWatched,
    });
    setSaving(false);
  };

  const totalTasteSignals =
    workspace.ratings.length +
    workspace.favourites.length +
    workspace.watchHistory.length +
    workspace.feedback.length;

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 pb-24 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(232,238,228,0.10)] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
            Account &amp; Taste Profile
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F0F1E9]">
            Profile &amp; Viewing Preferences
          </h1>
          <p className="mt-1.5 text-sm text-[#B8C1B6]">
            {user
              ? `Signed in as ${user.email}`
              : 'Browsing in guest mode. Sign in with Google to save your library, ratings, and taste profile across devices.'}
          </p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#222A24] px-4 py-2 text-xs font-semibold text-[#F0F1E9] hover:border-[#D98B8B]/50 hover:text-[#D98B8B] transition-colors"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={signInWithGoogle}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#A3B9A4] px-5 py-2 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6] transition-colors"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign In with Google
          </button>
        )}
      </div>

      {/* Hairline Taste & Library Summary */}
      <dl className="grid grid-cols-2 sm:grid-cols-5 border-b border-[rgba(232,238,228,0.10)] divide-y sm:divide-y-0 sm:divide-x divide-[rgba(232,238,228,0.10)]">
        {[
          { label: 'Watchlist', value: workspace.watchlist.length },
          { label: 'Watched', value: workspace.watchHistory.length },
          { label: 'Favourites', value: workspace.favourites.length },
          { label: 'Personal Ratings', value: workspace.ratings.length },
          { label: 'Taste Signals', value: totalTasteSignals },
        ].map((stat) => (
          <div key={stat.label} className="py-5 sm:px-5 first:pl-0 last:pr-0">
            <dt className="text-xs text-[#8B968D]">{stat.label}</dt>
            <dd className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F0F1E9] tabular-nums">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <form onSubmit={handleSave} className="mt-10 space-y-10">
        <section className="space-y-5">
          <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">
            Account Identity &amp; Region
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#B8C1B6] mb-1.5">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3.5 text-sm text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-region"
                className="block text-xs font-medium text-[#B8C1B6] mb-1.5"
              >
                Default Streaming Region
              </label>
              <select
                id="prof-region"
                value={defaultRegion}
                onChange={(e) => setDefaultRegion(e.target.value)}
                className="h-11 w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3.5 text-sm text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              >
                <option value="IN">India (Default)</option>
                <option value="US">United States</option>
                <option value="GB">United Kingdom</option>
                <option value="JP">Japan</option>
                <option value="KR">South Korea</option>
                <option value="CA">Canada</option>
                <option value="AU">Australia</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-xs font-medium text-[#B8C1B6] mb-1.5">
              Bio
            </label>
            <textarea
              id="prof-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others what cinema, series, or anime you gravitate towards..."
              className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] p-3.5 text-sm text-[#F0F1E9] placeholder:text-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
            />
          </div>

          <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-[#B8C1B6]">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 accent-[#A3B9A4]"
            />
            Allow public profile visibility for shared lists
          </label>
        </section>

        <section className="border-t border-[rgba(232,238,228,0.10)] pt-8 space-y-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">
              Discovery Preferences
            </h2>
            <p className="mt-1 text-xs text-[#8B968D]">
              Saved preferences act as soft personalization signals alongside your ratings, watched
              diary, and More/Less Like This feedback.
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[#B8C1B6] mb-2.5">Preferred Cinema Regions</p>
            <div className="flex flex-wrap gap-2">
              {REGIONS.map((reg) => {
                const active = preferredIndustries.includes(reg);
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => toggleVal(preferredIndustries, reg, setPreferredIndustries)}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#A3B9A4] text-[#171D19] font-semibold'
                        : 'border border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#2B352D]'
                    }`}
                  >
                    {reg}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#B8C1B6] mb-2.5">Favourite Genres</p>
            <div className="flex flex-wrap gap-2">
              {GENRES.map((g) => {
                const active = favoriteGenres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleVal(favoriteGenres, g, setFavoriteGenres)}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#A3B9A4] text-[#171D19] font-semibold'
                        : 'border border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#2B352D]'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#B8C1B6] mb-2.5">
              Preferred Original Languages
            </p>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => {
                const active = preferredLanguages.includes(l.code);
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => toggleVal(preferredLanguages, l.code, setPreferredLanguages)}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#A3B9A4] text-[#171D19] font-semibold'
                        : 'border border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#2B352D]'
                    }`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="pref-dub" className="block text-xs font-medium text-[#B8C1B6] mb-1.5">
                Audio &amp; Dubbing Preference
              </label>
              <select
                id="pref-dub"
                value={dubbingPreference}
                onChange={(e) => setDubbingPreference(e.target.value)}
                className="h-11 w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3.5 text-sm text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
              >
                <option value="any">Original audio with subtitles</option>
                <option value="English">Prefer English dub</option>
                <option value="Hindi">Prefer Hindi dub</option>
                <option value="Tamil">Prefer Tamil dub</option>
                <option value="Telugu">Prefer Telugu dub</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="pref-min-rating" className="text-xs font-medium text-[#B8C1B6]">
                  Default Minimum Rating
                </label>
                <span className="font-mono text-xs text-[#C6AD7C] tabular-nums">
                  {minRating > 0 ? `${minRating.toFixed(1)}+` : 'Any'}
                </span>
              </div>
              <input
                id="pref-min-rating"
                type="range"
                min={0}
                max={9}
                step={0.5}
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="w-full accent-[#A3B9A4] mt-3"
              />
            </div>
          </div>

          <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-[#B8C1B6]">
            <input
              type="checkbox"
              checked={excludeWatched}
              onChange={(e) => setExcludeWatched(e.target.checked)}
              className="h-4 w-4 accent-[#A3B9A4]"
            />
            Automatically exclude watched titles from recommendations
          </label>
        </section>

        <div className="border-t border-[rgba(232,238,228,0.10)] pt-6">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A3B9A4] px-6 py-3 text-sm font-semibold text-[#171D19] hover:bg-[#B6CDB6] disabled:opacity-50 transition-colors"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Personal Ratings List */}
      {workspace.ratings.length > 0 && (
        <section className="mt-14 border-t border-[rgba(232,238,228,0.10)] pt-8">
          <h2 className="font-display text-xl font-semibold text-[#F0F1E9] mb-4">
            Your Personal Ratings
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {workspace.ratings.map((r) => (
              <button
                key={r.mediaKey}
                type="button"
                onClick={() => onSelectMedia(r.mediaKey)}
                className="flex min-h-[52px] items-center justify-between rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] px-4 py-3 text-left hover:border-[#A3B9A4]/50 transition-colors"
              >
                <span className="text-sm font-medium text-[#F0F1E9] truncate pr-3">{r.title}</span>
                <span className="font-mono text-sm font-semibold text-[#C6AD7C] tabular-nums shrink-0">
                  {r.score}/10
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Recommendation Feedback Signals */}
      {workspace.feedback.length > 0 && (
        <section className="mt-10 border-t border-[rgba(232,238,228,0.10)] pt-8">
          <h2 className="font-display text-xl font-semibold text-[#F0F1E9] mb-4">
            Recommendation Tuning Signals
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {workspace.feedback.map((fb) => (
              <button
                key={fb.mediaKey}
                type="button"
                onClick={() => onSelectMedia(fb.mediaKey)}
                className="flex min-h-[52px] items-center justify-between rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] px-4 py-3 text-left hover:border-[#A3B9A4]/50 transition-colors"
              >
                <span className="text-sm font-medium text-[#F0F1E9] truncate pr-3">
                  {fb.snapshot?.title || fb.mediaKey}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                    fb.sentiment === 'more' ? 'text-[#A3B9A4]' : 'text-[#D98B8B]'
                  }`}
                >
                  {fb.sentiment === 'more' ? (
                    <>
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      More
                    </>
                  ) : (
                    <>
                      <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Less
                    </>
                  )}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
