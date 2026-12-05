import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Eye,
  Heart,
  ListPlus,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react';
import { MediaItem, SimilarityGroupResult } from '../types/media';
import { useApp } from '../context/AppContext';
import { PosterImage } from '../components/media/PosterImage';
import { MediaCard } from '../components/cards/MediaCard';
import { AddToListModal } from '../components/dialogs/AddToListModal';

interface DetailPageProps {
  mediaKey: string;
  onBack: () => void;
  onSelectMedia: (key: string) => void;
  onFindSimilar: (key: string) => void;
}

interface ReviewEntry {
  id: number;
  authorName: string;
  headline: string;
  body: string;
  score: number | null;
  createdAt: string;
}

const REGIONS = [
  { code: 'IN', label: 'India (IN)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'JP', label: 'Japan (JP)' },
  { code: 'KR', label: 'South Korea (KR)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'AU', label: 'Australia (AU)' },
];

export function DetailPage({
  mediaKey,
  onBack,
  onSelectMedia,
  onFindSimilar,
}: DetailPageProps) {
  const {
    user,
    workspace,
    region,
    setRegion,
    getToken,
    addToWatchlist,
    removeFromWatchlist,
    markAsWatched,
    toggleFavourite,
    rateMedia,
    showToast,
  } = useApp();

  const [item, setItem] = useState<MediaItem | null>(null);
  const [reviews, setReviews] = useState<ReviewEntry[]>([]);
  const [similar, setSimilar] = useState<SimilarityGroupResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [listModalOpen, setListModalOpen] = useState(false);

  const [reviewHeadline, setReviewHeadline] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewScore, setReviewScore] = useState('8');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      fetch(`/api/media/${encodeURIComponent(mediaKey)}?region=${encodeURIComponent(region)}`).then(
        async (r) => {
          if (!r.ok) throw new Error('Title details could not be loaded.');
          return r.json();
        }
      ),
      fetch(`/api/similar/${encodeURIComponent(mediaKey)}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([detailData, similarData]) => {
        if (active) {
          setItem(detailData.item);
          setReviews(detailData.reviews || []);
          setSimilar(similarData);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load title details.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [mediaKey, region]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="h-[340px] w-full animate-pulse rounded-2xl bg-[#14161C]" />
        <div className="h-8 w-1/3 animate-pulse rounded bg-white/10" />
        <div className="h-24 w-2/3 animate-pulse rounded bg-white/5" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-white">Title Unavailable</h1>
        <p className="mt-2 text-sm text-zinc-400">{error || 'This title could not be found.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950"
        >
          Go Back
        </button>
      </div>
    );
  }

  const inWatchlist = workspace.watchlist.some((w) => w.mediaKey === item.key);
  const isWatched = workspace.watchHistory.some((h) => h.mediaKey === item.key);
  const isFavourited = workspace.favourites.some((f) => f.mediaKey === item.key);
  const userRating = workspace.ratings.find((r) => r.mediaKey === item.key)?.score ?? null;

  const regionWatch = item.watchProviders?.[region];
  const primaryTrailer = item.trailers?.[0] || null;

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?media=${encodeURIComponent(item.key)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Share link copied to clipboard');
    } catch {
      showToast(`Share URL ready: ${item.title}`);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Sign in on Profile to publish a public review');
      return;
    }
    if (!reviewHeadline.trim() || !reviewBody.trim()) return;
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
          headline: reviewHeadline.trim(),
          body: reviewBody.trim(),
          score: Number(reviewScore),
          isPublic: true,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setReviews((prev) => [data.review, ...prev]);
        setReviewHeadline('');
        setReviewBody('');
        showToast('Review published');
      } else {
        showToast('Unable to publish review');
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const combinedSimilar = [
    ...(similar?.relatedFranchise || []),
    ...(similar?.sameCreatorOrDirector || []),
    ...(similar?.similarMovies || []),
    ...(similar?.similarSeries || []),
    ...(similar?.relatedAnime || []),
  ].filter((v, idx, arr) => arr.findIndex((x) => x.item.key === v.item.key) === idx).slice(0, 8);

  return (
    <div className="pb-20">
      {/* Backdrop Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div className="absolute inset-0">
          <PosterImage
            src={item.backdropUrl || item.posterUrl}
            alt={`${item.title} backdrop`}
            titleFallback={item.title}
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0F] via-[#0B0C0F]/80 to-[#0B0C0F]/50" />
        </div>

        <div className="relative mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_1fr] items-start">
            <div className="aspect-[3/4] w-48 sm:w-60 overflow-hidden rounded-2xl border border-white/12 bg-[#14161C] shadow-2xl">
              <PosterImage
                src={item.posterUrl}
                alt={`${item.title} poster`}
                titleFallback={item.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div>
              <p className="text-xs font-medium text-orange-400">
                {item.industry} · {item.subCategory}
              </p>

              <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-white [text-wrap:balance]">
                {item.title}
              </h1>

              {item.originalTitle && item.originalTitle !== item.title && (
                <p className="mt-1 text-sm text-zinc-400">
                  Original title: {item.originalTitle}
                </p>
              )}

              {item.tagline && (
                <p className="mt-2 text-sm italic text-zinc-300">"{item.tagline}"</p>
              )}

              {/* Unboxed Metadata Strip */}
              <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-zinc-300 tabular-nums">
                <span>{item.releaseDate || item.releaseYear || 'Release TBA'}</span>
                {item.runtimeMinutes && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{item.runtimeMinutes} min</span>
                  </>
                )}
                {item.episodeDuration && !item.runtimeMinutes && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{item.episodeDuration} min/ep</span>
                  </>
                )}
                {item.seasons && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.seasons} {item.seasons === 1 ? 'Season' : 'Seasons'}
                    </span>
                  </>
                )}
                {item.episodes && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.episodes} {item.episodes === 1 ? 'Episode' : 'Episodes'}
                    </span>
                  </>
                )}
                {item.rating !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      <Star className="h-4 w-4 fill-orange-400 text-orange-400" aria-hidden="true" />
                      {item.rating.toFixed(1)}
                      <span className="font-normal text-zinc-400">
                        ({item.ratingSource}{item.ratingCount > 0 ? `, ${item.ratingCount.toLocaleString()} votes` : ''})
                      </span>
                    </span>
                  </>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                <span>Genres: {item.genres.join(', ') || 'General'}</span>
                <span aria-hidden="true">·</span>
                <span>Language: {item.originalLanguage.toUpperCase()}</span>
                {item.countries.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Country: {item.countries.join(', ')}</span>
                  </>
                )}
                {item.popularity > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Popularity: {Math.round(item.popularity)}</span>
                  </>
                )}
              </div>

              <p className="mt-5 text-sm sm:text-base leading-relaxed text-zinc-200 max-w-3xl">
                {item.overview}
              </p>

              {/* Interactive Action Controls */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => (inWatchlist ? removeFromWatchlist(item.key) : addToWatchlist(item))}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                    inWatchlist
                      ? 'bg-orange-500 text-zinc-950'
                      : 'bg-white text-zinc-950 hover:bg-zinc-200'
                  }`}
                >
                  {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                </button>

                <button
                  type="button"
                  onClick={() => markAsWatched(item)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                    isWatched
                      ? 'border-orange-500/60 bg-orange-500/15 text-orange-300'
                      : 'border-white/12 bg-[#14161C] text-zinc-200 hover:border-white/30'
                  }`}
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  {isWatched ? 'Watched' : 'Mark as Watched'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleFavourite(item)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                    isFavourited
                      ? 'border-orange-500/60 bg-orange-500/15 text-orange-300'
                      : 'border-white/12 bg-[#14161C] text-zinc-200 hover:border-white/30'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavourited ? 'fill-current' : ''}`} aria-hidden="true" />
                  {isFavourited ? 'Favourited' : 'Favourite'}
                </button>

                <button
                  type="button"
                  onClick={() => setListModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#14161C] px-3.5 py-2.5 text-xs font-medium text-zinc-200 hover:border-white/30"
                >
                  <ListPlus className="h-4 w-4" aria-hidden="true" />
                  Add to List
                </button>

                <button
                  type="button"
                  onClick={() => onFindSimilar(item.key)}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#14161C] px-3.5 py-2.5 text-xs font-medium text-orange-300 hover:border-orange-500/50"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Similar Titles
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share title"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#14161C] px-3.5 py-2.5 text-xs font-medium text-zinc-200 hover:border-white/30"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  Share
                </button>
              </div>

              {/* Personal 1-10 Rating Selector */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="text-xs text-zinc-400 mr-1">Your rating:</span>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => rateMedia(item, num)}
                    aria-label={`Rate ${num} out of 10`}
                    className={`h-7 w-7 rounded text-xs font-mono tabular-nums transition-colors ${
                      userRating === num
                        ? 'bg-orange-500 text-zinc-950 font-semibold'
                        : 'bg-[#14161C] border border-white/10 text-zinc-300 hover:border-orange-500/50'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8 space-y-12">
        {/* Where to Watch + Official Trailer */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Where to Watch */}
          <section className="rounded-2xl border border-white/10 bg-[#12141A] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Where to Watch</h2>
                <p className="text-xs text-zinc-400">
                  Verified streaming availability by region
                </p>
              </div>
              <div>
                <label htmlFor="detail-region-select" className="sr-only">
                  Streaming country region
                </label>
                <select
                  id="detail-region-select"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="h-9 rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-xs text-white"
                >
                  {REGIONS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {regionWatch && regionWatch.providers.length > 0 ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {regionWatch.providers.map((p) => (
                    <div
                      key={`${p.id}-${p.availabilityType}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#181B22] p-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {p.logoUrl && (
                          <img
                            src={p.logoUrl}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">{p.name}</p>
                          <p className="text-xs text-zinc-400 capitalize">
                            {p.availabilityType} · {region}
                          </p>
                        </div>
                      </div>
                      {p.link && (
                        <a
                          href={p.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-orange-400 hover:text-orange-300 shrink-0"
                        >
                          Open
                        </a>
                      )}
                    </div>
                  ))}
                </div>
                {regionWatch.link && (
                  <p className="text-xs text-zinc-500">
                    Provider metadata sourced from TMDB / JustWatch.
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.06] bg-[#0B0C0F] p-5 text-sm text-zinc-400">
                Streaming availability is currently unavailable.
              </div>
            )}
          </section>

          {/* Official Trailer */}
          <section className="rounded-2xl border border-white/10 bg-[#12141A] p-6">
            <h2 className="font-display text-lg font-semibold text-white mb-1">Official Trailer</h2>
            <p className="text-xs text-zinc-400 mb-4">
              Embedded directly from official studio or distributor metadata
            </p>

            {primaryTrailer ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
                <iframe
                  src={primaryTrailer.embedUrl}
                  title={primaryTrailer.name}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
            ) : (
              <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-white/[0.06] bg-[#0B0C0F] p-6 text-center text-sm text-zinc-400">
                No official embeddable trailer is currently available for this title.
              </div>
            )}
          </section>
        </div>

        {/* Credits, Production & Cast */}
        <section className="border-t border-white/[0.08] pt-8">
          <h2 className="font-display text-xl font-semibold text-white mb-5">
            Creative Team & Cast
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 text-sm">
            {item.director && (
              <div className="rounded-xl border border-white/[0.08] bg-[#12141A] p-4">
                <p className="text-xs text-zinc-400">Director</p>
                <p className="mt-1 font-medium text-white">{item.director}</p>
              </div>
            )}
            {item.creators.length > 0 && (
              <div className="rounded-xl border border-white/[0.08] bg-[#12141A] p-4">
                <p className="text-xs text-zinc-400">Creators</p>
                <p className="mt-1 font-medium text-white">{item.creators.join(', ')}</p>
              </div>
            )}
            {item.writers.length > 0 && (
              <div className="rounded-xl border border-white/[0.08] bg-[#12141A] p-4">
                <p className="text-xs text-zinc-400">Writers</p>
                <p className="mt-1 font-medium text-white">{item.writers.join(', ')}</p>
              </div>
            )}
            {item.productionCompanies.length > 0 && (
              <div className="rounded-xl border border-white/[0.08] bg-[#12141A] p-4">
                <p className="text-xs text-zinc-400">Studios & Production</p>
                <p className="mt-1 font-medium text-white">
                  {item.productionCompanies.slice(0, 3).join(', ')}
                </p>
              </div>
            )}
          </div>

          {item.cast.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
              {item.cast.map((member) => (
                <div
                  key={member.id}
                  className="rounded-xl border border-white/[0.08] bg-[#12141A] p-3"
                >
                  <p className="text-sm font-medium text-white line-clamp-1">{member.name}</p>
                  <p className="mt-0.5 text-xs text-zinc-400 line-clamp-1">{member.character}</p>
                  {member.voiceActor && (
                    <p className="mt-1 text-[11px] text-orange-300/90 line-clamp-1">
                      VA: {member.voiceActor.name}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related / Sequels */}
        {item.relations.length > 0 && (
          <section className="border-t border-white/[0.08] pt-8">
            <h2 className="font-display text-xl font-semibold text-white mb-4">
              Related Titles & Franchises
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {item.relations.slice(0, 6).map((rel) => (
                <button
                  key={`${rel.key}-${rel.relationType}`}
                  type="button"
                  onClick={() => onSelectMedia(rel.key)}
                  className="group text-left"
                >
                  <div className="aspect-[3/4] overflow-hidden rounded-xl border border-white/10 bg-[#14161C] group-hover:border-orange-500/40">
                    <PosterImage
                      src={rel.posterUrl}
                      alt={rel.title}
                      titleFallback={rel.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="mt-2 text-xs font-medium text-orange-400">{rel.relationType}</p>
                  <p className="text-sm font-medium text-white line-clamp-1">{rel.title}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Similar Recommendations */}
        {combinedSimilar.length > 0 && (
          <section className="border-t border-white/[0.08] pt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-white">
                Similar Recommendations
              </h2>
              <button
                type="button"
                onClick={() => onFindSimilar(item.key)}
                className="text-xs font-medium text-orange-400 hover:text-orange-300"
              >
                Explore full similarity breakdown
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {combinedSimilar.slice(0, 4).map((rec) => (
                <MediaCard
                  key={rec.item.key}
                  item={rec.item}
                  reason={rec.reasons[0]}
                  onSelect={onSelectMedia}
                />
              ))}
            </div>
          </section>
        )}

        {/* Community Reviews */}
        <section className="border-t border-white/[0.08] pt-8">
          <h2 className="font-display text-xl font-semibold text-white mb-4">
            Community Reviews
          </h2>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <div className="rounded-xl border border-white/[0.08] bg-[#12141A] p-6 text-sm text-zinc-400">
                  No community reviews yet for {item.title}. Be the first to share your perspective.
                </div>
              ) : (
                reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-xl border border-white/[0.08] bg-[#12141A] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-white">
                        {rev.headline}
                      </h3>
                      {rev.score !== null && (
                        <span className="font-mono text-xs font-semibold text-orange-400 tabular-nums">
                          {rev.score}/10
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      By {rev.authorName} · {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-300">{rev.body}</p>
                  </article>
                ))
              )}
            </div>

            <form
              onSubmit={handleSubmitReview}
              className="rounded-2xl border border-white/10 bg-[#12141A] p-5 h-fit space-y-3"
            >
              <h3 className="font-display text-base font-semibold text-white">Write a Review</h3>
              <div>
                <label htmlFor="review-headline" className="block text-xs text-zinc-400 mb-1">
                  Headline
                </label>
                <input
                  id="review-headline"
                  type="text"
                  required
                  value={reviewHeadline}
                  onChange={(e) => setReviewHeadline(e.target.value)}
                  placeholder="Sum up your thoughts"
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="review-score" className="block text-xs text-zinc-400 mb-1">
                  Score (1–10)
                </label>
                <select
                  id="review-score"
                  value={reviewScore}
                  onChange={(e) => setReviewScore(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
                >
                  {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 10
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="review-body" className="block text-xs text-zinc-400 mb-1">
                  Review
                </label>
                <textarea
                  id="review-body"
                  rows={4}
                  required
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                  placeholder={user ? 'Share what worked for you...' : 'Sign in to post a review...'}
                  className="w-full rounded-lg border border-white/10 bg-[#0B0C0F] p-3 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-lg bg-orange-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400 disabled:opacity-50"
              >
                {submittingReview ? 'Publishing...' : user ? 'Publish Review' : 'Sign In to Publish'}
              </button>
            </form>
          </div>
        </section>
      </div>

      {listModalOpen && (
        <AddToListModal item={item} onClose={() => setListModalOpen(false)} />
      )}
    </div>
  );
}
