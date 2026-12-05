import React, { useEffect, useState } from 'react';
import { Bookmark, Check, Film, Star } from 'lucide-react';
import { MediaItem } from '../../types/media';
import { useApp } from '../../context/AppContext';

export type MediaCardVariant = 'poster' | 'landscape';

interface MediaCardProps {
  item: MediaItem;
  onSelect: (key: string) => void;
  reason?: string;
  variant?: MediaCardVariant;
  rank?: number;
}

export function MediaCard({
  item,
  onSelect,
  reason,
  variant = 'poster',
  rank,
}: MediaCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const { workspace, addToWatchlist, removeFromWatchlist } = useApp();
  const inWatchlist = workspace.watchlist.some((w) => w.mediaKey === item.key);

  const handleWatchlistClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (inWatchlist) {
      removeFromWatchlist(item.key);
    } else {
      addToWatchlist(item);
    }
  };

  const imageSrc =
    variant === 'landscape' ? item.backdropUrl || item.posterUrl : item.posterUrl;
  const showImage = Boolean(imageSrc) && !imgFailed;

  useEffect(() => {
    setImgFailed(false);
  }, [imageSrc]);

  const durationOrCount = item.runtimeMinutes
    ? `${item.runtimeMinutes}m`
    : item.seasons
    ? `${item.seasons}S`
    : null;

  return (
    <article className="group flex flex-col w-full">
      <div
        className={`relative w-full overflow-hidden rounded-lg bg-[#14171E] border border-white/[0.08] transition-[transform,border-color,box-shadow] duration-200 ease-out group-hover:-translate-y-1 group-hover:border-white/25 group-hover:shadow-[0_14px_30px_-14px_rgba(0,0,0,0.85)] ${
          variant === 'landscape' ? 'aspect-[16/9]' : 'aspect-[2/3]'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelect(item.key)}
          aria-label={`Open details for ${item.title}`}
          className="block w-full h-full text-left focus-visible:outline-none"
        >
          {showImage ? (
            <img
              src={imageSrc}
              alt={`${item.title} ${variant === 'landscape' ? 'still' : 'poster'}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#191D26] via-[#111318] to-[#090A0D] p-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>{item.industry}</span>
                <Film className="h-4 w-4 text-orange-400/70" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-base font-semibold leading-snug text-zinc-100 line-clamp-3">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {item.releaseYear || 'TBA'} · {item.subCategory}
                </p>
              </div>
            </div>
          )}

          {/* Subtle hover & focus-within overlay revealing industry & overview excerpt on desktop */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden md:flex flex-col justify-end bg-gradient-to-t from-black/95 via-black/65 to-transparent p-3.5 pt-14 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
            <p className="text-[11px] font-medium text-orange-300">
              {item.industry}
              {durationOrCount ? ` · ${durationOrCount}` : ''}
            </p>
            {item.overview && (
              <p className="mt-1 text-[11px] leading-snug text-zinc-200 line-clamp-2">
                {item.overview}
              </p>
            )}
          </div>
        </button>

        {typeof rank === 'number' && (
          <span className="pointer-events-none absolute top-2 left-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
            {String(rank).padStart(2, '0')}
          </span>
        )}

        {/* Desktop Watchlist Action: visible on hover/focus or immediately when saved */}
        <button
          type="button"
          onClick={handleWatchlistClick}
          aria-label={inWatchlist ? `Remove ${item.title} from watchlist` : `Add ${item.title} to watchlist`}
          className={`hidden md:flex absolute top-2.5 right-2.5 h-9 w-9 items-center justify-center rounded-md border transition-all duration-150 ${
            inWatchlist
              ? 'bg-orange-500 border-orange-400 text-zinc-950 opacity-100'
              : 'bg-black/75 border-white/15 text-zinc-100 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-orange-500 hover:text-zinc-950 hover:border-orange-400'
          }`}
        >
          {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        </button>
      </div>

      {/* Unboxed Clean Metadata (Zero-Pill Discipline) */}
      <div className="mt-2.5 flex flex-col gap-1 px-0.5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelect(item.key)}
            className="text-left font-display text-[15px] font-semibold leading-snug text-zinc-100 hover:text-orange-400 transition-colors line-clamp-1 flex-1 min-w-0"
          >
            {item.title}
          </button>

          {/* Touch-friendly mobile watchlist toggle (zero hover dependency) */}
          <button
            type="button"
            onClick={handleWatchlistClick}
            aria-label={inWatchlist ? `Remove ${item.title} from watchlist` : `Add ${item.title} to watchlist`}
            className={`flex md:hidden min-h-[36px] min-w-[36px] -mt-1.5 -mr-1.5 shrink-0 items-center justify-center rounded-md transition-colors ${
              inWatchlist
                ? 'text-orange-400'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-400 tabular-nums">
          <span>{item.releaseYear || 'Upcoming'}</span>
          <span aria-hidden="true">·</span>
          <span>{item.subCategory}</span>
          {item.rating !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-zinc-200 font-medium">
                <Star className="h-3 w-3 fill-orange-400 text-orange-400" aria-hidden="true" />
                <span>{item.rating.toFixed(1)}</span>
                <span className="text-zinc-500 font-normal">{item.ratingSource}</span>
              </span>
            </>
          )}
        </div>

        {item.genres.length > 0 && (
          <p className="text-xs text-zinc-500 line-clamp-1">
            {item.genres.slice(0, 3).join(', ')}
          </p>
        )}

        {reason && (
          <p className="mt-1 text-xs leading-relaxed text-orange-300/90 line-clamp-2">
            {reason}
          </p>
        )}
      </div>
    </article>
  );
}
