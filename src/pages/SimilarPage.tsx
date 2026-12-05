import { useEffect, useState } from 'react';
import { Search, Sparkles, Star } from 'lucide-react';
import { MediaCard } from '../components/cards/MediaCard';
import { PosterImage } from '../components/media/PosterImage';
import { MediaCardSkeleton } from '../components/ui/Skeleton';
import type { MediaItem, RecommendedMediaItem, SimilarityGroupResult } from '../types/media';

interface SimilarPageProps {
  initialAnchorKey: string | null;
  onSelectMedia: (key: string) => void;
  onAnchorChange?: (anchorKey: string | null) => void;
}

const STARTER_ANCHORS = [
  { key: 'catalog:movie:parasite-2019', label: 'Parasite' },
  { key: 'catalog:movie:andhadhun-2018', label: 'Andhadhun' },
  { key: 'catalog:movie:vikram-2022', label: 'Vikram' },
  { key: 'catalog:movie:inception-2010', label: 'Inception' },
  { key: 'catalog:tv:severance-2022', label: 'Severance' },
  { key: 'catalog:tv:signal-2016', label: 'Signal' },
];

export function SimilarPage({
  initialAnchorKey,
  onSelectMedia,
  onAnchorChange,
}: SimilarPageProps) {
  const [anchorKey, setAnchorKey] = useState<string | null>(initialAnchorKey);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<MediaItem[]>([]);
  const [searching, setSearching] = useState(false);

  const [result, setResult] = useState<SimilarityGroupResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialAnchorKey) setAnchorKey(initialAnchorKey);
  }, [initialAnchorKey]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchHits([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        setSearchHits((data.items || []).slice(0, 8));
      } catch {
        // ignore abort
      } finally {
        setSearching(false);
      }
    }, 240);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  useEffect(() => {
    if (!anchorKey) {
      setResult(null);
      return;
    }
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/similar/${encodeURIComponent(anchorKey)}`);
        if (!res.ok) throw new Error('Similar lookup failed');
        const data = await res.json();
        if (active) setResult(data);
      } catch {
        if (active) setResult(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [anchorKey]);

  const pickAnchor = (key: string) => {
    setAnchorKey(key);
    setSearchQuery('');
    setSearchHits([]);
    onAnchorChange?.(key);
  };

  const renderGroup = (title: string, subtitle: string, list: RecommendedMediaItem[]) => {
    if (!list || list.length === 0) return null;
    return (
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">{title}</h2>
          <p className="text-xs text-[#8B968D] mt-0.5">{subtitle}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
          {list.map((rec) => (
            <MediaCard
              key={rec.item.key}
              item={rec.item}
              onSelect={onSelectMedia}
              matchScore={rec.matchScore}
              reason={rec.reasons[0]}
            />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 py-8 pb-16 space-y-8">
      {/* Header & Anchor Search */}
      <section className="rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-6 sm:p-8 space-y-5">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
            <Sparkles className="h-3.5 w-3.5" />
            Medium-Aware Similarity Engine
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F0F1E9]">
            Find Titles Like Something You Loved
          </h1>
          <p className="mt-1 text-sm text-[#B8C1B6]">
            Search any film, television series, or anime. Live-action cinema stays matched to live-action cinema without unrelated anime pollution.
          </p>
        </div>

        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8B968D]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type a movie, show, or anime title..."
            className="h-11 w-full rounded-xl border border-[rgba(232,238,228,0.14)] bg-[#171D19] pl-10 pr-4 text-sm text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
          />

          {(searching || searchHits.length > 0) && (
            <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-xl border border-[rgba(232,238,228,0.14)] bg-[#222A24] p-2 shadow-2xl">
              {searching ? (
                <p className="p-3 text-center text-xs text-[#8B968D]">Searching...</p>
              ) : (
                searchHits.map((hit) => (
                  <button
                    key={hit.key}
                    type="button"
                    onClick={() => pickAnchor(hit.key)}
                    className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-[#2B352D]"
                  >
                    <PosterImage
                      src={hit.posterUrl}
                      alt={hit.title}
                      titleFallback={hit.title}
                      className="h-12 w-8 shrink-0 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#F0F1E9] truncate">{hit.title}</p>
                      <p className="text-xs text-[#8B968D]">
                        {[hit.releaseYear, hit.subCategory, hit.region !== 'UNKNOWN' ? hit.industry : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#8B968D]">Try an anchor:</span>
          {STARTER_ANCHORS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => pickAnchor(s.key)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                anchorKey === s.key
                  ? 'border-[#A3B9A4] bg-[#A3B9A4]/18 text-[#F0F1E9]'
                  : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {/* Anchor Summary & Categorized Matches */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : result ? (
        <div className="space-y-10">
          {/* Anchor Summary */}
          <div className="flex flex-col sm:flex-row items-start gap-5 rounded-2xl border border-[#A3B9A4]/25 bg-[#222A24] p-5">
            <button
              type="button"
              onClick={() => onSelectMedia(result.anchor.key)}
              className="shrink-0 overflow-hidden rounded-xl border border-[rgba(232,238,228,0.12)]"
            >
              <PosterImage
                src={result.anchor.posterUrl}
                alt={result.anchor.title}
                titleFallback={result.anchor.title}
                className="h-36 w-24 object-cover"
              />
            </button>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
                Reference Title
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectMedia(result.anchor.key)}
                  className="font-display text-2xl font-semibold text-[#F0F1E9] hover:text-[#A3B9A4] transition-colors"
                >
                  {result.anchor.title}
                </button>
                {result.anchor.rating !== null && (
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#C6AD7C]">
                    <Star className="h-3.5 w-3.5 fill-[#C6AD7C] text-[#C6AD7C]" />
                    {result.anchor.rating.toFixed(1)}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#8B968D]">
                {[
                  result.anchor.releaseYear,
                  result.anchor.subCategory,
                  result.anchor.region !== 'UNKNOWN' ? result.anchor.industry : null,
                  result.anchor.genres.slice(0, 3).join(', '),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <p className="text-sm text-[#B8C1B6] line-clamp-2 max-w-3xl">
                {result.anchor.overview}
              </p>
            </div>
          </div>

          {renderGroup(
            'Related Franchise & Adaptations',
            'Direct relations, sequels, prequels, and verified provider connections.',
            result.relatedFranchise
          )}
          {renderGroup(
            'Same Director or Creator',
            'Other works from the same filmmaker or creative team.',
            result.sameCreatorOrDirector
          )}
          {renderGroup(
            'Similar Feature Films',
            'Films aligned in tone, genre, and thematic DNA.',
            result.similarMovies
          )}
          {renderGroup(
            'Similar TV & Web Series',
            'Episodic series sharing narrative texture and atmosphere.',
            result.similarSeries
          )}
          {renderGroup(
            'Related Anime',
            'Verified anime matches sharing studio, themes, or AniList connections.',
            result.relatedAnime
          )}
          {renderGroup(
            'Shared Genre & Atmosphere',
            'Broader matches across shared genres and moods.',
            result.sameGenre
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] p-12 text-center text-sm text-[#8B968D]">
          Search above or select any starter anchor to explore accurate, medium-aware similar titles.
        </div>
      )}
    </div>
  );
}
