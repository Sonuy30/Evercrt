import { ChevronRight } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  kicker?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({
  title,
  subtitle,
  kicker,
  actionLabel,
  onAction,
}: SectionHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {kicker && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
            {kicker}
          </p>
        )}
        <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F0F1E9]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-[#8B968D] max-w-2xl">{subtitle}</p>
        )}
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="group inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.1em] text-[#B8C1B6] hover:text-[#F0F1E9] transition-colors"
        >
          {actionLabel}
          <ChevronRight
            className="h-4 w-4 text-[#A3B9A4] transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>
      )}
    </div>
  );
}
