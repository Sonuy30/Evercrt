import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MediaItem } from '../../types/media';
import { MediaCard } from '../cards/MediaCard';
import { SectionHeader } from '../ui/SectionHeader';

interface MediaCarouselProps {
  title: string;
  subtitle?: string;
  kicker?: string;
  items: MediaItem[];
  onSelect: (key: string) => void;
  actionLabel?: string;
  onAction?: () => void;
  ranked?: boolean;
}

export function MediaCarousel({
  title,
  subtitle,
  kicker,
  items,
  onSelect,
  actionLabel,
  onAction,
  ranked = false,
}: MediaCarouselProps) {
  const railRef = useRef<HTMLDivElement>(null);

  if (!items || items.length === 0) return null;

  const scrollByAmount = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.78), behavior: 'smooth' });
  };

  return (
    <section className="relative">
      <div className="flex items-end justify-between gap-4">
        <div className="flex-1 min-w-0">
          <SectionHeader
            title={title}
            subtitle={subtitle}
            kicker={kicker}
            actionLabel={actionLabel}
            onAction={onAction}
          />
        </div>
        <div className="hidden md:flex items-center gap-1.5 mb-5">
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label={`Scroll ${title} left`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9] transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label={`Scroll ${title} right`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9] transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        className="no-scrollbar flex gap-4 overflow-x-auto pb-2 scroll-smooth"
      >
        {items.map((item, idx) => (
          <MediaCard
            key={item.key}
            item={item}
            onSelect={onSelect}
            compact
            rankIndex={ranked ? idx + 1 : undefined}
          />
        ))}
      </div>
    </section>
  );
}
