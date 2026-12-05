import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  Globe,
  Heart,
  ListPlus,
  Play,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  Tv,
  Users,
} from 'lucide-react';
import { AddToListModal } from '../components/dialogs/AddToListModal';
import { PosterImage } from '../components/media/PosterImage';
import { useApp } from '../context/AppContext';
import { formatPageTitle } from '../lib/brand';
import { getLanguageDisplayName } from '../lib/classification';
import type { MediaItem, WatchlistStatus } from '../types/media';

interface CommunityReview {
  id: number;
  authorName: string;
  headline: string;
  body: string;
  score: number | null;
  createdAt: string;
}

interface DetailPageProps {
  mediaKey: string;
  onBack: () => void;
  onSelectMedia: (key: string) => void;
  onFindSimilar: (key: string) => void;
}

const WATCHLIST_STATUS_OPTIONS: Array<{ value: WatchlistStatus; label: string }> = [
  { value: 'plan_to_watch', label: 'Plan to Watch' },
  { value: 'watching', label: 'Watching' },
  { value: 'completed', label: 'Completed' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'dropped', label: 'Dropped' },
];

const AVAILABILITY_LABELS: Record<string, string> = {
  stream: 'Stream',
  free: 'Free',
  ads: 'With Ads',
  rent: 'Rent',
  buy: 'Buy',
};

