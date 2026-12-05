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
    <div className="mx-auto max-w-[1160px] px-4 py-8 pb-20 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Profile & Viewing Preferences
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {user
              ? `Signed in as ${user.email}`
              : 'Browsing as guest. Sign in with Google to save your watchlists and preferences across sessions.'}
          </p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#14161C] px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:border-red-400/50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={signInWithGoogle}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign In with Google
          </button>
        )}
      </div>

      {/* Stats Summary */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Watchlist', value: workspace.watchlist.length },
          { label: 'Watched', value: workspace.watchHistory.length },
          { label: 'Favourites', value: workspace.favourites.length },
          { label: 'Personal Ratings', value: workspace.ratings.length },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-white/[0.08] bg-[#12141A] p-4">
            <p className="text-xs text-zinc-400">{stat.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSave} className="mt-8 space-y-8">
        <section className="rounded-2xl border border-white/10 bg-[#12141A] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-white">Account Identity & Region</h2>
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
                className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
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
                className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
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
              className="w-full rounded-lg border border-white/10 bg-[#0B0C0F] p-3 text-sm text-white"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-zinc-200">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
            Allow public profile visibility for shared lists and reviews
          </label>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#12141A] p-6 space-y-6">
          <h2 className="font-display text-lg font-semibold text-white">Discovery Preferences</h2>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2">Preferred Industries</p>
            <div className="flex flex-wrap gap-2">
              {INDUSTRIES.map((ind) => {
                const active = preferredIndustries.includes(ind);
                return (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => toggleVal(preferredIndustries, ind, setPreferredIndustries)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'bg-[#191C24] text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {ind}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2">Favourite Genres</p>
            <div className="flex flex-wrap gap-2">
              {GENRES.map((g) => {
                const active = favoriteGenres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleVal(favoriteGenres, g, setFavoriteGenres)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'bg-[#191C24] text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2">Preferred Languages</p>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => {
                const active = preferredLanguages.includes(l.code);
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => toggleVal(preferredLanguages, l.code, setPreferredLanguages)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'bg-[#191C24] text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pref-dub" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Dubbing Preference
              </label>
              <select
                id="pref-dub"
                value={dubbingPreference}
                onChange={(e) => setDubbingPreference(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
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
                className="w-full accent-orange-500 mt-2"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-zinc-200">
            <input
              type="checkbox"
              checked={excludeWatched}
              onChange={(e) => setExcludeWatched(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
            Automatically exclude watched titles from recommendations
          </label>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-orange-400 disabled:opacity-50"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>

      {/* Personal Ratings List */}
      {workspace.ratings.length > 0 && (
        <section className="mt-12 border-t border-white/[0.08] pt-8">
          <h2 className="font-display text-xl font-semibold text-white mb-4">
            Your Personal Ratings
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {workspace.ratings.map((r) => (
              <button
                key={r.mediaKey}
                type="button"
                onClick={() => onSelectMedia(r.mediaKey)}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12141A] p-4 text-left hover:border-orange-500/40"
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
