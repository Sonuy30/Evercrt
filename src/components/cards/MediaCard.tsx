import React, { useState } from 'react';
import { Bookmark, Check, Film, Star } from 'lucide-react';
import { MediaItem } from '../../types/media';
import { useApp } from '../../context/AppContext';

interface MediaCardProps {
  item: MediaItem;
  onSelect: (key: string) => void;
  reason?: string;
}

export function MediaCard({ item, onSelect, reason }: MediaCardProps) {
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

  const showImage = Boolean(item.posterUrl) && !imgFailed;

  return (
    <article className="group flex flex-col w-full">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#14161C] border border-white/10 transition-colors duration-200 group-hover:border-orange-500/40">
        <button
          type="button"
          onClick={() => onSelect(item.key)}
          aria-label={`Open details for ${item.title}`}
          className="block w-full h-full text-left focus-visible:outline-none"
        >
          {showImage ? (
            <>
              <img
                src={item.posterUrl}
                alt={`${item.title} poster`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              {item.provider === 'catalog' && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-3 pt-10">
                  <p className="text-[10px] font-medium tracking-wide text-orange-400">
                    {item.industry}
                  </p>
                  <p className="font-display text-sm font-semibold leading-tight text-white line-clamp-2">
                    {item.title}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#1C1F28] via-[#12141A] to-[#0B0C0F] p-4">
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

          {/* Subtle bottom readability scrim on hover */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-80" />
        </button>

        {/* Quick Watchlist Toggle */}
        <button
          type="button"
          onClick={handleWatchlistClick}
          aria-label={inWatchlist ? `Remove ${item.title} from watchlist` : `Add ${item.title} to watchlist`}
          className={`absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 ${
            inWatchlist
              ? 'bg-orange-500 border-orange-400 text-zinc-950'
              : 'bg-black/70 border-white/15 text-zinc-100 hover:bg-orange-500 hover:text-zinc-950 hover:border-orange-400'
          }`}
        >
          {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        </button>
      </div>

      {/* Unboxed Clean Metadata (Zero-Pill Discipline) */}
      <div className="mt-2.5 flex flex-col gap-1 px-0.5">
        <button
          type="button"
          onClick={() => onSelect(item.key)}
          className="text-left font-display text-[15px] font-semibold leading-snug text-zinc-100 hover:text-orange-400 transition-colors line-clamp-1"
        >
          {item.title}
        </button>

        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-400 tabular-nums">
          <span>{item.releaseYear || 'Upcoming'}</span>
          <span aria-hidden="true">·</span>
          <span>{item.subCategory}</span>
          {item.rating !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-zinc-200 font-medium">
                <Star className="h-3 w-3 fill-orange-400 text-orange-400" aria-hidden="true" />
                {item.rating.toFixed(1)}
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
