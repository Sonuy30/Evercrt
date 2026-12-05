import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaItem } from '../../types/media';
import { MediaCard, MediaCardVariant } from '../cards/MediaCard';
import { SectionHeader } from '../ui/SectionHeader';

interface MediaCarouselProps {
  id?: string;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  items: MediaItem[];
  variant?: MediaCardVariant;
  ranked?: boolean;
  onSelectMedia: (key: string) => void;
  onExploreMore?: () => void;
}

export function MediaCarousel({
  id,
  title,
  subtitle,
  eyebrow,
  items,
  variant = 'poster',
  ranked = false,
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollBy(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollBy(-1);
    }
  };

  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="py-7 border-t border-white/[0.07] first:border-t-0"
    >
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actionLabel={onExploreMore ? 'View all' : undefined}
        onAction={onExploreMore}
        rightSlot={
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label={`Scroll ${title} left`}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#111318] text-zinc-300 hover:border-white/25 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label={`Scroll ${title} right`}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#111318] text-zinc-300 hover:border-white/25 hover:text-white transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        }
      />

      <div className="relative">
        <div
          ref={scrollRef}
          tabIndex={0}
          role="region"
          aria-label={`${title} carousel`}
          onKeyDown={handleKeyDown}
          className="no-scrollbar flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory focus-visible:outline-none"
        >
          {items.map((item, idx) => (
            <div
              key={item.key}
              className={
                variant === 'landscape'
                  ? 'w-[260px] sm:w-[300px] lg:w-[320px] shrink-0 snap-start'
                  : 'w-[152px] sm:w-[178px] lg:w-[192px] shrink-0 snap-start'
              }
            >
              <MediaCard
                item={item}
                variant={variant}
                rank={ranked ? idx + 1 : undefined}
                onSelect={onSelectMedia}
              />
            </div>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden lg:block w-12 bg-gradient-to-l from-[#090A0D] to-transparent"
        />
      </div>
    </motion.section>
  );
}
