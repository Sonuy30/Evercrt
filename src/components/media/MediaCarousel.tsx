import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaItem } from '../../types/media';
import { MediaCard } from '../cards/MediaCard';

interface MediaCarouselProps {
  id?: string;
  title: string;
  subtitle?: string;
  items: MediaItem[];
  onSelectMedia: (key: string) => void;
  onExploreMore?: () => void;
}

export function MediaCarousel({
  id,
  title,
  subtitle,
  items,
  onSelectMedia,
  onExploreMore,
}: MediaCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!items || items.length === 0) return null;

  const scrollBy = (dir: -1 | 1) => {
    if (!scrollRef.current) return;
    const delta = scrollRef.current.clientWidth * 0.8;
    scrollRef.current.scrollBy({ left: dir * delta, behavior: 'smooth' });
  };

  return (
    <section id={id} className="py-5 border-t border-white/[0.06] first:border-t-0">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-zinc-100">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-sm text-zinc-400">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onExploreMore && (
            <button
              type="button"
              onClick={onExploreMore}
              className="mr-2 text-xs font-medium text-orange-400 hover:text-orange-300 transition-colors whitespace-nowrap shrink-0"
            >
              View all
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${title} left`}
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#14161C] text-zinc-300 hover:border-orange-500/40 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${title} right`}
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#14161C] text-zinc-300 hover:border-orange-500/40 hover:text-white transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="no-scrollbar flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory"
      >
        {items.map((item) => (
          <div
            key={item.key}
            className="w-[155px] sm:w-[180px] lg:w-[196px] shrink-0 snap-start"
          >
            <MediaCard item={item} onSelect={onSelectMedia} />
          </div>
        ))}
      </div>
    </section>
  );
}
