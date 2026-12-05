import React from 'react';
import { Bookmark, BookmarkCheck, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getLanguageDisplayName } from '../../lib/classification';
import type { MediaItem } from '../../types/media';
import { PosterImage } from '../media/PosterImage';

interface MediaCardProps {
  item: MediaItem;
  onSelect: (key: string) => void;
  matchScore?: number | null;
  reason?: string;
  compact?: boolean;
  rankIndex?: number;
  showFeedbackControls?: boolean;
}

export function MediaCard({
  item,
  onSelect,
  matchScore,
  reason,
  compact = false,
  rankIndex,
  showFeedbackControls = false,
}: MediaCardProps) {
  const { workspace, addToWatchlist, removeFromWatchlist, setRecommendationFeedback } = useApp();
  const inWatchlist = workspace.watchlist.some((w) => w.mediaKey === item.key);
  const currentFeedback = workspace.feedback.find((f) => f.mediaKey === item.key)?.sentiment;

  const handleWatchlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (inWatchlist) removeFromWatchlist(item.key);
    else addToWatchlist(item, 'plan_to_watch');
  };

  const handleFeedback = (e: React.MouseEvent, sentiment: 'more' | 'less') => {
    e.stopPropagation();
    setRecommendationFeedback(item, currentFeedback === sentiment ? null : sentiment);
  };

  const langLabel =
    item.region === 'IN_SOUTH' || item.region === 'IN_REGIONAL'
      ? getLanguageDisplayName(item.originalLanguage)
      : null;

  const metaParts: string[] = [];
  if (item.releaseYear) metaParts.push(String(item.releaseYear));
  if (item.medium === 'anime') {
    metaParts.push(item.subCategory);
  } else if (item.region !== 'UNKNOWN') {
    metaParts.push(langLabel ? `${item.industry} · ${langLabel}` : item.industry);
  } else {
    metaParts.push(item.subCategory);
  }

  return (
    <article
      className={`group relative flex flex-col shrink-0 ${
        compact ? 'w-[152px] sm:w-[172px]' : 'w-full'
      }`}
    >
      <div className="relative overflow-hidden rounded-xl border border-[rgba(232,238,228,0.10)] bg-[#222A24] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[rgba(232,238,228,0.22)] group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.35)]">
        <button
          type="button"
          onClick={() => onSelect(item.key)}
          className="block w-full text-left focus:outline-none"
          aria-label={`Open details for ${item.title}`}
        >
          <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#1C231E]">
            <PosterImage
              src={item.posterUrl}
              alt={item.title}
              titleFallback={item.title}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />

            {rankIndex !== undefined && (
              <span className="absolute left-2 top-2 rounded-md bg-[#171D19]/85 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#F0F1E9] backdrop-blur-xs border border-[rgba(232,238,228,0.14)]">
                #{rankIndex}
              </span>
            )}

            {item.rating !== null && (
              <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-[#171D19]/85 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#C6AD7C] backdrop-blur-xs border border-[rgba(232,238,228,0.12)]">
                <Star className="h-3 w-3 fill-[#C6AD7C] text-[#C6AD7C]" aria-hidden="true" />
                {item.rating.toFixed(1)}
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={handleWatchlist}
          title={inWatchlist ? 'Remove from library' : 'Save to library'}
          aria-label={inWatchlist ? `Remove ${item.title} from library` : `Save ${item.title} to library`}
          className={`absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-sm transition-all ${
            inWatchlist
              ? 'border-[#A3B9A4]/60 bg-[#A3B9A4] text-[#171D19] opacity-100'
              : 'border-[rgba(232,238,228,0.16)] bg-[#171D19]/80 text-[#F0F1E9] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-[#2B352D]'
          }`}
        >
          {inWatchlist ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="mt-2.5 flex flex-col gap-1 px-0.5">
        <button
          type="button"
          onClick={() => onSelect(item.key)}
          className="text-left font-medium text-sm leading-snug text-[#F0F1E9] line-clamp-1 group-hover:text-[#A3B9A4] transition-colors"
        >
          {item.title}
        </button>

        <div className="flex items-center justify-between gap-2 text-xs text-[#8B968D]">
          <span className="truncate">{metaParts.join(' · ')}</span>
          {typeof matchScore === 'number' && (
            <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[#A3B9A4]">
              {matchScore}% match
            </span>
          )}
        </div>

        {reason && (
          <p className="mt-0.5 text-xs leading-relaxed text-[#B8C1B6] line-clamp-2">{reason}</p>
        )}

        {showFeedbackControls && (
          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => handleFeedback(e, 'more')}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                currentFeedback === 'more'
                  ? 'border-[#A3B9A4]/60 bg-[#A3B9A4]/20 text-[#F0F1E9]'
                  : 'border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#8B968D] hover:bg-[#333E35] hover:text-[#F0F1E9]'
              }`}
            >
              <ThumbsUp className="h-3 w-3" aria-hidden="true" />
              More like this
            </button>
            <button
              type="button"
              onClick={(e) => handleFeedback(e, 'less')}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                currentFeedback === 'less'
                  ? 'border-[#C6AD7C]/60 bg-[#C6AD7C]/15 text-[#F0F1E9]'
                  : 'border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#8B968D] hover:bg-[#333E35] hover:text-[#F0F1E9]'
              }`}
            >
              <ThumbsDown className="h-3 w-3" aria-hidden="true" />
              Less
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
