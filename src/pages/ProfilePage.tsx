import React, { useState } from 'react';
import { LogIn, LogOut, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ProfilePageProps {
  onSelectMedia: (key: string) => void;
}

const INDUSTRIES = [
  'Hollywood',
  'Bollywood',
  'South Indian',
  'Tamil',
  'Telugu',
  'Malayalam',
  'Kannada',
  'Korean',
  'Chinese',
  'Japanese',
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
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'kn', label: 'Kannada' },
  { code: 'zh', label: 'Mandarin' },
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

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 pb-24 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-orange-400">
            Account & Taste Profile
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
            Profile & Viewing Preferences
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            {user
              ? `Signed in as ${user.email}`
              : 'Browsing as guest. Sign in with Google to save your watchlists and preferences across sessions.'}
          </p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/[0.12] bg-[#111318] px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-red-400/50 transition-colors"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={signInWithGoogle}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-orange-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign In with Google
          </button>
        )}
      </div>

      {/* Hairline Stats Summary */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 border-b border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
        {[
          { label: 'Watchlist', value: workspace.watchlist.length },
          { label: 'Watched', value: workspace.watchHistory.length },
          { label: 'Favourites', value: workspace.favourites.length },
          { label: 'Personal Ratings', value: workspace.ratings.length },
        ].map((stat) => (
          <div key={stat.label} className="py-5 sm:px-6 first:pl-0 last:pr-0">
            <dt className="text-xs text-zinc-400">{stat.label}</dt>
            <dd className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white tabular-nums">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <form onSubmit={handleSave} className="mt-10 space-y-10">
        <section className="space-y-5">
          <h2 className="font-display text-xl font-semibold text-white">Account Identity & Region</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-11 w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3.5 text-sm text-white focus:border-orange-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-region" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Default Streaming Region
              </label>
              <select
                id="prof-region"
                value={defaultRegion}
                onChange={(e) => setDefaultRegion(e.target.value)}
                className="h-11 w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3.5 text-sm text-white focus:border-orange-500/60 focus:outline-none"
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
            <label htmlFor="prof-bio" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Bio
            </label>
            <textarea
              id="prof-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others what genres or world cinema you love..."
              className="w-full rounded-lg border border-white/[0.1] bg-[#111318] p-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
            />
          </div>

          <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-zinc-200">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
            Allow public profile visibility for shared lists and reviews
          </label>
        </section>

        <section className="border-t border-white/[0.08] pt-8 space-y-6">
          <h2 className="font-display text-xl font-semibold text-white">Discovery Preferences</h2>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2.5">Preferred Industries</p>
            <div className="flex flex-wrap gap-2">
              {INDUSTRIES.map((ind) => {
                const active = preferredIndustries.includes(ind);
                return (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => toggleVal(preferredIndustries, ind, setPreferredIndustries)}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'border border-white/[0.08] bg-[#111318] text-zinc-300 hover:border-white/20'
                    }`}
                  >
                    {ind}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2.5">Favourite Genres</p>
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
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'border border-white/[0.08] bg-[#111318] text-zinc-300 hover:border-white/20'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2.5">Preferred Languages</p>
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
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'border border-white/[0.08] bg-[#111318] text-zinc-300 hover:border-white/20'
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
              <label htmlFor="pref-dub" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Dubbing Preference
              </label>
              <select
                id="pref-dub"
                value={dubbingPreference}
                onChange={(e) => setDubbingPreference(e.target.value)}
                className="h-11 w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3.5 text-sm text-white focus:border-orange-500/60 focus:outline-none"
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
                <label htmlFor="pref-min-rating" className="text-xs font-medium text-zinc-300">
                  Default Minimum Rating
                </label>
                <span className="font-mono text-xs text-orange-400 tabular-nums">
                  {minRating.toFixed(1)}+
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
                className="w-full accent-orange-500 mt-3"
              />
            </div>
          </div>

          <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-zinc-200">
            <input
              type="checkbox"
              checked={excludeWatched}
              onChange={(e) => setExcludeWatched(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
            Automatically exclude watched titles from recommendations
          </label>
        </section>

        <div className="border-t border-white/[0.08] pt-6">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-orange-500 px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-orange-400 disabled:opacity-50 transition-colors"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Personal Ratings List */}
      {workspace.ratings.length > 0 && (
        <section className="mt-14 border-t border-white/[0.08] pt-8">
          <h2 className="font-display text-xl font-semibold text-white mb-4">
            Your Personal Ratings
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {workspace.ratings.map((r) => (
              <button
                key={r.mediaKey}
                type="button"
                onClick={() => onSelectMedia(r.mediaKey)}
                className="flex min-h-[52px] items-center justify-between rounded-lg border border-white/[0.08] bg-[#111318] px-4 py-3 text-left hover:border-orange-500/40 transition-colors"
              >
                <span className="text-sm font-medium text-white truncate pr-3">{r.title}</span>
                <span className="font-mono text-sm font-semibold text-orange-400 tabular-nums shrink-0">
                  {r.score}/10
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
