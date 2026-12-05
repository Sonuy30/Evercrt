import { useEffect, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { MediaItem, RecommendedMediaItem, SimilarityGroupResult } from '../types/media';
import { MediaCard } from '../components/cards/MediaCard';
import { PosterImage } from '../components/media/PosterImage';
import { PosterGridSkeleton } from '../components/ui/Skeleton';

interface SimilarPageProps {
  initialAnchorKey?: string | null;
  onSelectMedia: (key: string) => void;
}

const QUICK_ANCHORS = [
  { key: 'catalog:movie:inception-2010', label: 'Inception' },
  { key: 'catalog:movie:parasite-2019', label: 'Parasite' },
  { key: 'catalog:movie:rrr-2022', label: 'RRR' },
  { key: 'catalog:tv:dark-2017', label: 'Dark' },
  { key: 'catalog:movie:andhadhun-2018', label: 'Andhadhun' },
  { key: 'anilist:anime:16498', label: 'Attack on Titan' },
];

export function SimilarPage({ initialAnchorKey, onSelectMedia }: SimilarPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [candidates, setCandidates] = useState<MediaItem[]>([]);
  const [searching, setSearching] = useState(false);

  const [anchorKey, setAnchorKey] = useState<string | null>(
    initialAnchorKey || 'catalog:movie:parasite-2019'
  );
  const [result, setResult] = useState<SimilarityGroupResult | null>(null);
  const [loadingSimilar, setLoadingSimilar] = useState(false);

  useEffect(() => {
    if (initialAnchorKey) {
      setAnchorKey(initialAnchorKey);
    }
  }, [initialAnchorKey]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setCandidates([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setCandidates(data.items || []);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!anchorKey) return;
    let active = true;
    setLoadingSimilar(true);
    fetch(`/api/similar/${encodeURIComponent(anchorKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active) {
          setResult(data);
          setLoadingSimilar(false);
        }
      })
      .catch(() => {
        if (active) setLoadingSimilar(false);
      });
    return () => {
      active = false;
    };
  }, [anchorKey]);

  const renderGroup = (title: string, items: RecommendedMediaItem[]) => {
    if (!items || items.length === 0) return null;
    return (
      <section className="pt-8 border-t border-white/[0.08]">
        <h2 className="font-display text-xl font-semibold text-white mb-5">{title}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {items.map((rec) => (
            <MediaCard
              key={rec.item.key}
              item={rec.item}
              reason={rec.reasons[0]}
              onSelect={onSelectMedia}
            />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 pb-20 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-medium text-orange-400">Similarity Explorer</p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Find Similar Movies, Series & Anime
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Search any movie, TV show, K-drama, or anime to uncover closely related titles, shared directors, and thematic matches.
        </p>

        {/* Disambiguation Search Box */}
        <div className="relative mt-5">
          <label htmlFor="similar-title-search" className="sr-only">
            Search a reference title
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            id="similar-title-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type a movie, show, anime, or K-drama name..."
            className="h-11 w-full rounded-md border border-white/12 bg-[#111318] pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
          />

          {(searching || candidates.length > 0) && searchQuery.trim() !== '' && (
            <div className="mt-2 rounded-lg border border-white/12 bg-[#111318] p-2 shadow-xl max-h-80 overflow-y-auto">
              {searching ? (
                <p className="p-3 text-xs text-zinc-400">Finding matching titles...</p>
              ) : (
                candidates.slice(0, 8).map((cand) => (
                  <button
                    key={cand.key}
                    type="button"
                    onClick={() => {
                      setAnchorKey(cand.key);
                      setSearchQuery('');
                      setCandidates([]);
                    }}
                    className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-white/[0.04]"
                  >
                    <div className="h-12 w-8 shrink-0 overflow-hidden rounded bg-[#171A21]">
                      <PosterImage
                        src={cand.posterUrl}
                        alt=""
                        titleFallback={cand.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{cand.title}</p>
                      <p className="truncate text-xs text-zinc-400 tabular-nums">
                        {cand.releaseYear || 'TBA'} · {cand.subCategory} · {cand.industry}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-orange-400 shrink-0">Select</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500">Quick picks:</span>
          {QUICK_ANCHORS.map((q) => (
            <button
              key={q.key}
              type="button"
              onClick={() => setAnchorKey(q.key)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                anchorKey === q.key
                  ? 'border-orange-500 bg-orange-500/15 text-white'
                  : 'border-white/10 bg-[#111318] text-zinc-300 hover:border-white/25'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* Anchor Summary + Similarity Breakdown */}
      {loadingSimilar ? (
        <div className="mt-10">
          <PosterGridSkeleton count={8} />
        </div>
      ) : result ? (
        <div className="mt-10 space-y-8">
          <div className="relative overflow-hidden rounded-xl border border-white/12 bg-[#111318]">
            <div className="absolute inset-0">
              <PosterImage
                src={result.anchor.backdropUrl || result.anchor.posterUrl}
                alt=""
                titleFallback={result.anchor.title}
                className="h-full w-full object-cover opacity-20"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#090A0D] via-[#090A0D]/90 to-[#090A0D]/75" />
            </div>

            <div className="relative flex flex-col sm:flex-row gap-6 p-6">
              <div className="h-40 w-28 shrink-0 overflow-hidden rounded-lg border border-white/20 bg-[#14171E] shadow-xl">
                <PosterImage
                  src={result.anchor.posterUrl}
                  alt={result.anchor.title}
                  titleFallback={result.anchor.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-between">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-400">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Showing titles similar to
                  </p>
                  <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
                    {result.anchor.title}
                  </h2>
                  <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                    {result.anchor.releaseYear || 'TBA'} · {result.anchor.industry} ·{' '}
                    {result.anchor.genres.join(', ')}
                    {result.anchor.director ? ` · Directed by ${result.anchor.director}` : ''}
                  </p>
                  <p className="mt-2.5 text-sm text-zinc-300 line-clamp-2 max-w-2xl">
                    {result.anchor.overview}
                  </p>
                </div>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => onSelectMedia(result.anchor.key)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 hover:text-orange-300"
                  >
                    Open full details for {result.anchor.title}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {renderGroup('Related Franchises & Sequels', result.relatedFranchise)}
          {renderGroup('Same Director or Creators', result.sameCreatorOrDirector)}
          {renderGroup('Similar Movies', result.similarMovies)}
          {renderGroup('Similar Series & Dramas', result.similarSeries)}
          {renderGroup('Related Anime Titles', result.relatedAnime)}
          {renderGroup('Same Genre & Themes', result.sameGenre)}
        </div>
      ) : null}
    </div>
  );
}
