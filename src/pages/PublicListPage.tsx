import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PosterImage } from '../components/media/PosterImage';
import { PosterGridSkeleton } from '../components/ui/Skeleton';
import { APP_BRAND_NAME } from '../lib/brand';

interface PublicListPageProps {
  shareSlug: string;
  onBack: () => void;
  onSelectMedia: (key: string) => void;
}

export function PublicListPage({ shareSlug, onBack, onSelectMedia }: PublicListPageProps) {
  const [list, setList] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/lists/public/${encodeURIComponent(shareSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        setList(data?.list || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [shareSlug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <PosterGridSkeleton count={12} />
      </div>
    );
  }

  if (!list) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#F0F1E9]">Shared List Not Found</h1>
        <p className="mt-2 text-sm text-[#B8C1B6]">
          This list may be private or no longer available.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 min-h-[42px] rounded-lg bg-[#A3B9A4] px-5 py-2 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6] transition-colors"
        >
          Back to {APP_BRAND_NAME}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 pb-24 sm:px-6 lg:px-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex min-h-[38px] items-center gap-1.5 text-xs font-medium text-[#B8C1B6] hover:text-[#F0F1E9] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>

      <div className="border-b border-[rgba(232,238,228,0.10)] pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
          Shared List {list.owner?.displayName ? `by ${list.owner.displayName}` : ''}
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F0F1E9]">
          {list.name}
        </h1>
        {list.description && <p className="mt-2 text-sm text-[#B8C1B6]">{list.description}</p>}
      </div>

      <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4 sm:gap-5">
        {(list.items || []).map((item: any) => (
          <button
            key={item.mediaKey}
            type="button"
            onClick={() => onSelectMedia(item.mediaKey)}
            className="text-left group"
          >
            <div className="aspect-[2/3] overflow-hidden rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] group-hover:border-[#A3B9A4]/50 transition-colors">
              <PosterImage
                src={item.posterUrl}
                alt={item.title}
                titleFallback={item.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <p className="mt-2.5 text-sm font-medium text-[#F0F1E9] group-hover:text-[#A3B9A4] line-clamp-1">
              {item.title}
            </p>
            <p className="text-xs text-[#8B968D] tabular-nums">
              {item.releaseYear || 'TBA'} · {item.industry}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
