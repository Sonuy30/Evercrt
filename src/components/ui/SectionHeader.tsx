import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actionLabel?: string;
  onAction?: () => void;
  rightSlot?: React.ReactNode;
}

export function SectionHeader({
  title,
  subtitle,
  eyebrow,
  actionLabel,
  onAction,
  rightSlot,
}: SectionHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-xs font-medium tracking-wide text-orange-400">
            {eyebrow}
          </p>
        )}
        <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-zinc-100 [text-wrap:balance]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-zinc-400 max-w-2xl">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {onAction && actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{actionLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        {rightSlot}
      </div>
    </div>
  );
}