export function DetailPage({
  mediaKey,
  onBack,
  onSelectMedia,
  onFindSimilar,
}: DetailPageProps) {
  const {
    user,
    region,
    workspace,
    getToken,
    addToWatchlist,
    updateWatchlistStatus,
    removeFromWatchlist,
    markAsWatched,
    removeFromHistory,
    toggleFavourite,
    rateMedia,
    setRecommendationFeedback,
    signInWithGoogle,
    showToast,
  } = useApp();

  const [item, setItem] = useState<MediaItem | null>(null);
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTrailerIdx, setActiveTrailerIdx] = useState<number | null>(null);
  const [listModalOpen, setListModalOpen] = useState(false);
  const [selectedVaLang, setSelectedVaLang] = useState<string>('Japanese');

  // Review form state
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [reviewScore, setReviewScore] = useState<number>(8);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActiveTrailerIdx(null);
    (async () => {
      try {
        const res = await fetch(
          `/api/media/${encodeURIComponent(mediaKey)}?region=${encodeURIComponent(region)}`
        );
        if (!res.ok) throw new Error('Title could not be loaded.');
        const data = await res.json();
        if (active) {
          setItem(data.item);
          setReviews(data.reviews || []);
          if (data.item?.title) {
            document.title = formatPageTitle(data.item.title);
          }
        }
      } catch (err: any) {
        if (active) setError(err?.message || 'Unable to load details.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [mediaKey, region]);

  // Available Voice Actor languages for Anime character section
  const availableVaLanguages = useMemo(() => {
    if (!item?.characters?.length) return [];
    const counts = new Map<string, number>();
    for (const ch of item.characters) {
      for (const va of ch.voiceActors) {
        if (!va.language) continue;
        counts.set(va.language, (counts.get(va.language) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => {
        if (a[0] === 'Japanese') return -1;
        if (b[0] === 'Japanese') return 1;
        if (a[0] === 'English') return -1;
        if (b[0] === 'English') return 1;
        return b[1] - a[1];
      })
      .map(([lang]) => lang);
  }, [item?.characters]);

  useEffect(() => {
    if (availableVaLanguages.length > 0 && !availableVaLanguages.includes(selectedVaLang)) {
      setSelectedVaLang(availableVaLanguages[0]);
    }
  }, [availableVaLanguages, selectedVaLang]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !headline.trim() || !body.trim()) return;
    if (!user) {
      showToast('Sign in to publish community reviews.');
      return;
    }
    setSubmittingReview(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/media/${encodeURIComponent(item.key)}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          headline: headline.trim(),
          body: body.trim(),
          score: reviewScore,
          isPublic: true,
        }),
      });
      if (!res.ok) throw new Error('Could not submit review');
      const data = await res.json();
      setReviews((prev) => [data.review, ...prev]);
      setHeadline('');
      setBody('');
      showToast('Review published');
    } catch {
      showToast('Failed to publish review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 py-10 animate-pulse space-y-6">
        <div className="h-8 w-32 rounded bg-[#222A24]" />
        <div className="h-[340px] w-full rounded-2xl bg-[#222A24]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 h-64 rounded-2xl bg-[#222A24]" />
          <div className="lg:col-span-4 h-64 rounded-2xl bg-[#222A24]" />
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 py-20 text-center">
        <p className="font-display text-xl font-semibold text-[#F0F1E9]">Title not found</p>
        <p className="mt-2 text-sm text-[#8B968D]">{error}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 rounded-lg bg-[#A3B9A4] px-4 py-2 text-sm font-semibold text-[#171D19]"
        >
          Go Back
        </button>
      </div>
    );
  }

  const watchlistEntry = workspace.watchlist.find((w) => w.mediaKey === item.key);
  const isWatched = workspace.watchHistory.some((h) => h.mediaKey === item.key);
  const isFavourite = workspace.favourites.some((f) => f.mediaKey === item.key);
  const userRating = workspace.ratings.find((r) => r.mediaKey === item.key)?.score ?? null;
  const currentFeedback = workspace.feedback.find((f) => f.mediaKey === item.key)?.sentiment ?? null;

  const isAnime = item.medium === 'anime';
  const isSeries = item.format === 'series' || item.format === 'tv_short';
  const regionAvailability =
    item.watchProviders[region] ||
    item.watchProviders.IN ||
    item.watchProviders.US ||
    Object.values(item.watchProviders)[0] ||
    null;

  const langDisplay = getLanguageDisplayName(item.originalLanguage);

  return (
    <div className="pb-16">
      {/* Cinematic Header Banner */}
      <section className="relative overflow-hidden border-b border-[rgba(232,238,228,0.10)] bg-[#171D19]">
        {item.backdropUrl && (
          <div className="absolute inset-0">
            <img
              src={item.backdropUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#171D19] via-[#171D19]/85 to-[#171D19]/65" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171D19] via-transparent to-[#171D19]/40" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
          <button
            type="button"
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#222A24]/90 px-3 py-1.5 text-xs font-medium text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            {/* Poster */}
            <div className="md:col-span-4 lg:col-span-3">
              <div className="mx-auto max-w-[260px] md:max-w-none overflow-hidden rounded-2xl border border-[rgba(232,238,228,0.14)] bg-[#222A24] shadow-2xl">
                <PosterImage
                  src={item.posterUrl}
                  alt={item.title}
                  titleFallback={item.title}
                  className="aspect-[2/3] w-full object-cover"
                />
              </div>
            </div>

            {/* Core Metadata & Actions */}
            <div className="md:col-span-8 lg:col-span-9 space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#A3B9A4]">
                  <span className="inline-flex items-center gap-1 uppercase tracking-[0.12em]">
                    {isAnime ? <Tv className="h-3.5 w-3.5" /> : <Film className="h-3.5 w-3.5" />}
                    {item.subCategory}
                  </span>
                  {item.region !== 'UNKNOWN' && (
                    <>
                      <span className="text-[#8B968D]">·</span>
                      <span className="text-[#B8C1B6]">{item.industry}</span>
                    </>
                  )}
                  {langDisplay && (
                    <>
                      <span className="text-[#8B968D]">·</span>
                      <span className="text-[#B8C1B6]">{langDisplay}</span>
                    </>
                  )}
                  {item.animeSeason && (
                    <>
                      <span className="text-[#8B968D]">·</span>
                      <span className="text-[#C6AD7C]">{item.animeSeason}</span>
                    </>
                  )}
                </div>

                <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#F0F1E9] leading-[1.08]">
                  {item.title}
                </h1>

                {item.originalTitle && item.originalTitle !== item.title && (
                  <p className="mt-1 text-sm text-[#8B968D]">{item.originalTitle}</p>
                )}

                {item.tagline && (
                  <p className="mt-2 text-sm italic text-[#B8C1B6]">&ldquo;{item.tagline}&rdquo;</p>
                )}
              </div>

              {/* Honest Metadata Strip */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#B8C1B6]">
                {item.rating !== null && (
                  <div className="inline-flex items-center gap-1.5">
                    <Star className="h-4 w-4 fill-[#C6AD7C] text-[#C6AD7C]" />
                    <span className="font-mono font-semibold tabular-nums text-[#F0F1E9]">
                      {item.rating.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#8B968D]">
                      {item.ratingSource}
                      {item.ratingCount !== null && item.ratingCount > 0
                        ? ` (${item.ratingCount.toLocaleString()} votes)`
                        : ''}
                    </span>
                  </div>
                )}

                {item.releaseYear && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-[#A3B9A4]" />
                    {item.releaseYear}
                  </span>
                )}

                {item.runtimeMinutes !== null && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#A3B9A4]" />
                    {item.runtimeMinutes} min
                  </span>
                )}

                {item.episodeDuration !== null && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#A3B9A4]" />
                    {item.episodeDuration} min / ep
                  </span>
                )}

                {item.seasons !== null && (
                  <span className="font-mono text-xs tabular-nums">
                    {item.seasons} {item.seasons === 1 ? 'Season' : 'Seasons'}
                  </span>
                )}

                {item.episodes !== null && (
                  <span className="font-mono text-xs tabular-nums">
                    {item.episodes} {item.episodes === 1 ? 'Episode' : 'Episodes'}
                  </span>
                )}

                {item.status && (
                  <span className="rounded-md border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-2 py-0.5 text-xs text-[#B8C1B6]">
                    {item.status.replace(/_/g, ' ')}
                  </span>
                )}
              </div>

              {/* Genres */}
              {item.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {item.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-md border border-[rgba(232,238,228,0.10)] bg-[#222A24] px-2.5 py-1 text-xs font-medium text-[#B8C1B6]"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              {/* Synopsis */}
              <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-[#B8C1B6]">
                {item.overview}
              </p>

              {/* Primary Library & Discovery Action Bar */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {watchlistEntry ? (
                  <div className="inline-flex items-center rounded-lg border border-[#A3B9A4]/50 bg-[#2B352D] overflow-hidden">
                    <span className="pl-3 pr-1.5 text-[#A3B9A4]">
                      <BookmarkCheck className="h-4 w-4" />
                    </span>
                    <select
                      value={watchlistEntry.status}
                      onChange={(e) =>
                        updateWatchlistStatus(item.key, e.target.value as WatchlistStatus)
                      }
                      aria-label="Watchlist status"
                      className="bg-transparent py-2 pr-2 text-xs font-semibold text-[#F0F1E9] focus:outline-none cursor-pointer"
                    >
                      {WATCHLIST_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value} className="bg-[#222A24]">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeFromWatchlist(item.key)}
                      className="border-l border-[rgba(232,238,228,0.12)] px-2.5 py-2 text-[11px] text-[#8B968D] hover:bg-[#333E35] hover:text-[#F0F1E9]"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => addToWatchlist(item, 'plan_to_watch')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#A3B9A4] px-4 py-2 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6] transition-colors"
                  >
                    <Bookmark className="h-4 w-4" />
                    Add to Watchlist
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => (isWatched ? removeFromHistory(item.key) : markAsWatched(item))}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    isWatched
                      ? 'border-[#A3B9A4]/60 bg-[#A3B9A4]/15 text-[#F0F1E9]'
                      : 'border-[rgba(232,238,228,0.14)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 text-[#A3B9A4]" />
                  {isWatched ? 'Watched' : 'Mark Watched'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleFavourite(item)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    isFavourite
                      ? 'border-[#C6AD7C]/60 bg-[#C6AD7C]/15 text-[#F0F1E9]'
                      : 'border-[rgba(232,238,228,0.14)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9]'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isFavourite ? 'fill-[#C6AD7C] text-[#C6AD7C]' : ''}`}
                  />
                  {isFavourite ? 'Favourited' : 'Favourite'}
                </button>

                <button
                  type="button"
                  onClick={() => setListModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#222A24] px-3.5 py-2 text-xs font-medium text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9] transition-colors"
                >
                  <ListPlus className="h-4 w-4" />
                  Add to List
                </button>

                <button
                  type="button"
                  onClick={() => onFindSimilar(item.key)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#222A24] px-3.5 py-2 text-xs font-medium text-[#A3B9A4] hover:bg-[#333E35] transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                  Find Similar
                </button>
              </div>

              {/* Personal Rating + Taste Feedback Strip */}
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[rgba(232,238,228,0.08)]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#8B968D]">Your Rating:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => rateMedia(item, num)}
                        className={`h-7 w-7 rounded-md font-mono text-xs font-semibold tabular-nums transition-colors ${
                          userRating === num
                            ? 'bg-[#C6AD7C] text-[#171D19]'
                            : userRating !== null && num <= userRating
                              ? 'bg-[#C6AD7C]/25 text-[#F0F1E9]'
                              : 'bg-[#222A24] text-[#8B968D] hover:bg-[#333E35] hover:text-[#F0F1E9]'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setRecommendationFeedback(item, currentFeedback === 'more' ? null : 'more')
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      currentFeedback === 'more'
                        ? 'border-[#A3B9A4]/60 bg-[#A3B9A4]/20 text-[#F0F1E9]'
                        : 'border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#8B968D] hover:text-[#F0F1E9]'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    More like this
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRecommendationFeedback(item, currentFeedback === 'less' ? null : 'less')
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      currentFeedback === 'less'
                        ? 'border-[#C6AD7C]/60 bg-[#C6AD7C]/15 text-[#F0F1E9]'
                        : 'border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#8B968D] hover:text-[#F0F1E9]'
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    Less like this
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Body Grid */}
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-10">
          {/* Official Trailers */}
          {item.trailers.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">Trailers &amp; Previews</h2>
              {activeTrailerIdx !== null && item.trailers[activeTrailerIdx] ? (
                <div className="overflow-hidden rounded-2xl border border-[rgba(232,238,228,0.12)] bg-[#222A24]">
                  <div className="aspect-video w-full">
                    <iframe
                      src={item.trailers[activeTrailerIdx].embedUrl}
                      title={item.trailers[activeTrailerIdx].name}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {item.trailers.map((tr, idx) => (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => setActiveTrailerIdx(idx)}
                      className="flex items-center gap-3 rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-4 text-left hover:border-[#A3B9A4]/40 hover:bg-[#2B352D] transition-colors"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#A3B9A4]/15 text-[#A3B9A4]">
                        <Play className="h-4 w-4 fill-current" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F0F1E9] truncate">{tr.name}</p>
                        <p className="text-xs text-[#8B968D]">
                          {tr.site} {tr.official ? '· Official' : ''}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* FORMAT-SPECIFIC CREDIT PRESENTATION */}
          {isAnime ? (
            /* ANIME: Separate Characters + Voice Actors grouped cleanly by language */
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
                    AniList Verified Credits
                  </p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[#F0F1E9]">
                    Characters &amp; Voice Actors
                  </h2>
                </div>

                {availableVaLanguages.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {availableVaLanguages.slice(0, 6).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setSelectedVaLang(lang)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                          selectedVaLang === lang
                            ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                            : 'border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#333E35]'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {item.characters && item.characters.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {item.characters.map((ch) => {
                    const matchedVa =
                      ch.voiceActors.find((v) => v.language === selectedVaLang) ||
                      ch.voiceActors[0] ||
                      null;
                    return (
                      <div
                        key={ch.id}
                        className="flex items-stretch justify-between gap-3 rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-3"
                      >
                        {/* Left: Character Identity */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {ch.imageUrl ? (
                            <img
                              src={ch.imageUrl}
                              alt={ch.name}
                              referrerPolicy="no-referrer"
                              className="h-14 w-11 shrink-0 rounded-lg object-cover bg-[#171D19]"
                            />
                          ) : (
                            <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded-lg bg-[#2B352D] text-[#8B968D]">
                              <Users className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#F0F1E9] truncate">{ch.name}</p>
                            <p className="text-[11px] uppercase tracking-wider text-[#A3B9A4] mt-0.5">
                              {ch.role.toLowerCase()}
                            </p>
                          </div>
                        </div>

                        {/* Right: Voice Actor Identity */}
                        <div className="flex items-center gap-3 min-w-0 flex-1 justify-end text-right border-l border-[rgba(232,238,228,0.08)] pl-3">
                          {matchedVa ? (
                            <>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#F0F1E9] truncate">
                                  {matchedVa.name}
                                </p>
                                <p className="text-[11px] text-[#8B968D] mt-0.5">
                                  VA · {matchedVa.language}
                                </p>
                              </div>
                              {matchedVa.imageUrl ? (
                                <img
                                  src={matchedVa.imageUrl}
                                  alt={matchedVa.name}
                                  referrerPolicy="no-referrer"
                                  className="h-14 w-11 shrink-0 rounded-lg object-cover bg-[#171D19]"
                                />
                              ) : (
                                <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded-lg bg-[#2B352D] text-[#8B968D]">
                                  <Users className="h-4 w-4" />
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-[#8B968D]">Voice actor unlisted</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-6 text-sm text-[#8B968D]">
                  Character and voice actor credits are unavailable for this anime entry.
                </div>
              )}
            </section>
          ) : (
            /* LIVE-ACTION FILM OR TELEVISION CAST */
            item.cast.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">
                  {isSeries ? 'Series Cast' : 'Top Cast'}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {item.cast.slice(0, 12).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center gap-3 rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-2.5"
                    >
                      {c.imageUrl ? (
                        <img
                          src={c.imageUrl}
                          alt={c.name}
                          referrerPolicy="no-referrer"
                          className="h-12 w-10 shrink-0 rounded-lg object-cover bg-[#171D19]"
                        />
                      ) : (
                        <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2B352D] text-[#8B968D]">
                          <Users className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F0F1E9] truncate">{c.name}</p>
                        <p className="text-[11px] text-[#8B968D] truncate">{c.character}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )
          )}

          {/* Related Titles */}
          {item.relations.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">
                {isAnime ? 'Related Anime & Recommendations' : 'Connected & Recommended'}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {item.relations.slice(0, 8).map((rel) => (
                  <button
                    key={`${rel.key}-${rel.relationType}`}
                    type="button"
                    onClick={() => onSelectMedia(rel.key)}
                    className="group text-left"
                  >
                    <div className="overflow-hidden rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24]">
                      <PosterImage
                        src={rel.posterUrl}
                        alt={rel.title}
                        titleFallback={rel.title}
                        className="aspect-[2/3] w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    </div>
                    <p className="mt-2 text-xs font-medium text-[#F0F1E9] line-clamp-1 group-hover:text-[#A3B9A4]">
                      {rel.title}
                    </p>
                    <p className="text-[11px] text-[#8B968D] truncate">
                      {rel.relationType.replace(/_/g, ' ')}
                      {rel.releaseYear ? ` · ${rel.releaseYear}` : ''}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Community Reviews */}
          <section className="space-y-5 border-t border-[rgba(232,238,228,0.10)] pt-8">
            <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">
              Community Reflections ({reviews.length})
            </h2>

            {user ? (
              <form
                onSubmit={handleSubmitReview}
                className="rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#A3B9A4]">
                    Write a Review
                  </p>
                  <label className="flex items-center gap-2 text-xs text-[#B8C1B6]">
                    Score:
                    <select
                      value={reviewScore}
                      onChange={(e) => setReviewScore(Number(e.target.value))}
                      className="rounded-md border border-[rgba(232,238,228,0.14)] bg-[#171D19] px-2 py-1 font-mono text-xs text-[#C6AD7C]"
                    >
                      {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((s) => (
                        <option key={s} value={s} className="bg-[#222A24]">
                          {s}/10
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Headline..."
                  className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-3.5 py-2 text-sm text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share what stood out—without spoiling the ending..."
                  className="w-full rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#171D19] px-3.5 py-2 text-sm text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingReview || !headline.trim() || !body.trim()}
                  className="rounded-lg bg-[#A3B9A4] px-4 py-2 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6] disabled:opacity-40"
                >
                  {submittingReview ? 'Publishing...' : 'Publish Review'}
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-4">
                <p className="text-xs text-[#B8C1B6]">
                  Sign in to share reviews and sync your ratings across devices.
                </p>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="shrink-0 rounded-lg bg-[#A3B9A4] px-3.5 py-1.5 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6]"
                >
                  Sign In
                </button>
              </div>
            )}

            {reviews.length > 0 && (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-display text-base font-semibold text-[#F0F1E9]">
                        {rev.headline}
                      </h3>
                      {rev.score !== null && (
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#C6AD7C]">
                          {rev.score}/10
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-[#B8C1B6]">{rev.body}</p>
                    <p className="text-[11px] text-[#8B968D]">
                      {rev.authorName} · {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Where to Watch + Production Facts */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Where to Watch */}
          <div className="rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F0F1E9]">
                Where to Watch
              </h2>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A3B9A4]">
                <Globe className="h-3.5 w-3.5" />
                {regionAvailability?.region || region}
              </span>
            </div>

            {regionAvailability && regionAvailability.providers.length > 0 ? (
              <div className="space-y-2.5">
                {regionAvailability.providers.slice(0, 8).map((p) => (
                  <div
                    key={`${p.id}-${p.availabilityType}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[rgba(232,238,228,0.08)] bg-[#171D19]/70 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {p.logoUrl && (
                        <img
                          src={p.logoUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-7 w-7 rounded-md object-cover shrink-0"
                        />
                      )}
                      <span className="text-xs font-medium text-[#F0F1E9] truncate">{p.name}</span>
                    </div>
                    <span className="rounded-md bg-[#2B352D] px-2 py-0.5 text-[11px] font-medium text-[#A3B9A4] shrink-0">
                      {AVAILABILITY_LABELS[p.availabilityType] || p.availabilityType}
                    </span>
                  </div>
                ))}
                {regionAvailability.link && (
                  <a
                    href={regionAvailability.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3B9A4] hover:underline pt-1"
                  >
                    View regional watch links
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[#8B968D]">
                No verified streaming availability listed for {region} right now. Try switching region in the top bar.
              </p>
            )}
          </div>

          {/* Format-Aware Credits & Production Facts */}
          <div className="rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-5 space-y-3.5 text-xs">
            <h2 className="font-display text-base font-semibold text-[#F0F1E9]">
              {isAnime ? 'Anime Details' : isSeries ? 'Series Facts' : 'Production Facts'}
            </h2>

            {item.director && (
              <div>
                <p className="text-[#8B968D] uppercase tracking-wider text-[10px]">Director</p>
                <p className="mt-0.5 text-sm text-[#F0F1E9]">{item.director}</p>
              </div>
            )}

            {item.creators.length > 0 && (
              <div>
                <p className="text-[#8B968D] uppercase tracking-wider text-[10px]">
                  {isAnime ? 'Staff & Creators' : 'Creators'}
                </p>
                <p className="mt-0.5 text-sm text-[#F0F1E9]">{item.creators.join(', ')}</p>
              </div>
            )}

            {item.writers.length > 0 && (
              <div>
                <p className="text-[#8B968D] uppercase tracking-wider text-[10px]">Writers</p>
                <p className="mt-0.5 text-sm text-[#F0F1E9]">{item.writers.join(', ')}</p>
              </div>
            )}

            {item.producers && item.producers.length > 0 && (
              <div>
                <p className="text-[#8B968D] uppercase tracking-wider text-[10px]">Producers</p>
                <p className="mt-0.5 text-sm text-[#F0F1E9]">{item.producers.join(', ')}</p>
              </div>
            )}

            {item.productionCompanies.length > 0 && (
              <div>
                <p className="text-[#8B968D] uppercase tracking-wider text-[10px]">
                  {isAnime ? 'Animation Studios' : isSeries ? 'Networks & Studios' : 'Studios'}
                </p>
                <p className="mt-0.5 text-sm text-[#F0F1E9]">
                  {item.productionCompanies.slice(0, 5).join(', ')}
                </p>
              </div>
            )}

            {item.spokenLanguages.length > 0 && (
              <div>
                <p className="text-[#8B968D] uppercase tracking-wider text-[10px]">Languages</p>
                <p className="mt-0.5 text-sm text-[#F0F1E9]">{item.spokenLanguages.join(', ')}</p>
              </div>
            )}

            {item.countries.length > 0 && (
              <div>
                <p className="text-[#8B968D] uppercase tracking-wider text-[10px]">Origin Country</p>
                <p className="mt-0.5 text-sm text-[#F0F1E9]">{item.countries.join(', ')}</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      <AddToListModal item={item} open={listModalOpen} onClose={() => setListModalOpen(false)} />
    </div>
  );
}
